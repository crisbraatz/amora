import fs from "node:fs/promises";
import path from "node:path";
import { sha256String } from "../shared/hash.js";
import type {
  BacklogKind,
  GitRemoteProvider,
  ProjectManifest,
  SessionCommandType,
  SessionState,
  WarningPolicy,
} from "../shared/types.js";
import { getBacklogCounts, type BacklogCounts } from "./backlog/store.js";
import { readJsonIfExists, withFileLock, writeJsonAtomic } from "./fs-atomic.js";
import { getProjectPaths, type AmoraGlobalPaths } from "./paths.js";
import { isDependencyUpdateStale } from "./project-inspect.js";
import { listOpenSessions } from "./session/store.js";

export interface RegisteredProject {
  readonly project_id: string;
  readonly name: string;
  readonly repo_root: string;
  readonly git_remote_provider?: GitRemoteProvider;
  readonly last_dependency_update_at?: string | null;
  readonly created_at: string;
  readonly updated_at: string;
  readonly last_seen_at: string;
}

export interface ProjectsRegistry {
  readonly schema_version: "1.0";
  readonly projects: readonly RegisteredProject[];
}

export interface ReconciledProjectsReport {
  readonly active: readonly RegisteredProject[];
  readonly missing: readonly RegisteredProject[];
}

export interface RecentProjectSummary {
  readonly project_id: string;
  readonly name: string;
  readonly repo_root: string;
  readonly open_sessions_count: number;
  readonly last_dependency_update_at: string | null;
  readonly update_older_than_7_days: boolean;
  readonly last_seen_at: string;
}

export interface ActiveSessionDisplaySummary {
  readonly kind: BacklogKind | SessionCommandType;
  readonly title: string;
  readonly state: SessionState;
  readonly updated_at: string;
}

export interface ProjectStatusSummary {
  readonly project_id: string;
  readonly name: string;
  readonly repo_root: string;
  readonly summary: string;
  readonly stack: Readonly<Record<string, string>>;
  readonly warning_policy: WarningPolicy;
  readonly git_remote_provider: GitRemoteProvider;
  readonly last_dependency_update_at: string | null;
  readonly update_older_than_7_days: boolean;
  readonly backlog_counts: BacklogCounts;
  readonly open_sessions: readonly ActiveSessionDisplaySummary[];
}

function emptyRegistry(): ProjectsRegistry {
  return { schema_version: "1.0", projects: [] };
}

export async function canonicalizeRepoRoot(repoRoot: string): Promise<string> {
  const resolved = path.resolve(repoRoot);
  try {
    return await fs.realpath(resolved);
  } catch {
    return resolved;
  }
}

export function computeProjectId(canonicalRoot: string): string {
  const normalized = canonicalRoot.replace(/\\/g, "/");
  return `proj-${sha256String(normalized).slice(0, 12)}`;
}

export async function loadProjectsRegistry(globalPaths: AmoraGlobalPaths): Promise<ProjectsRegistry> {
  const existing = await readJsonIfExists<ProjectsRegistry>(globalPaths.projectsFile);
  if (existing?.schema_version === "1.0" && Array.isArray(existing.projects)) {
    return existing;
  }
  return emptyRegistry();
}

export async function registerOrResolveProject(
  globalPaths: AmoraGlobalPaths,
  repoRoot: string,
  nameOverride?: string,
): Promise<RegisteredProject> {
  const canonicalRoot = await canonicalizeRepoRoot(repoRoot);
  const projectPaths = getProjectPaths(canonicalRoot);
  const manifest = await readJsonIfExists<Partial<ProjectManifest>>(
    projectPaths.projectManifestFile,
  ).catch(() => null);
  const resolvedId = manifest?.project_id ?? computeProjectId(canonicalRoot);
  const resolvedName = nameOverride?.trim() ?? manifest?.name ?? path.basename(canonicalRoot);
  const now = new Date().toISOString();

  const lockDir = path.join(globalPaths.locksDir, "projects.lock");
  return withFileLock(lockDir, async () => {
    const registry = await loadProjectsRegistry(globalPaths);
    const existing = registry.projects.find(
      (entry) => entry.project_id === resolvedId || entry.repo_root === canonicalRoot,
    );

    const lastDepUpdate =
      manifest?.last_dependency_update_at !== undefined
        ? manifest.last_dependency_update_at
        : (existing?.last_dependency_update_at ?? null);
    const remoteProvider = manifest?.git_remote_provider ?? existing?.git_remote_provider;

    const updatedEntry: RegisteredProject = {
      project_id: existing?.project_id ?? resolvedId,
      name: resolvedName,
      repo_root: canonicalRoot,
      ...(remoteProvider !== undefined ? { git_remote_provider: remoteProvider } : {}),
      last_dependency_update_at: lastDepUpdate,
      created_at: existing?.created_at ?? now,
      updated_at: now,
      last_seen_at: now,
    };

    const nextProjects = registry.projects
      .filter((entry) => entry.project_id !== updatedEntry.project_id && entry.repo_root !== canonicalRoot)
      .concat(updatedEntry)
      .sort((a, b) => a.project_id.localeCompare(b.project_id));

    await writeJsonAtomic(globalPaths.projectsFile, {
      schema_version: "1.0",
      projects: nextProjects,
    } satisfies ProjectsRegistry);

    return updatedEntry;
  });
}

export async function recordProjectDependencyUpdate(
  globalPaths: AmoraGlobalPaths,
  repoRoot: string,
  timestampIso: string = new Date().toISOString(),
): Promise<{ readonly project_id: string; readonly last_dependency_update_at: string }> {
  const canonicalRoot = await canonicalizeRepoRoot(repoRoot);
  const projectPaths = getProjectPaths(canonicalRoot);
  const manifest = await readJsonIfExists<Record<string, unknown>>(
    projectPaths.projectManifestFile,
  ).catch(() => null);

  if (manifest !== null) {
    await writeJsonAtomic(projectPaths.projectManifestFile, {
      ...manifest,
      last_dependency_update_at: timestampIso,
      updated_at: timestampIso,
    });
  }

  const registered = await registerOrResolveProject(globalPaths, canonicalRoot);
  return {
    project_id: registered.project_id,
    last_dependency_update_at: timestampIso,
  };
}

export async function listRecentProjects(
  globalPaths: AmoraGlobalPaths,
  limit = 5,
  now: Date = new Date(),
): Promise<{
  readonly total_projects: number;
  readonly total_open_sessions: number;
  readonly recent: readonly RecentProjectSummary[];
}> {
  const [reconciled, openSessions] = await Promise.all([
    reconcileProjects(globalPaths, false),
    listOpenSessions(globalPaths),
  ]);

  const openCountByProject = new Map<string, number>();
  for (const session of openSessions) {
    openCountByProject.set(
      session.project_id,
      (openCountByProject.get(session.project_id) ?? 0) + 1,
    );
  }

  const sorted = [...reconciled.active].sort((a, b) =>
    b.last_seen_at.localeCompare(a.last_seen_at),
  );
  const capped = sorted.slice(0, Math.max(1, limit));

  const recent: RecentProjectSummary[] = [];
  for (const proj of capped) {
    const projectPaths = getProjectPaths(proj.repo_root);
    const manifest = await readJsonIfExists<Partial<ProjectManifest>>(
      projectPaths.projectManifestFile,
    ).catch(() => null);
    const lastDepUpdate = manifest?.last_dependency_update_at ?? proj.last_dependency_update_at ?? null;
    recent.push({
      project_id: proj.project_id,
      name: manifest?.name ?? proj.name,
      repo_root: proj.repo_root,
      open_sessions_count: openCountByProject.get(proj.project_id) ?? 0,
      last_dependency_update_at: lastDepUpdate,
      update_older_than_7_days: isDependencyUpdateStale(lastDepUpdate, now),
      last_seen_at: proj.last_seen_at,
    });
  }

  return {
    total_projects: reconciled.active.length,
    total_open_sessions: openSessions.length,
    recent,
  };
}

export async function getProjectStatusSummary(
  globalPaths: AmoraGlobalPaths,
  repoRoot: string,
  now: Date = new Date(),
): Promise<ProjectStatusSummary> {
  const canonicalRoot = await canonicalizeRepoRoot(repoRoot);
  const registered = await registerOrResolveProject(globalPaths, canonicalRoot);
  const projectPaths = getProjectPaths(canonicalRoot);
  const [manifest, backlogCounts, openSessions] = await Promise.all([
    readJsonIfExists<Partial<ProjectManifest>>(projectPaths.projectManifestFile).catch(() => null),
    getBacklogCounts(canonicalRoot),
    listOpenSessions(globalPaths, registered.project_id),
  ]);

  const lastDepUpdate =
    manifest?.last_dependency_update_at ?? registered.last_dependency_update_at ?? null;
  const warningPolicy: WarningPolicy =
    manifest?.warning_policy ??
    (manifest?.warnings_as_errors === false ? "no_new_warnings" : "strict_zero");

  return {
    project_id: registered.project_id,
    name: manifest?.name ?? registered.name,
    repo_root: canonicalRoot,
    summary: manifest?.summary ?? "",
    stack: manifest?.stack ?? {},
    warning_policy: warningPolicy,
    git_remote_provider: manifest?.git_remote_provider ?? registered.git_remote_provider ?? "none",
    last_dependency_update_at: lastDepUpdate,
    update_older_than_7_days: isDependencyUpdateStale(lastDepUpdate, now),
    backlog_counts: backlogCounts,
    open_sessions: openSessions.map((session) => ({
      kind: session.work_kind ?? session.command,
      title: session.title ?? session.slug,
      state: session.state,
      updated_at: session.updated_at,
    })),
  };
}

export async function findProjectByRoot(
  globalPaths: AmoraGlobalPaths,
  repoRoot: string,
): Promise<RegisteredProject | null> {
  const canonicalRoot = await canonicalizeRepoRoot(repoRoot);
  const registry = await loadProjectsRegistry(globalPaths);
  return registry.projects.find((entry) => entry.repo_root === canonicalRoot) ?? null;
}

export async function reconcileProjects(
  globalPaths: AmoraGlobalPaths,
  pruneMissing = false,
): Promise<ReconciledProjectsReport> {
  const lockDir = path.join(globalPaths.locksDir, "projects.lock");
  return withFileLock(lockDir, async () => {
    const registry = await loadProjectsRegistry(globalPaths);
    const active: RegisteredProject[] = [];
    const missing: RegisteredProject[] = [];

    for (const entry of registry.projects) {
      try {
        const stat = await fs.stat(entry.repo_root);
        if (stat.isDirectory()) {
          active.push(entry);
        } else {
          missing.push(entry);
        }
      } catch {
        missing.push(entry);
      }
    }

    if (pruneMissing && missing.length > 0) {
      await writeJsonAtomic(globalPaths.projectsFile, {
        schema_version: "1.0",
        projects: active,
      } satisfies ProjectsRegistry);
    }

    return { active, missing };
  });
}
