import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type {
  GitRemoteProvider,
  ProjectManifest,
  WarningPolicy,
} from "../shared/types.js";
import { readJsonIfExists } from "./fs-atomic.js";
import { execGit } from "./git/exec.js";
import { getProjectPaths, resolveAmoraHome } from "./paths.js";

export type DirectoryClassification =
  | "not_exists"
  | "already_initialized"
  | "greenfield"
  | "brownfield"
  | "home_directory";

export interface DirectoryInspectionReport {
  readonly target_path: string;
  readonly exists: boolean;
  readonly classification: DirectoryClassification;
  readonly recommended_mode: "new" | "onboard" | "already_initialized" | "choose_subdir";
  readonly has_amora: boolean;
  readonly has_git: boolean;
  readonly has_remote: boolean;
  readonly detected_remote_provider: GitRemoteProvider | "other";
  readonly preserved_neutral_files: readonly string[];
  readonly non_neutral_samples: readonly string[];
  readonly has_brand_assets: boolean;
  readonly project_name?: string;
  readonly project_summary?: string;
  readonly last_dependency_update_at?: string | null;
  readonly update_older_than_7_days?: boolean;
  readonly warning_policy?: WarningPolicy;
  readonly git_remote_provider?: GitRemoteProvider;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Closed, strictly deterministic allowlist of neutral files/directories allowed
 * inside a directory eligible for `new` (greenfield). Anything outside this set
 * (including `.github/`, `.vscode/`, manifests, configs, or source code)
 * deterministically classifies the directory as `brownfield`.
 */
const ALLOWED_EXACT_NAMES = new Set<string>([
  ".git",
  ".gitignore",
  ".gitattributes",
  ".ds_store",
  "thumbs.db",
]);

const ALLOWED_BASENAME_PREFIXES = ["readme", "license", "copying"];

const ALLOWED_TEXT_DOC_EXTS = new Set<string>([".md", ".txt", ".pdf"]);

const BRAND_ASSET_EXTS = new Set<string>([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".svg",
  ".ico",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
]);

function isAllowedNeutralFile(filename: string): { readonly allowed: boolean; readonly isBrandAsset: boolean } {
  const lower = filename.toLowerCase();
  if (ALLOWED_EXACT_NAMES.has(lower)) {
    return { allowed: true, isBrandAsset: false };
  }
  for (const prefix of ALLOWED_BASENAME_PREFIXES) {
    if (lower === prefix || lower.startsWith(`${prefix}.`) || lower.startsWith(`${prefix}-`) || lower.startsWith(`${prefix}_`)) {
      return { allowed: true, isBrandAsset: false };
    }
  }
  const ext = path.extname(lower);
  if (ALLOWED_TEXT_DOC_EXTS.has(ext)) {
    return { allowed: true, isBrandAsset: false };
  }
  if (BRAND_ASSET_EXTS.has(ext)) {
    return { allowed: true, isBrandAsset: true };
  }
  return { allowed: false, isBrandAsset: false };
}

export function isDependencyUpdateStale(
  lastUpdateIso: string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!lastUpdateIso) {
    return true;
  }
  const ts = Date.parse(lastUpdateIso);
  if (Number.isNaN(ts)) {
    return true;
  }
  return now.getTime() - ts > SEVEN_DAYS_MS;
}

async function detectRemoteInfo(repoRoot: string): Promise<{
  readonly hasRemote: boolean;
  readonly provider: GitRemoteProvider | "other";
}> {
  try {
    const res = await execGit(repoRoot, ["remote", "get-url", "origin"]);
    const url = res.stdout.trim().toLowerCase();
    if (!url) {
      return { hasRemote: false, provider: "none" };
    }
    if (url.includes("github.com")) {
      return { hasRemote: true, provider: "github" };
    }
    if (url.includes("gitlab.com") || url.includes("gitlab")) {
      return { hasRemote: true, provider: "gitlab" };
    }
    return { hasRemote: true, provider: "other" };
  } catch {
    return { hasRemote: false, provider: "none" };
  }
}

async function walkForInspection(
  rootDir: string,
  currentDir: string,
  depth: number,
  state: {
    readonly neutralFiles: string[];
    readonly nonNeutralSamples: string[];
    hasBrandAssets: boolean;
  },
): Promise<void> {
  if (depth > 5) {
    return;
  }
  let entries;
  try {
    entries = await fs.readdir(currentDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const lower = entry.name.toLowerCase();
    const fullPath = path.join(currentDir, entry.name);
    const relPath = path.relative(rootDir, fullPath).replace(/\\/g, "/");

    if (entry.isDirectory()) {
      if (lower === ".git") {
        if (state.neutralFiles.length < 10) {
          state.neutralFiles.push(".git/");
        }
        continue;
      }
      if (lower === ".amora") {
        continue;
      }
      // Hidden directories other than .git (e.g. .github, .vscode, .idea) are explicitly outside the greenfield allowlist
      if (entry.name.startsWith(".")) {
        if (state.nonNeutralSamples.length < 8) {
          state.nonNeutralSamples.push(`${relPath}/`);
        }
        continue;
      }
      if (lower === "node_modules" || lower === "dist" || lower === "build" || lower === "target" || lower === "vendor") {
        if (state.nonNeutralSamples.length < 8) {
          state.nonNeutralSamples.push(`${relPath}/`);
        }
        continue;
      }
      await walkForInspection(rootDir, fullPath, depth + 1, state);
      continue;
    }

    const verdict = isAllowedNeutralFile(entry.name);
    if (verdict.isBrandAsset) {
      state.hasBrandAssets = true;
    }
    if (verdict.allowed) {
      if (state.neutralFiles.length < 10) {
        state.neutralFiles.push(relPath);
      }
    } else if (state.nonNeutralSamples.length < 8) {
      state.nonNeutralSamples.push(relPath);
    }
  }
}

export interface InspectProjectOptions {
  readonly now?: Date;
  readonly homeDir?: string;
  readonly amoraHome?: string;
}

function isHomeOrSystemRoot(resolvedDir: string, homeDir: string): boolean {
  const normalizedTarget = path.resolve(resolvedDir);
  const normalizedHome = path.resolve(homeDir);
  const filesystemRoot = path.parse(normalizedTarget).root;
  return normalizedTarget === normalizedHome || normalizedTarget === filesystemRoot;
}

export async function inspectProjectDirectory(
  targetPath: string,
  nowOrOptions: Date | InspectProjectOptions = {},
): Promise<DirectoryInspectionReport> {
  const options: InspectProjectOptions =
    nowOrOptions instanceof Date ? { now: nowOrOptions } : nowOrOptions;
  const now = options.now ?? new Date();
  const homeDir = path.resolve(options.homeDir ?? os.homedir());
  const amoraHome = path.resolve(options.amoraHome ?? resolveAmoraHome());
  const resolved = path.resolve(targetPath);

  if (isHomeOrSystemRoot(resolved, homeDir)) {
    return {
      target_path: resolved,
      exists: true,
      classification: "home_directory",
      recommended_mode: "choose_subdir",
      has_amora: false,
      has_git: false,
      has_remote: false,
      detected_remote_provider: "none",
      preserved_neutral_files: [],
      non_neutral_samples: [],
      has_brand_assets: false,
    };
  }

  let exists: boolean;
  try {
    const stat = await fs.stat(resolved);
    if (!stat.isDirectory()) {
      throw new Error(`Target path '${resolved}' exists but is not a directory.`);
    }
    exists = true;
  } catch (err) {
    if (err instanceof Error && err.message.includes("not a directory")) {
      throw err;
    }
    exists = false;
  }

  if (!exists) {
    return {
      target_path: resolved,
      exists: false,
      classification: "not_exists",
      recommended_mode: "new",
      has_amora: false,
      has_git: false,
      has_remote: false,
      detected_remote_provider: "none",
      preserved_neutral_files: [],
      non_neutral_samples: [],
      has_brand_assets: false,
    };
  }

  const projectPaths = getProjectPaths(resolved);
  const isGlobalAmoraDir = path.resolve(projectPaths.amoraDir) === amoraHome;
  let hasAmora: boolean;
  if (isGlobalAmoraDir) {
    hasAmora = false;
  } else {
    try {
      const st = await fs.stat(projectPaths.projectManifestFile);
      hasAmora = st.isFile();
    } catch {
      hasAmora = false;
    }
  }

  let hasGit: boolean;
  try {
    await fs.access(path.join(resolved, ".git"));
    hasGit = true;
  } catch {
    hasGit = false;
  }

  const remoteInfo = hasGit
    ? await detectRemoteInfo(resolved)
    : { hasRemote: false, provider: "none" as const };

  const scanState = {
    neutralFiles: [] as string[],
    nonNeutralSamples: [] as string[],
    hasBrandAssets: false,
  };
  await walkForInspection(resolved, resolved, 0, scanState);

  if (hasAmora) {
    const manifest = await readJsonIfExists<Partial<ProjectManifest>>(
      projectPaths.projectManifestFile,
    ).catch(() => null);
    const lastDepUpdate = manifest?.last_dependency_update_at ?? null;
    const warningPolicy: WarningPolicy =
      manifest?.warning_policy ??
      (manifest?.warnings_as_errors === false ? "no_new_warnings" : "strict_zero");
    const remoteProvider: GitRemoteProvider =
      manifest?.git_remote_provider ??
      (remoteInfo.provider === "github" || remoteInfo.provider === "gitlab"
        ? remoteInfo.provider
        : "none");

    return {
      target_path: resolved,
      exists: true,
      classification: "already_initialized",
      recommended_mode: "already_initialized",
      has_amora: true,
      has_git: hasGit,
      has_remote: remoteInfo.hasRemote,
      detected_remote_provider: remoteInfo.provider,
      preserved_neutral_files: scanState.neutralFiles,
      non_neutral_samples: scanState.nonNeutralSamples,
      has_brand_assets: scanState.hasBrandAssets,
      project_name: manifest?.name ?? path.basename(resolved),
      ...(manifest?.summary !== undefined ? { project_summary: manifest.summary } : {}),
      last_dependency_update_at: lastDepUpdate,
      update_older_than_7_days: isDependencyUpdateStale(lastDepUpdate, now),
      warning_policy: warningPolicy,
      git_remote_provider: remoteProvider,
    };
  }

  const isBrownfield = scanState.nonNeutralSamples.length > 0;
  return {
    target_path: resolved,
    exists: true,
    classification: isBrownfield ? "brownfield" : "greenfield",
    recommended_mode: isBrownfield ? "onboard" : "new",
    has_amora: false,
    has_git: hasGit,
    has_remote: remoteInfo.hasRemote,
    detected_remote_provider: remoteInfo.provider,
    preserved_neutral_files: scanState.neutralFiles,
    non_neutral_samples: scanState.nonNeutralSamples,
    has_brand_assets: scanState.hasBrandAssets,
  };
}
