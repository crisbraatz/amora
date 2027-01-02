import { execFile } from "node:child_process";
import os from "node:os";
import process from "node:process";
import { promisify } from "node:util";
import { loadAdaptersRegistry } from "../core/adapters/linker.js";
import { pruneExpiredCatalogEntries } from "../core/catalog/store.js";
import { ensureL3IndexFresh } from "../core/context/l3-index-bridge.js";
import {
  checkEnvironment,
  REQUIRED_SKILLSPECTOR_VERSION,
  type CheckEnvironmentOptions,
  type ToolCheckResult,
} from "../core/env-check.js";
import type { AmoraGlobalPaths } from "../core/paths.js";
import { repairGlobalLaunchers, type PreflightReport } from "../core/preflight.js";
import { reconcileProjects } from "../core/projects.js";
import { reconcileSessionsAndWorktrees } from "../core/session/reconcile.js";

const execFileAsync = promisify(execFile);

export interface ConnectedAdapterInfo {
  readonly id: string;
  readonly displayName: string;
}

export interface DoctorData {
  readonly version: string;
  readonly healthy: boolean;
  readonly tools: readonly ToolCheckResult[];
  readonly connectedAdapters: readonly ConnectedAdapterInfo[];
  readonly adaptersDiff: {
    readonly added: readonly string[];
    readonly repaired: readonly string[];
    readonly removed: readonly string[];
    readonly healthy: readonly string[];
  };
  readonly launcher: {
    readonly status: "ok" | "repaired" | "missing" | "not_installed";
    readonly path: string;
  };
  readonly repos: {
    readonly active: number;
    readonly missing: number;
  };
  readonly sessions: {
    readonly open: number;
    readonly broken: number;
    readonly stale: number;
    readonly brokenDetails: readonly { readonly projectId: string; readonly sessionId: string; readonly reason: string }[];
    readonly staleDetails: readonly { readonly slug: string; readonly ownerHarness: string; readonly claimedAt: string }[];
  };
  readonly orphanWorktreesPruned: number;
  readonly update: {
    readonly status: PreflightReport["update"]["status"];
    readonly available: boolean;
    readonly latestVersion: string | null;
    readonly blockedBySessions: boolean;
    readonly message: string;
  };
}

export async function collectDoctorData(
  globalPaths: AmoraGlobalPaths,
  version: string,
  preflight: PreflightReport,
  envOptions: CheckEnvironmentOptions = {},
  options: { readonly homeDir?: string; readonly platform?: NodeJS.Platform } = {},
): Promise<DoctorData> {
  const platform = options.platform ?? envOptions.platform ?? process.platform;
  const homeDir = options.homeDir ?? os.homedir();

  const [initialEnvReport, adaptersRegistry, projectReport, sessionReport, , launcherRepairedNow] =
    await Promise.all([
      checkEnvironment(envOptions),
      loadAdaptersRegistry(globalPaths),
      reconcileProjects(globalPaths, false),
      reconcileSessionsAndWorktrees(globalPaths, { pruneOrphans: true }),
      pruneExpiredCatalogEntries(globalPaths).catch(() => []),
      !preflight.cli.shim_present && preflight.cli.manifest_present
        ? repairGlobalLaunchers(globalPaths, platform, homeDir)
        : Promise.resolve(false),
    ]);
  let envReport = initialEnvReport;

  // Auto-repair Amora-owned pinned NVIDIA SkillSpector via uv when uv is healthy (only on real runtime)
  if (!envReport.tools.skillspector.ok && envReport.tools.uv.ok && !envOptions.runner) {
    try {
      await execFileAsync(
        "uv",
        ["tool", "install", "--force", "--python", "3.13", `skillspector==${REQUIRED_SKILLSPECTOR_VERSION}`],
        { shell: false, windowsHide: true, timeout: 120_000 },
      );
      envReport = await checkEnvironment(envOptions);
    } catch {
      // Preserve [FAIL] status for clear reporting
    }
  }

  // Ensure derived Level 3 FTS5 indexes are fresh for active registered repos
  if (envReport.tools.python.ok && !envOptions.runner) {
    for (const proj of projectReport.active) {
      await ensureL3IndexFresh(globalPaths, proj.project_id, proj.repo_root).catch(() => undefined);
    }
  }

  const launcherRepaired = preflight.cli.launcher_repaired || launcherRepairedNow;
  const launcherOk = preflight.cli.shim_present || launcherRepaired;
  const launcherStatus: DoctorData["launcher"]["status"] = launcherRepaired
    ? "repaired"
    : preflight.cli.shim_present
      ? "ok"
      : preflight.cli.suspected_manual_uninstall
        ? "missing"
        : "not_installed";

  const tools: readonly ToolCheckResult[] = [
    envReport.tools.git,
    envReport.tools.node,
    envReport.tools.python,
    envReport.tools.uv,
    envReport.tools.skillspector,
  ];

  const healthy = envReport.ok && (launcherOk || !preflight.cli.suspected_manual_uninstall);

  return {
    version,
    healthy,
    tools,
    connectedAdapters: adaptersRegistry.adapters.map((a) => ({
      id: a.id,
      displayName: a.display_name,
    })),
    adaptersDiff: {
      added: preflight.adapters.added,
      repaired: preflight.adapters.repaired,
      removed: preflight.adapters.removed,
      healthy: preflight.adapters.healthy,
    },
    launcher: {
      status: launcherStatus,
      path: preflight.cli.shim_path,
    },
    repos: {
      active: projectReport.active.length,
      missing: projectReport.missing.length,
    },
    sessions: {
      open: sessionReport.open_sessions.length,
      broken: sessionReport.broken_sessions.length,
      stale: sessionReport.stale_claims.length,
      brokenDetails: sessionReport.broken_sessions.map((b) => ({
        projectId: b.project_id,
        sessionId: b.session_id,
        reason: b.reason,
      })),
      staleDetails: sessionReport.stale_claims.map((s) => ({
        slug: s.slug,
        ownerHarness: s.owner_harness,
        claimedAt: s.claimed_at,
      })),
    },
    orphanWorktreesPruned: sessionReport.pruned_worktrees.length,
    update: {
      status: preflight.update.status,
      available: preflight.update.update_available,
      latestVersion: preflight.update.latest_version,
      blockedBySessions: preflight.update_blocked_by_sessions,
      message: preflight.update.message,
    },
  };
}
