import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import type { AdapterId } from "../../shared/types.js";

export type AdapterEntrypointFormat = "command_md" | "skill_entrypoint_md";

export interface AdapterProviderSpec {
  readonly id: AdapterId;
  readonly displayName: string;
  readonly format: AdapterEntrypointFormat;
  readonly resolveConfigRoot: (homeDir: string, env: NodeJS.ProcessEnv, platform: NodeJS.Platform) => string;
  readonly resolveTargetDir: (homeDir: string, env: NodeJS.ProcessEnv, platform: NodeJS.Platform) => string;
  readonly binaryNames: readonly string[];
  readonly appPaths?: (homeDir: string, platform: NodeJS.Platform) => readonly string[];
  readonly extensionPrefixes?: readonly string[];
}

function resolveXdgConfigHome(homeDir: string, env: NodeJS.ProcessEnv): string {
  const xdg = env["XDG_CONFIG_HOME"]?.trim();
  if (xdg) {
    return path.resolve(xdg);
  }
  return path.join(homeDir, ".config");
}

export const ADAPTER_PROVIDERS: readonly AdapterProviderSpec[] = [
  {
    id: "claude",
    displayName: "Claude Code",
    format: "command_md",
    resolveConfigRoot: (home) => path.join(home, ".claude"),
    resolveTargetDir: (home) => path.join(home, ".claude", "commands"),
    binaryNames: ["claude"],
  },
  {
    id: "codex",
    displayName: "OpenAI Codex",
    format: "skill_entrypoint_md",
    resolveConfigRoot: (home) => path.join(home, ".codex"),
    resolveTargetDir: (home) => path.join(home, ".codex", "skills"),
    binaryNames: ["codex"],
  },
  {
    id: "antigravity",
    displayName: "Google Antigravity",
    format: "skill_entrypoint_md",
    resolveConfigRoot: (home) => path.join(home, ".gemini", "config"),
    resolveTargetDir: (home) => path.join(home, ".gemini", "config", "skills"),
    binaryNames: ["agy"],
  },
  {
    id: "cursor",
    displayName: "Cursor",
    format: "command_md",
    resolveConfigRoot: (home) => path.join(home, ".cursor"),
    resolveTargetDir: (home) => path.join(home, ".cursor", "commands"),
    binaryNames: ["cursor"],
    appPaths: (home, platform) => {
      if (platform === "darwin") {
        return ["/Applications/Cursor.app"];
      }
      if (platform === "win32") {
        return [path.join(home, "AppData", "Local", "Programs", "cursor", "Cursor.exe")];
      }
      return ["/usr/bin/cursor", "/usr/share/cursor/cursor"];
    },
  },
  {
    id: "windsurf",
    displayName: "Windsurf",
    format: "command_md",
    resolveConfigRoot: (home) => path.join(home, ".codeium", "windsurf"),
    resolveTargetDir: (home) => path.join(home, ".codeium", "windsurf", "global_workflows"),
    binaryNames: ["windsurf"],
    appPaths: (home, platform) => {
      if (platform === "darwin") {
        return ["/Applications/Windsurf.app"];
      }
      if (platform === "win32") {
        return [path.join(home, "AppData", "Local", "Programs", "Windsurf", "Windsurf.exe")];
      }
      return ["/usr/bin/windsurf", "/usr/share/windsurf/windsurf"];
    },
  },
  {
    id: "opencode",
    displayName: "OpenCode",
    format: "command_md",
    resolveConfigRoot: (home, env) => path.join(resolveXdgConfigHome(home, env), "opencode"),
    resolveTargetDir: (home, env) => path.join(resolveXdgConfigHome(home, env), "opencode", "commands"),
    binaryNames: ["opencode"],
  },
  {
    id: "copilot",
    displayName: "GitHub Copilot",
    format: "skill_entrypoint_md",
    resolveConfigRoot: (home) => path.join(home, ".copilot"),
    resolveTargetDir: (home) => path.join(home, ".copilot", "skills"),
    binaryNames: ["copilot"],
    extensionPrefixes: ["github.copilot"],
  },
  {
    id: "roo",
    displayName: "Roo Code",
    format: "command_md",
    resolveConfigRoot: (home) => path.join(home, ".roo"),
    resolveTargetDir: (home) => path.join(home, ".roo", "commands"),
    binaryNames: ["roo"],
    extensionPrefixes: ["rooveterinaryinc.roo-cline"],
  },
  {
    id: "cline",
    displayName: "Cline",
    format: "command_md",
    resolveConfigRoot: (home) => path.join(home, ".cline"),
    resolveTargetDir: (home) => path.join(home, ".cline", "workflows"),
    binaryNames: ["cline"],
    extensionPrefixes: ["saoudrizwan.claude-dev"],
  },
];

export function getAdapterProvider(id: AdapterId): AdapterProviderSpec {
  const found = ADAPTER_PROVIDERS.find((provider) => provider.id === id);
  if (!found) {
    throw new Error(`Unknown adapter provider '${id}'.`);
  }
  return found;
}

export interface AdapterDetectionResult {
  readonly id: AdapterId;
  readonly displayName: string;
  readonly installed: boolean;
  readonly configRoot: string;
  readonly targetDir: string;
  readonly signals: {
    readonly binaryFound: boolean;
    readonly appFound: boolean;
    readonly extensionFound: boolean;
    readonly nonAmoraConfigPresent: boolean;
  };
}

export interface AdapterDetectionOptions {
  readonly homeDir?: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly platform?: NodeJS.Platform;
  readonly managedFilesByAdapter?: ReadonlyMap<AdapterId, ReadonlySet<string>>;
  readonly previouslyHadInstallSignal?: ReadonlySet<AdapterId>;
  readonly skipSystemAppProbe?: boolean;
}

async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

function normalizeComparePath(filePath: string, platform: NodeJS.Platform): string {
  const resolved = path.resolve(filePath);
  return platform === "win32" ? resolved.toLowerCase() : resolved;
}

function getEnvPathValue(env: NodeJS.ProcessEnv): string {
  const key = Object.keys(env).find((k) => k.toLowerCase() === "path");
  return key ? (env[key] ?? "") : "";
}

async function findBinaryInSearchPaths(
  binaryNames: readonly string[],
  homeDir: string,
  env: NodeJS.ProcessEnv,
  platform: NodeJS.Platform,
): Promise<boolean> {
  const sep = platform === "win32" ? ";" : ":";
  const pathRaw = getEnvPathValue(env);
  const searchDirs = [
    ...pathRaw.split(sep).filter(Boolean),
    path.join(homeDir, ".local", "bin"),
  ];
  const exts = platform === "win32" ? [".exe", ".cmd", ".bat", ""] : [""];

  for (const dir of searchDirs) {
    for (const bin of binaryNames) {
      for (const ext of exts) {
        const candidate = path.join(dir, `${bin}${ext}`);
        if (await pathExists(candidate)) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Checks whether a config root contains files/directories beyond Amora-managed command files,
 * so removing an AI assistant cleanly triggers uninstall reconciliation without false positives.
 */
async function hasNonAmoraConfigContent(
  configRoot: string,
  managedFiles: ReadonlySet<string>,
  platform: NodeJS.Platform,
): Promise<boolean> {
  let entries;
  try {
    entries = await fs.readdir(configRoot, { withFileTypes: true });
  } catch {
    return false;
  }

  for (const entry of entries) {
    const full = path.resolve(configRoot, entry.name);
    if (entry.isFile()) {
      if (!managedFiles.has(normalizeComparePath(full, platform))) {
        return true;
      }
      continue;
    }
    if (entry.isDirectory()) {
      const hasAnyOther = await hasNonAmoraConfigContent(full, managedFiles, platform);
      if (hasAnyOther) {
        return true;
      }
    }
  }
  return false;
}

async function findIdeExtension(
  prefixes: readonly string[] | undefined,
  homeDir: string,
): Promise<boolean> {
  if (!prefixes || prefixes.length === 0) {
    return false;
  }
  const extensionRoots = [
    path.join(homeDir, ".vscode", "extensions"),
    path.join(homeDir, ".vscode-insiders", "extensions"),
    path.join(homeDir, ".cursor", "extensions"),
    path.join(homeDir, ".windsurf", "extensions"),
  ];
  for (const root of extensionRoots) {
    let entries: string[];
    try {
      entries = await fs.readdir(root);
    } catch {
      continue;
    }
    for (const entry of entries) {
      const lower = entry.toLowerCase();
      if (prefixes.some((prefix) => lower.startsWith(prefix.toLowerCase()))) {
        return true;
      }
    }
  }
  return false;
}

export async function detectAdapter(
  provider: AdapterProviderSpec,
  options: AdapterDetectionOptions = {},
): Promise<AdapterDetectionResult> {
  const homeDir = path.resolve(options.homeDir ?? os.homedir());
  const env = options.env ?? process.env;
  const platform = options.platform ?? process.platform;
  const configRoot = provider.resolveConfigRoot(homeDir, env, platform);
  const targetDir = provider.resolveTargetDir(homeDir, env, platform);
  const managedFiles = options.managedFilesByAdapter?.get(provider.id) ?? new Set<string>();

  const binaryFound = await findBinaryInSearchPaths(provider.binaryNames, homeDir, env, platform);

  let appFound = false;
  if (!options.skipSystemAppProbe && provider.appPaths) {
    for (const appPath of provider.appPaths(homeDir, platform)) {
      if (await pathExists(appPath)) {
        appFound = true;
        break;
      }
    }
  }

  const extensionFound = await findIdeExtension(provider.extensionPrefixes, homeDir);
  const hasInstallSignal = binaryFound || appFound || extensionFound;

  const normalizedManaged = new Set<string>(
    [...managedFiles].map((item) => normalizeComparePath(item, platform)),
  );
  const nonAmoraConfigPresent = await hasNonAmoraConfigContent(configRoot, normalizedManaged, platform);
  const wasInstalledViaBinaryOrApp = options.previouslyHadInstallSignal?.has(provider.id) === true;

  // Dual-signal anti-false-positive uninstall detection:
  // If an AI was previously detected via a real binary/app/extension and that install signal
  // has disappeared, treat it as uninstalled even if leftover user config files remain.
  const installed = wasInstalledViaBinaryOrApp
    ? hasInstallSignal
    : hasInstallSignal || nonAmoraConfigPresent;

  return {
    id: provider.id,
    displayName: provider.displayName,
    installed,
    configRoot,
    targetDir,
    signals: {
      binaryFound,
      appFound,
      extensionFound,
      nonAmoraConfigPresent,
    },
  };
}

export async function detectAllAdapters(
  options: AdapterDetectionOptions = {},
): Promise<readonly AdapterDetectionResult[]> {
  return Promise.all(ADAPTER_PROVIDERS.map((provider) => detectAdapter(provider, options)));
}
