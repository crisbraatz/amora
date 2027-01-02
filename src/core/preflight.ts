import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { reconcileAdapters } from "./adapters/linker.js";
import { writeFileAtomic } from "./fs-atomic.js";
import { detectOsLocale } from "./locale.js";
import type { AmoraGlobalPaths } from "./paths.js";
import { countOpenSessions } from "./session/store.js";
import { runDailyUpdateCheck, type UpdateCheckResult } from "./update-check.js";

export interface AdapterReconcileSummary {
  readonly added: readonly string[];
  readonly repaired: readonly string[];
  readonly removed: readonly string[];
  readonly healthy: readonly string[];
}

export type AdapterReconciler = (globalPaths: AmoraGlobalPaths) => Promise<AdapterReconcileSummary>;

export interface CliIntegrityStatus {
  readonly installed: boolean;
  readonly shim_path: string;
  readonly shim_present: boolean;
  readonly core_shim_present: boolean;
  readonly manifest_present: boolean;
  readonly launcher_repaired: boolean;
  readonly suspected_manual_uninstall: boolean;
}

export interface PreflightReport {
  readonly duration_ms: number;
  readonly detected_os_locale: string;
  readonly cli: CliIntegrityStatus;
  readonly adapters: AdapterReconcileSummary;
  readonly update: UpdateCheckResult;
  readonly open_sessions_count: number;
  readonly update_blocked_by_sessions: boolean;
}

export interface RunPreflightOptions {
  readonly currentVersion: string;
  readonly homeDir?: string;
  readonly platform?: NodeJS.Platform;
  readonly env?: NodeJS.ProcessEnv;
  readonly now?: Date;
  readonly fetchImpl?: typeof fetch;
  readonly adapterReconciler?: AdapterReconciler;
  readonly skipSystemAppProbe?: boolean;
  readonly commandsSourceDir?: string;
}

async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

export async function repairGlobalLaunchers(
  globalPaths: AmoraGlobalPaths,
  platform: NodeJS.Platform,
  homeDir: string = os.homedir(),
): Promise<boolean> {
  const cliEntry = path.join(globalPaths.runtimeDir, "dist", "src", "cli", "index.js");
  if (!(await pathExists(cliEntry))) {
    return false;
  }
  try {
    if (platform === "win32") {
      const escapedRoot = globalPaths.root.replace(/"/g, "");
      await writeFileAtomic(
        path.join(globalPaths.binDir, "amora.cmd"),
        `@echo off\r\nif not defined AMORA_HOME set "AMORA_HOME=${escapedRoot}"\r\nnode "%AMORA_HOME%\\runtime\\dist\\src\\cli\\index.js" %*\r\n`,
      );
      await writeFileAtomic(
        path.join(globalPaths.binDir, "amora-core.cmd"),
        `@echo off\r\nif not defined AMORA_HOME set "AMORA_HOME=${escapedRoot}"\r\nnode "%AMORA_HOME%\\runtime\\dist\\src\\core\\index.js" %*\r\n`,
      );
    } else {
      const amoraShim = path.join(globalPaths.binDir, "amora");
      const coreShim = path.join(globalPaths.binDir, "amora-core");
      await writeFileAtomic(
        amoraShim,
        `#!/bin/sh\nset -eu\nexec node "\${AMORA_HOME:-${globalPaths.root}}/runtime/dist/src/cli/index.js" "$@"\n`,
      );
      await writeFileAtomic(
        coreShim,
        `#!/bin/sh\nset -eu\nexec node "\${AMORA_HOME:-${globalPaths.root}}/runtime/dist/src/core/index.js" "$@"\n`,
      );
      await fs.chmod(amoraShim, 0o755);
      await fs.chmod(coreShim, 0o755);

      const localBin = path.join(homeDir, ".local", "bin");
      if (await pathExists(localBin)) {
        for (const [name, target] of [
          ["amora", amoraShim],
          ["amora-core", coreShim],
        ] as const) {
          const linkPath = path.join(localBin, name);
          try {
            const stat = await fs.lstat(linkPath);
            if (!stat.isSymbolicLink()) {
              continue;
            }
            await fs.rm(linkPath, { force: true });
          } catch {
            // Link does not exist yet
          }
          await fs.symlink(target, linkPath).catch(() => undefined);
        }
      }
    }
    return true;
  } catch {
    return false;
  }
}

async function checkCliIntegrity(
  globalPaths: AmoraGlobalPaths,
  platform: NodeJS.Platform,
  homeDir: string,
): Promise<CliIntegrityStatus> {
  const shimName = platform === "win32" ? "amora.cmd" : "amora";
  const coreShimName = platform === "win32" ? "amora-core.cmd" : "amora-core";
  const shimPath = path.join(globalPaths.binDir, shimName);
  const coreShimPath = path.join(globalPaths.binDir, coreShimName);
  const runtimeEntry = path.join(globalPaths.runtimeDir, "dist", "src", "cli", "index.js");

  let [shimPresent, coreShimPresent] = await Promise.all([
    pathExists(shimPath),
    pathExists(coreShimPath),
  ]);
  const [manifestPresent, rootExists, runtimePresent] = await Promise.all([
    pathExists(globalPaths.manifestFile),
    pathExists(globalPaths.root),
    pathExists(runtimeEntry),
  ]);

  let launcherRepaired = false;
  if (manifestPresent && runtimePresent && (!shimPresent || !coreShimPresent)) {
    launcherRepaired = await repairGlobalLaunchers(globalPaths, platform, homeDir);
    if (launcherRepaired) {
      [shimPresent, coreShimPresent] = await Promise.all([
        pathExists(shimPath),
        pathExists(coreShimPath),
      ]);
    }
  }

  const installed = shimPresent && coreShimPresent && manifestPresent;
  const suspectedManualUninstall =
    (rootExists && manifestPresent && (!shimPresent || !coreShimPresent)) ||
    (rootExists && !manifestPresent && (shimPresent || coreShimPresent || runtimePresent));

  return {
    installed,
    shim_path: shimPath,
    shim_present: shimPresent,
    core_shim_present: coreShimPresent,
    manifest_present: manifestPresent,
    launcher_repaired: launcherRepaired,
    suspected_manual_uninstall: suspectedManualUninstall,
  };
}

export async function runPreflight(
  globalPaths: AmoraGlobalPaths,
  options: RunPreflightOptions,
): Promise<PreflightReport> {
  const startedAt = performance.now();
  const platform = options.platform ?? process.platform;
  const homeDir = path.resolve(options.homeDir ?? os.homedir());

  const [cli, adapters, update, openSessionsCount] = await Promise.all([
    checkCliIntegrity(globalPaths, platform, homeDir),
    options.adapterReconciler
      ? options.adapterReconciler(globalPaths)
      : reconcileAdapters(globalPaths, {
          ...(options.homeDir !== undefined ? { homeDir: options.homeDir } : {}),
          ...(options.env !== undefined ? { env: options.env } : {}),
          platform,
          ...(options.skipSystemAppProbe !== undefined
            ? { skipSystemAppProbe: options.skipSystemAppProbe }
            : {}),
          ...(options.commandsSourceDir !== undefined
            ? { commandsSourceDir: options.commandsSourceDir }
            : {}),
        }),
    runDailyUpdateCheck(globalPaths, {
      currentVersion: options.currentVersion,
      ...(options.now !== undefined ? { now: options.now } : {}),
      ...(options.env !== undefined ? { env: options.env } : {}),
      ...(options.fetchImpl !== undefined ? { fetchImpl: options.fetchImpl } : {}),
    }),
    countOpenSessions(globalPaths),
  ]);

  const detectedOsLocale = detectOsLocale({
    ...(options.env !== undefined ? { env: options.env } : {}),
    platform,
  });

  return {
    duration_ms: Math.round((performance.now() - startedAt) * 100) / 100,
    detected_os_locale: detectedOsLocale,
    cli,
    adapters,
    update,
    open_sessions_count: openSessionsCount,
    update_blocked_by_sessions: update.update_available && openSessionsCount > 0,
  };
}
