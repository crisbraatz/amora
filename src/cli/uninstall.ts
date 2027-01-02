import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { promisify } from "node:util";
import { unlinkAllAdapters } from "../core/adapters/linker.js";
import { writeFileAtomic } from "../core/fs-atomic.js";
import { execGit } from "../core/git/exec.js";
import type { AmoraGlobalPaths } from "../core/paths.js";
import { loadProjectsRegistry } from "../core/projects.js";
import { listOpenSessions } from "../core/session/store.js";

const execFileAsync = promisify(execFile);

export interface UninstallOptions {
  readonly homeDir?: string;
  readonly platform?: NodeJS.Platform;
}

export interface UninstallResult {
  readonly removedRoot: string;
  readonly unlinkedAdapters: readonly string[];
  readonly cleanedProfiles: readonly string[];
  readonly cleanedWindowsPath: boolean;
  readonly openSessionsRemoved: number;
}

const SHELL_MARKER_RE =
  /\n?# >>> amora initialize >>>[\s\S]*?# <<< amora initialize <<<\n?/g;

async function stripAmoraShellBlocks(homeDir: string): Promise<readonly string[]> {
  const candidates = [
    path.join(homeDir, ".zshrc"),
    path.join(homeDir, ".zprofile"),
    path.join(homeDir, ".bashrc"),
    path.join(homeDir, ".bash_profile"),
    path.join(homeDir, ".profile"),
    path.join(homeDir, ".config", "fish", "config.fish"),
  ];

  const cleaned: string[] = [];
  for (const filePath of candidates) {
    let raw: string;
    try {
      raw = await fs.readFile(filePath, "utf8");
    } catch {
      continue;
    }
    if (!raw.includes("# >>> amora initialize >>>")) {
      continue;
    }
    const updated = raw.replace(SHELL_MARKER_RE, "\n").replace(/^\n+/, "");
    await writeFileAtomic(filePath, updated.length > 0 ? `${updated.trimEnd()}\n` : "");
    cleaned.push(filePath);
  }
  return cleaned;
}

async function removeLocalBinSymlinks(
  homeDir: string,
  amoraBinDir: string,
): Promise<readonly string[]> {
  const localBin = path.join(homeDir, ".local", "bin");
  const resolvedBinDir = path.resolve(amoraBinDir);
  const removed: string[] = [];

  for (const name of ["amora", "amora-core"]) {
    const linkPath = path.join(localBin, name);
    try {
      const stat = await fs.lstat(linkPath);
      if (!stat.isSymbolicLink()) {
        continue;
      }
      const target = await fs.readlink(linkPath);
      const resolvedTarget = path.resolve(path.dirname(linkPath), target);
      if (resolvedTarget.startsWith(resolvedBinDir)) {
        await fs.rm(linkPath, { force: true });
        removed.push(linkPath);
      }
    } catch {
      // Ignore missing or unreadable entries
    }
  }
  return removed;
}

async function removeWindowsUserPathEntry(binDir: string): Promise<boolean> {
  const script = [
    "$target = $env:AMORA_UNINSTALL_BIN_DIR",
    "$current = [Environment]::GetEnvironmentVariable('Path', 'User')",
    "if (-not $current) { exit 0 }",
    "$parts = $current -split ';' | Where-Object { $_ -and ($_.TrimEnd('\\').ToLowerInvariant() -ne $target.TrimEnd('\\').ToLowerInvariant()) }",
    "$next = ($parts -join ';')",
    "if ($next -ne $current) { [Environment]::SetEnvironmentVariable('Path', $next, 'User'); Write-Output 'CLEANED' }",
  ].join("; ");
  try {
    const { stdout } = await execFileAsync(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-Command", script],
      {
        shell: false,
        windowsHide: true,
        timeout: 10_000,
        env: { ...process.env, AMORA_UNINSTALL_BIN_DIR: path.resolve(binDir) },
      },
    );
    return stdout.includes("CLEANED");
  } catch {
    return false;
  }
}

/**
 * Removes ONLY the global Amora installation (`~/.amora/`), Amora-managed
 * command entrypoints from connected AI assistants, and Amora shell PATH entries.
 * NEVER touches `<repo>/.amora/` inside any user project repository.
 */
export async function executeAmoraUninstall(
  globalPaths: AmoraGlobalPaths,
  options: UninstallOptions = {},
): Promise<UninstallResult> {
  const homeDir = path.resolve(options.homeDir ?? os.homedir());
  const platform = options.platform ?? process.platform;
  const openSessions = await listOpenSessions(globalPaths).catch(() => []);
  const projectsRegistry = await loadProjectsRegistry(globalPaths).catch(() => ({
    schema_version: "1.0" as const,
    projects: [],
  }));
  const unlinkedAdapters = await unlinkAllAdapters(globalPaths).catch(() => [] as readonly string[]);
  const cleanedProfiles = await stripAmoraShellBlocks(homeDir).catch(() => [] as readonly string[]);
  await removeLocalBinSymlinks(homeDir, globalPaths.binDir).catch(() => [] as readonly string[]);
  const cleanedWindowsPath =
    platform === "win32" ? await removeWindowsUserPathEntry(globalPaths.binDir) : false;
  await fs.rm(globalPaths.root, { recursive: true, force: true });

  const uniqueRoots = new Set<string>([
    ...openSessions.map((s) => s.project_root),
    ...projectsRegistry.projects.map((p) => p.repo_root),
  ]);
  for (const root of uniqueRoots) {
    await execGit(root, ["worktree", "prune"]).catch(() => undefined);
  }

  return {
    removedRoot: globalPaths.root,
    unlinkedAdapters,
    cleanedProfiles,
    cleanedWindowsPath,
    openSessionsRemoved: openSessions.length,
  };
}
