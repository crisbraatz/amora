import fs from "node:fs/promises";
import path from "node:path";
import { execGit } from "../git/exec.js";
import type { AmoraGlobalPaths } from "../paths.js";
import { loadProjectsRegistry } from "../projects.js";
import { listOpenSessions, type StoredSessionRecord } from "./store.js";

export const STALE_CLAIM_THRESHOLD_MS = 6 * 60 * 60 * 1000;

export interface OrphanWorktreeInfo {
  readonly project_id: string;
  readonly session_id: string;
  readonly path: string;
}

export interface BrokenSessionInfo {
  readonly project_id: string;
  readonly session_id: string;
  readonly reason: string;
}

export interface StaleClaimInfo {
  readonly project_id: string;
  readonly session_id: string;
  readonly slug: string;
  readonly owner_harness: string;
  readonly claimed_at: string;
}

export interface SessionReconcileReport {
  readonly open_sessions: readonly StoredSessionRecord[];
  readonly orphan_worktrees: readonly OrphanWorktreeInfo[];
  readonly broken_sessions: readonly BrokenSessionInfo[];
  readonly stale_claims: readonly StaleClaimInfo[];
  readonly pruned_worktrees: readonly string[];
}

async function dirExists(targetPath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(targetPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

export async function reconcileSessionsAndWorktrees(
  globalPaths: AmoraGlobalPaths,
  options: { readonly pruneOrphans?: boolean; readonly now?: Date } = {},
): Promise<SessionReconcileReport> {
  const openSessions = await listOpenSessions(globalPaths);
  const activeWorktreeKeys = new Set<string>();
  const brokenSessions: BrokenSessionInfo[] = [];
  const staleClaims: StaleClaimInfo[] = [];
  const nowMs = (options.now ?? new Date()).getTime();

  for (const session of openSessions) {
    activeWorktreeKeys.add(`${session.project_id}/${session.session_id}`);
    if (!(await dirExists(session.project_root))) {
      brokenSessions.push({
        project_id: session.project_id,
        session_id: session.session_id,
        reason: `Project root '${session.project_root}' no longer exists.`,
      });
    } else if (session.worktree_path && !(await dirExists(session.worktree_path))) {
      brokenSessions.push({
        project_id: session.project_id,
        session_id: session.session_id,
        reason: `Assigned worktree '${session.worktree_path}' is missing on disk.`,
      });
    }

    if (session.claim.status === "active") {
      const claimedAtMs = Date.parse(session.claim.claimed_at);
      if (!Number.isNaN(claimedAtMs) && nowMs - claimedAtMs > STALE_CLAIM_THRESHOLD_MS) {
        staleClaims.push({
          project_id: session.project_id,
          session_id: session.session_id,
          slug: session.slug,
          owner_harness: session.claim.owner_harness,
          claimed_at: session.claim.claimed_at,
        });
      }
    }
  }

  const orphanWorktrees: OrphanWorktreeInfo[] = [];
  const prunedWorktrees: string[] = [];

  let projectDirs: readonly string[];
  try {
    projectDirs = (await fs.readdir(globalPaths.worktreesDir)).sort();
  } catch {
    projectDirs = [];
  }

  for (const projectId of projectDirs) {
    const projWorktreeDir = path.join(globalPaths.worktreesDir, projectId);
    let sessionDirs: readonly string[];
    try {
      sessionDirs = (await fs.readdir(projWorktreeDir)).sort();
    } catch {
      continue;
    }

    for (const sessionId of sessionDirs) {
      const key = `${projectId}/${sessionId}`;
      if (activeWorktreeKeys.has(key)) {
        continue;
      }
      const wtPath = path.join(projWorktreeDir, sessionId);
      orphanWorktrees.push({ project_id: projectId, session_id: sessionId, path: wtPath });

      if (options.pruneOrphans) {
        await fs.rm(wtPath, { recursive: true, force: true }).catch(() => undefined);
        prunedWorktrees.push(wtPath);
      }
    }

    if (options.pruneOrphans) {
      try {
        const remaining = await fs.readdir(projWorktreeDir);
        if (remaining.length === 0) {
          await fs.rmdir(projWorktreeDir);
        }
      } catch {
        // Ignore cleanup race
      }
    }
  }

  if (options.pruneOrphans) {
    // Always run `git worktree prune` across all registered repos + open session roots
    const projectsRegistry = await loadProjectsRegistry(globalPaths).catch(() => ({
      schema_version: "1.0" as const,
      projects: [],
    }));
    const uniqueRoots = new Set<string>([
      ...openSessions.map((s) => s.project_root),
      ...projectsRegistry.projects.map((p) => p.repo_root),
    ]);
    for (const root of uniqueRoots) {
      if (await dirExists(root)) {
        await execGit(root, ["worktree", "prune"]).catch(() => undefined);
      }
    }
  }

  return {
    open_sessions: openSessions,
    orphan_worktrees: orphanWorktrees,
    broken_sessions: brokenSessions,
    stale_claims: staleClaims,
    pruned_worktrees: prunedWorktrees,
  };
}
