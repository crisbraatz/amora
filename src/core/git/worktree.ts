import fs from "node:fs/promises";
import path from "node:path";
import type { GitFinishPolicy } from "../../shared/types.js";
import { getWorktreeDir, type AmoraGlobalPaths } from "../paths.js";
import {
  branchExists,
  execGit,
  getCurrentBranch,
  hasRemote,
  hasUncommittedChanges,
} from "./exec.js";

export interface GitWorktreeEntry {
  readonly worktree: string;
  readonly head: string | null;
  readonly branch: string | null;
  readonly bare: boolean;
}

export interface CreateWorktreeResult {
  readonly worktree_path: string;
  readonly feature_branch: string;
  readonly base_branch: string;
}

export interface SyncWorktreeResult {
  readonly ok: boolean;
  readonly conflicts: readonly string[];
  readonly message: string;
}

export interface FinishWorktreeResult {
  readonly strategy: GitFinishPolicy["branch_strategy"];
  readonly pushed: boolean;
  readonly push_needs_remote_setup: boolean;
  readonly push_error?: string;
  readonly branch: string;
  readonly worktree_removed: boolean;
}

export async function listGitWorktrees(repoRoot: string): Promise<readonly GitWorktreeEntry[]> {
  const res = await execGit(repoRoot, ["worktree", "list", "--porcelain"]);
  if (!res.stdout) {
    return [];
  }

  const entries: GitWorktreeEntry[] = [];
  let currentPath: string | null = null;
  let currentHead: string | null = null;
  let currentBranch: string | null = null;
  let currentBare = false;

  const flush = (): void => {
    if (currentPath !== null) {
      entries.push({
        worktree: currentPath,
        head: currentHead,
        branch: currentBranch,
        bare: currentBare,
      });
    }
    currentPath = null;
    currentHead = null;
    currentBranch = null;
    currentBare = false;
  };

  for (const rawLine of res.stdout.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      flush();
      continue;
    }
    if (line.startsWith("worktree ")) {
      currentPath = line.slice("worktree ".length).trim();
    } else if (line.startsWith("HEAD ")) {
      currentHead = line.slice("HEAD ".length).trim();
    } else if (line.startsWith("branch ")) {
      const ref = line.slice("branch ".length).trim();
      currentBranch = ref.startsWith("refs/heads/") ? ref.slice("refs/heads/".length) : ref;
    } else if (line === "bare") {
      currentBare = true;
    }
  }
  flush();
  return entries;
}

export async function createSessionWorktree(
  globalPaths: AmoraGlobalPaths,
  repoRoot: string,
  projectId: string,
  sessionId: string,
  featureBranch: string,
  baseBranch?: string,
): Promise<CreateWorktreeResult> {
  const resolvedBase = baseBranch ?? (await getCurrentBranch(repoRoot)) ?? "HEAD";
  const worktreePath = getWorktreeDir(globalPaths, projectId, sessionId);
  await fs.mkdir(path.dirname(worktreePath), { recursive: true });

  const exists = await branchExists(repoRoot, featureBranch);
  if (exists) {
    await execGit(repoRoot, ["worktree", "add", worktreePath, featureBranch]);
  } else {
    await execGit(repoRoot, ["worktree", "add", "-b", featureBranch, worktreePath, resolvedBase]);
  }

  return {
    worktree_path: worktreePath,
    feature_branch: featureBranch,
    base_branch: resolvedBase,
  };
}

export async function syncWorktreeWithBase(
  worktreePath: string,
  baseBranch: string,
): Promise<SyncWorktreeResult> {
  if (await hasUncommittedChanges(worktreePath)) {
    return {
      ok: false,
      conflicts: [],
      message: "Worktree has uncommitted changes; commit or stash before syncing with base branch.",
    };
  }

  try {
    await execGit(worktreePath, ["rebase", baseBranch]);
    return {
      ok: true,
      conflicts: [],
      message: `Rebased cleanly onto '${baseBranch}'.`,
    };
  } catch {
    let conflicts: readonly string[];
    try {
      const diffRes = await execGit(worktreePath, ["diff", "--name-only", "--diff-filter=U"]);
      conflicts = diffRes.stdout
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
    } catch {
      conflicts = [];
    }
    await execGit(worktreePath, ["rebase", "--abort"]).catch(() => undefined);
    return {
      ok: false,
      conflicts,
      message: `Rebase onto '${baseBranch}' encountered conflicts and was cleanly aborted.`,
    };
  }
}

export async function removeSessionWorktree(
  repoRoot: string,
  worktreePath: string,
  deleteBranch?: string,
): Promise<void> {
  try {
    await execGit(repoRoot, ["worktree", "remove", "--force", worktreePath]);
  } catch {
    await fs.rm(worktreePath, { recursive: true, force: true }).catch(() => undefined);
  }
  await execGit(repoRoot, ["worktree", "prune"]).catch(() => undefined);

  if (deleteBranch && (await branchExists(repoRoot, deleteBranch))) {
    await execGit(repoRoot, ["branch", "-D", deleteBranch]).catch(() => undefined);
  }
}

export async function finishWorktree(
  repoRoot: string,
  worktreePath: string,
  featureBranch: string,
  baseBranch: string,
  policy: GitFinishPolicy,
): Promise<FinishWorktreeResult> {
  if (await hasUncommittedChanges(worktreePath)) {
    throw new Error("Cannot finish session worktree while uncommitted changes remain.");
  }

  const sync = await syncWorktreeWithBase(worktreePath, baseBranch);
  if (!sync.ok) {
    throw new Error(`${sync.message}${sync.conflicts.length > 0 ? ` Conflicts: ${sync.conflicts.join(", ")}` : ""}`);
  }

  if (policy.branch_strategy === "merge_to_base") {
    if (await hasUncommittedChanges(repoRoot)) {
      throw new Error("Main repository working tree is dirty; cannot merge feature branch into base.");
    }
    const current = await getCurrentBranch(repoRoot);
    if (current !== baseBranch) {
      await execGit(repoRoot, ["checkout", baseBranch]);
    }
    await removeSessionWorktree(repoRoot, worktreePath);
    await execGit(repoRoot, ["merge", "--ff-only", featureBranch]).catch(async () => {
      await execGit(repoRoot, ["merge", "--no-ff", "--no-edit", featureBranch]);
    });
    await execGit(repoRoot, ["branch", "-d", featureBranch]).catch(() => undefined);

    let pushed = false;
    let pushNeedsRemoteSetup = false;
    let pushError: string | undefined;
    if (policy.push_on_finish) {
      if (!(await hasRemote(repoRoot, "origin"))) {
        pushNeedsRemoteSetup = true;
        pushError = "No remote 'origin' configured for push.";
      } else {
        try {
          await execGit(repoRoot, ["push", "origin", baseBranch]);
          pushed = true;
        } catch (err) {
          pushNeedsRemoteSetup = true;
          pushError = err instanceof Error ? err.message : String(err);
        }
      }
    }

    return {
      strategy: "merge_to_base",
      pushed,
      push_needs_remote_setup: pushNeedsRemoteSetup,
      ...(pushError !== undefined ? { push_error: pushError } : {}),
      branch: baseBranch,
      worktree_removed: true,
    };
  }

  await removeSessionWorktree(repoRoot, worktreePath);
  let pushed = false;
  let pushNeedsRemoteSetup = false;
  let pushError: string | undefined;
  if (policy.push_on_finish) {
    if (!(await hasRemote(repoRoot, "origin"))) {
      pushNeedsRemoteSetup = true;
      pushError = "No remote 'origin' configured for push.";
    } else {
      try {
        await execGit(repoRoot, ["push", "-u", "origin", featureBranch]);
        pushed = true;
      } catch (err) {
        pushNeedsRemoteSetup = true;
        pushError = err instanceof Error ? err.message : String(err);
      }
    }
  }

  return {
    strategy: "feature_branch",
    pushed,
    push_needs_remote_setup: pushNeedsRemoteSetup,
    ...(pushError !== undefined ? { push_error: pushError } : {}),
    branch: featureBranch,
    worktree_removed: true,
  };
}
