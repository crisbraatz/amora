import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { promisify } from "node:util";
import type { BacklogFixSeverity } from "../../shared/types.js";
import type { AmoraGlobalPaths } from "../paths.js";
import { sanitizeText } from "./sanitizer.js";

const execFileAsync = promisify(execFile);

export type ScannerId = "gitleaks" | "osv-scanner" | "opengrep" | "trivy" | "zizmor";

export type ScannerCategory = "secrets" | "sca" | "sast" | "container_iac" | "ci_workflows";

export type SecurityScanMode = "diff" | "full";

export interface ScannerDetectionItem {
  readonly id: ScannerId;
  readonly category: ScannerCategory;
  readonly applicable: boolean;
  readonly reason: string;
  readonly available: boolean;
  readonly binary_path: string | null;
  readonly source: "path" | "amora_tools" | "missing";
}

export interface SecurityDetectReport {
  readonly repo_root: string;
  readonly applicable_scanners: readonly ScannerId[];
  readonly missing_scanners: readonly ScannerId[];
  readonly scanners: readonly ScannerDetectionItem[];
}

export interface SecurityEnsureResult {
  readonly ensured: readonly ScannerId[];
  readonly already_available: readonly ScannerId[];
  readonly installed: readonly ScannerId[];
  readonly failed: readonly { readonly id: ScannerId; readonly error: string }[];
}

export interface SecurityFinding {
  readonly scanner: ScannerId;
  readonly category: ScannerCategory;
  readonly kind: "fix";
  readonly severity: BacklogFixSeverity;
  readonly rule_id: string;
  readonly file?: string;
  readonly line?: number;
  readonly message: string;
}

export interface SecurityRunReport {
  readonly repo_root: string;
  readonly mode: SecurityScanMode;
  readonly executed: readonly ScannerId[];
  readonly skipped: readonly { readonly id: ScannerId; readonly reason: string }[];
  readonly findings: readonly SecurityFinding[];
  readonly counts: {
    readonly high: number;
    readonly medium: number;
    readonly low: number;
    readonly total: number;
  };
}

export interface ScannerCommandOutput {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number;
}

export type ScannerCommandRunner = (
  command: string,
  args: readonly string[],
  cwd: string,
) => Promise<ScannerCommandOutput>;

export interface SecurityDetectOptions {
  readonly env?: NodeJS.ProcessEnv;
  readonly platform?: NodeJS.Platform;
}

export interface SecurityEnsureOptions extends SecurityDetectOptions {
  readonly scanners?: readonly ScannerId[];
  readonly fetchImpl?: typeof fetch;
  readonly arch?: string;
}

export interface SecurityRunOptions extends SecurityEnsureOptions {
  readonly mode?: SecurityScanMode;
  readonly base?: string;
  readonly ensure?: boolean;
  readonly opengrepConfig?: string;
  readonly runner?: ScannerCommandRunner;
}

interface ScannerSpec {
  readonly id: ScannerId;
  readonly category: ScannerCategory;
  readonly repo: string;
  readonly binaryName: string;
}

export const ALL_SCANNER_IDS: readonly ScannerId[] = [
  "gitleaks",
  "osv-scanner",
  "opengrep",
  "trivy",
  "zizmor",
];

const SCANNER_SPECS: Readonly<Record<ScannerId, ScannerSpec>> = {
  gitleaks: {
    id: "gitleaks",
    category: "secrets",
    repo: "gitleaks/gitleaks",
    binaryName: "gitleaks",
  },
  "osv-scanner": {
    id: "osv-scanner",
    category: "sca",
    repo: "google/osv-scanner",
    binaryName: "osv-scanner",
  },
  opengrep: {
    id: "opengrep",
    category: "sast",
    repo: "opengrep/opengrep",
    binaryName: "opengrep",
  },
  trivy: {
    id: "trivy",
    category: "container_iac",
    repo: "aquasecurity/trivy",
    binaryName: "trivy",
  },
  zizmor: {
    id: "zizmor",
    category: "ci_workflows",
    repo: "zizmorcore/zizmor",
    binaryName: "zizmor",
  },
};

const IGNORED_SCAN_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  "out",
  "coverage",
  "target",
  "vendor",
  ".venv",
  "venv",
  "__pycache__",
  ".next",
  ".nuxt",
  ".astro",
  ".amora",
]);

const LOCKFILE_NAMES = new Set([
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "uv.lock",
  "poetry.lock",
  "pipfile.lock",
  "requirements.txt",
  "go.sum",
  "go.mod",
  "cargo.lock",
  "packages.lock.json",
  "pom.xml",
  "gradle.lockfile",
  "gemfile.lock",
  "composer.lock",
  "pubspec.lock",
]);

const SOURCE_CODE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".go",
  ".rs",
  ".cs",
  ".java",
  ".kt",
  ".kts",
  ".rb",
  ".php",
  ".swift",
  ".dart",
  ".c",
  ".cc",
  ".cpp",
  ".h",
  ".hpp",
  ".scala",
]);

const SEVERITY_ORDER: Readonly<Record<BacklogFixSeverity, number>> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function isScannerId(value: string): value is ScannerId {
  return (ALL_SCANNER_IDS as readonly string[]).includes(value);
}

export function normalizeSeverity(raw: string | undefined): BacklogFixSeverity {
  const lower = (raw ?? "").trim().toLowerCase();
  if (lower === "critical" || lower === "high" || lower === "error") {
    return "high";
  }
  if (lower === "medium" || lower === "moderate" || lower === "warning" || lower === "warn") {
    return "medium";
  }
  return "low";
}

function getPathEnvValue(env: NodeJS.ProcessEnv): string {
  for (const [k, v] of Object.entries(env)) {
    if (k.toLowerCase() === "path" && typeof v === "string") {
      return v;
    }
  }
  return "";
}

async function isExecutableFile(filePath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile();
  } catch {
    return false;
  }
}

export async function resolveScannerBinary(
  globalPaths: AmoraGlobalPaths,
  id: ScannerId,
  options: SecurityDetectOptions = {},
): Promise<{ readonly path: string | null; readonly source: "path" | "amora_tools" | "missing" }> {
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  const binName = SCANNER_SPECS[id].binaryName;
  const candidates =
    platform === "win32" ? [`${binName}.exe`, `${binName}.cmd`, binName] : [binName];

  const pathDirs = getPathEnvValue(env)
    .split(platform === "win32" ? ";" : ":")
    .map((d) => d.trim())
    .filter(Boolean);

  for (const dir of pathDirs) {
    for (const name of candidates) {
      const candidate = path.join(dir, name);
      if (await isExecutableFile(candidate)) {
        return { path: candidate, source: "path" };
      }
    }
  }

  for (const name of candidates) {
    const toolPath = path.join(globalPaths.toolsDir, name);
    if (await isExecutableFile(toolPath)) {
      return { path: toolPath, source: "amora_tools" };
    }
  }

  return { path: null, source: "missing" };
}

interface RepoSurfaceSignals {
  hasLockfile: boolean;
  lockfileSample: string | null;
  hasSourceCode: boolean;
  sourceSample: string | null;
  hasContainerOrIac: boolean;
  containerOrIacSample: string | null;
  hasGithubWorkflows: boolean;
  workflowSample: string | null;
}

function isLockfilePath(relPosix: string): boolean {
  const base = path.posix.basename(relPosix).toLowerCase();
  if (LOCKFILE_NAMES.has(base)) {
    return true;
  }
  return base.endsWith(".csproj") || /^requirements.*\.txt$/.test(base);
}

function isSourceCodePath(relPosix: string): boolean {
  const ext = path.posix.extname(relPosix).toLowerCase();
  return SOURCE_CODE_EXTENSIONS.has(ext);
}

function isContainerOrIacPath(relPosix: string): boolean {
  const base = path.posix.basename(relPosix).toLowerCase();
  if (
    base === "dockerfile" ||
    base.startsWith("dockerfile.") ||
    base.endsWith(".dockerfile") ||
    /^docker-compose.*\.(ya?ml)$/.test(base) ||
    /^compose.*\.(ya?ml)$/.test(base) ||
    base === "chart.yaml" ||
    base === "kustomization.yaml" ||
    base === "kustomization.yml" ||
    base.endsWith(".tf")
  ) {
    return true;
  }
  return false;
}

function isGithubWorkflowPath(relPosix: string): boolean {
  return /^\.github\/workflows\/[^/]+\.ya?ml$/i.test(relPosix);
}

async function walkRepoSignals(
  rootDir: string,
  currentDir: string,
  depth: number,
  signals: RepoSurfaceSignals,
): Promise<void> {
  if (depth > 5) {
    return;
  }
  if (
    signals.hasLockfile &&
    signals.hasSourceCode &&
    signals.hasContainerOrIac &&
    signals.hasGithubWorkflows
  ) {
    return;
  }
  let entries;
  try {
    entries = await fs.readdir(currentDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (IGNORED_SCAN_DIRS.has(entry.name)) {
        continue;
      }
      await walkRepoSignals(rootDir, path.join(currentDir, entry.name), depth + 1, signals);
      continue;
    }
    if (!entry.isFile()) {
      continue;
    }
    const relPosix = path
      .relative(rootDir, path.join(currentDir, entry.name))
      .split(path.sep)
      .join("/");

    if (!signals.hasGithubWorkflows && isGithubWorkflowPath(relPosix)) {
      signals.hasGithubWorkflows = true;
      signals.workflowSample = relPosix;
    }
    if (!signals.hasLockfile && isLockfilePath(relPosix)) {
      signals.hasLockfile = true;
      signals.lockfileSample = relPosix;
    }
    if (!signals.hasSourceCode && isSourceCodePath(relPosix)) {
      signals.hasSourceCode = true;
      signals.sourceSample = relPosix;
    }
    if (!signals.hasContainerOrIac && isContainerOrIacPath(relPosix)) {
      signals.hasContainerOrIac = true;
      signals.containerOrIacSample = relPosix;
    }
  }
}

export async function detectApplicableScanners(
  globalPaths: AmoraGlobalPaths,
  repoRoot: string,
  options: SecurityDetectOptions = {},
): Promise<SecurityDetectReport> {
  const resolvedRoot = path.resolve(repoRoot);
  const signals: RepoSurfaceSignals = {
    hasLockfile: false,
    lockfileSample: null,
    hasSourceCode: false,
    sourceSample: null,
    hasContainerOrIac: false,
    containerOrIacSample: null,
    hasGithubWorkflows: false,
    workflowSample: null,
  };
  await walkRepoSignals(resolvedRoot, resolvedRoot, 0, signals);

  const applicability: readonly { id: ScannerId; applicable: boolean; reason: string }[] = [
    {
      id: "gitleaks",
      applicable: true,
      reason: "Universal secret detection across repository files and commits.",
    },
    {
      id: "osv-scanner",
      applicable: signals.hasLockfile,
      reason: signals.hasLockfile
        ? `Dependency manifest/lockfile detected (${signals.lockfileSample ?? "lockfile"}).`
        : "No supported dependency lockfile or manifest detected.",
    },
    {
      id: "opengrep",
      applicable: signals.hasSourceCode,
      reason: signals.hasSourceCode
        ? `Application source code detected (${signals.sourceSample ?? "source"}).`
        : "No application source code files detected.",
    },
    {
      id: "trivy",
      applicable: signals.hasContainerOrIac,
      reason: signals.hasContainerOrIac
        ? `Container or IaC configuration detected (${signals.containerOrIacSample ?? "manifest"}).`
        : "No container or IaC files detected.",
    },
    {
      id: "zizmor",
      applicable: signals.hasGithubWorkflows,
      reason: signals.hasGithubWorkflows
        ? `CI workflow file detected (${signals.workflowSample ?? ".github/workflows"}).`
        : "No .github/workflows/*.yml files detected.",
    },
  ];

  const scanners: ScannerDetectionItem[] = [];
  for (const item of applicability) {
    const resolved = await resolveScannerBinary(globalPaths, item.id, options);
    scanners.push({
      id: item.id,
      category: SCANNER_SPECS[item.id].category,
      applicable: item.applicable,
      reason: item.reason,
      available: resolved.path !== null,
      binary_path: resolved.path,
      source: resolved.source,
    });
  }

  const applicableScanners = scanners.filter((s) => s.applicable).map((s) => s.id);
  const missingScanners = scanners
    .filter((s) => s.applicable && !s.available)
    .map((s) => s.id);

  return {
    repo_root: resolvedRoot,
    applicable_scanners: applicableScanners,
    missing_scanners: missingScanners,
    scanners,
  };
}

interface GitHubReleaseAsset {
  readonly name: string;
  readonly browser_download_url: string;
  readonly digest?: string;
}

interface GitHubReleaseResponse {
  readonly tag_name: string;
  readonly assets: readonly GitHubReleaseAsset[];
}

export function selectReleaseAssetName(
  id: ScannerId,
  assetNames: readonly string[],
  platform: NodeJS.Platform,
  arch: string,
): string | null {
  const isArm = arch === "arm64" || arch === "aarch64";
  const isX64 = arch === "x64" || arch === "amd64" || arch === "x86_64";
  if (!isArm && !isX64) {
    return null;
  }

  const patternsByScanner: Readonly<Record<ScannerId, readonly RegExp[]>> = {
    gitleaks:
      platform === "darwin"
        ? [isArm ? /^gitleaks_.*_darwin_arm64\.tar\.gz$/i : /^gitleaks_.*_darwin_x64\.tar\.gz$/i]
        : platform === "linux"
          ? [isArm ? /^gitleaks_.*_linux_arm64\.tar\.gz$/i : /^gitleaks_.*_linux_x64\.tar\.gz$/i]
          : [isArm ? /^gitleaks_.*_windows_arm64\.zip$/i : /^gitleaks_.*_windows_x64\.zip$/i],
    "osv-scanner":
      platform === "darwin"
        ? [isArm ? /^osv-scanner_darwin_arm64$/i : /^osv-scanner_darwin_amd64$/i]
        : platform === "linux"
          ? [isArm ? /^osv-scanner_linux_arm64$/i : /^osv-scanner_linux_amd64$/i]
          : [isArm ? /^osv-scanner_windows_arm64\.exe$/i : /^osv-scanner_windows_amd64\.exe$/i],
    opengrep:
      platform === "darwin"
        ? [isArm ? /^opengrep_osx_arm64$/i : /^opengrep_osx_x86$/i]
        : platform === "linux"
          ? [isArm ? /^opengrep_linux_aarch64$/i : /^opengrep_linux_x86$/i]
          : [/^opengrep_windows_x86\.exe$/i],
    trivy:
      platform === "darwin"
        ? [
            isArm
              ? /^trivy_.*_macOS-ARM64\.tar\.gz$/i
              : /^trivy_.*_macOS-64bit\.tar\.gz$/i,
          ]
        : platform === "linux"
          ? [
              isArm
                ? /^trivy_.*_Linux-ARM64\.tar\.gz$/i
                : /^trivy_.*_Linux-64bit\.tar\.gz$/i,
            ]
          : [/^trivy_.*_windows-64bit\.zip$/i],
    zizmor:
      platform === "darwin"
        ? [
            isArm
              ? /^zizmor-aarch64-apple-darwin\.tar\.gz$/i
              : /^zizmor-x86_64-apple-darwin\.tar\.gz$/i,
          ]
        : platform === "linux"
          ? [
              isArm
                ? /^zizmor-aarch64-unknown-linux-gnu\.tar\.gz$/i
                : /^zizmor-x86_64-unknown-linux-gnu\.tar\.gz$/i,
            ]
          : [/^zizmor-x86_64-pc-windows-msvc\.zip$/i],
  };

  for (const re of patternsByScanner[id]) {
    const match = assetNames.find((name) => re.test(name));
    if (match) {
      return match;
    }
  }
  return null;
}

async function resolveExpectedSha256(
  asset: GitHubReleaseAsset,
  allAssets: readonly GitHubReleaseAsset[],
  fetchImpl: typeof fetch,
): Promise<string> {
  if (typeof asset.digest === "string" && /^sha256:[0-9a-f]{64}$/i.test(asset.digest)) {
    return asset.digest.slice("sha256:".length).toLowerCase();
  }
  const checksumAsset = allAssets.find((a) =>
    /(?:checksums|sha256sums)/i.test(a.name) && !a.name.endsWith(".sigstore.json"),
  );
  if (!checksumAsset) {
    throw new Error(`Release asset '${asset.name}' has no verifiable SHA-256 digest or checksum file.`);
  }
  const resp = await fetchImpl(checksumAsset.browser_download_url, {
    headers: { "User-Agent": "amora-security-provisioner" },
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch checksum file '${checksumAsset.name}' (HTTP ${String(resp.status)}).`);
  }
  const text = await resp.text();
  for (const line of text.split(/\r?\n/)) {
    const match = /^([0-9a-f]{64})\s+\*?(.+)$/i.exec(line.trim());
    if (match?.[1] && match[2] && path.posix.basename(match[2].trim()) === asset.name) {
      return match[1].toLowerCase();
    }
  }
  throw new Error(`Checksum file '${checksumAsset.name}' did not contain an entry for '${asset.name}'.`);
}

async function findFileRecursive(dir: string, targetNames: readonly string[]): Promise<string | null> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isFile() && targetNames.includes(entry.name)) {
      return full;
    }
    if (entry.isDirectory()) {
      const nested = await findFileRecursive(full, targetNames);
      if (nested) {
        return nested;
      }
    }
  }
  return null;
}

async function installSingleScannerToAmoraTools(
  globalPaths: AmoraGlobalPaths,
  id: ScannerId,
  options: SecurityEnsureOptions,
): Promise<string> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const platform = options.platform ?? process.platform;
  const arch = options.arch ?? process.arch;
  const spec = SCANNER_SPECS[id];

  const apiUrl = `https://api.github.com/repos/${spec.repo}/releases/latest`;
  const env = options.env ?? process.env;
  const ghTokenRaw = env["GITHUB_TOKEN"]?.trim();
  const ghToken = ghTokenRaw && ghTokenRaw.length > 0 ? ghTokenRaw : env["GH_TOKEN"]?.trim();
  const apiHeaders: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "amora-security-provisioner",
    ...(ghToken ? { Authorization: `Bearer ${ghToken}` } : {}),
  };
  const resp = await fetchImpl(apiUrl, { headers: apiHeaders });
  if (!resp.ok) {
    throw new Error(`Failed to query latest release for ${id} (HTTP ${String(resp.status)}).`);
  }
  const release = (await resp.json()) as GitHubReleaseResponse;
  const chosenName = selectReleaseAssetName(
    id,
    release.assets.map((a) => a.name),
    platform,
    arch,
  );
  if (!chosenName) {
    throw new Error(`No prebuilt release asset for ${id} on ${platform}/${arch}.`);
  }
  const asset = release.assets.find((a) => a.name === chosenName);
  if (!asset) {
    throw new Error(`Release asset '${chosenName}' vanished from response.`);
  }

  const expectedSha = await resolveExpectedSha256(asset, release.assets, fetchImpl);
  const binResp = await fetchImpl(asset.browser_download_url, {
    headers: { "User-Agent": "amora-security-provisioner" },
  });
  if (!binResp.ok) {
    throw new Error(`Failed to download ${chosenName} (HTTP ${String(binResp.status)}).`);
  }
  const bytes = Buffer.from(await binResp.arrayBuffer());
  const actualSha = createHash("sha256").update(bytes).digest("hex").toLowerCase();
  if (actualSha !== expectedSha) {
    throw new Error(
      `SHA-256 verification failed for ${chosenName}: expected ${expectedSha}, got ${actualSha}.`,
    );
  }

  await fs.mkdir(globalPaths.toolsDir, { recursive: true });
  const targetFileName = platform === "win32" ? `${spec.binaryName}.exe` : spec.binaryName;
  const finalPath = path.join(globalPaths.toolsDir, targetFileName);
  const tmpStage = await fs.mkdtemp(path.join(os.tmpdir(), `amora-tool-${id}-`));

  try {
    const downloadedPath = path.join(tmpStage, chosenName);
    await fs.writeFile(downloadedPath, bytes);

    let extractedBinary: string;
    if (chosenName.endsWith(".tar.gz")) {
      const extractDir = path.join(tmpStage, "extract");
      await fs.mkdir(extractDir, { recursive: true });
      await execFileAsync("tar", ["-xzf", downloadedPath, "-C", extractDir]);
      const found = await findFileRecursive(extractDir, [spec.binaryName, `${spec.binaryName}.exe`]);
      if (!found) {
        throw new Error(`Archive '${chosenName}' did not contain '${spec.binaryName}'.`);
      }
      extractedBinary = found;
    } else if (chosenName.endsWith(".zip")) {
      const extractDir = path.join(tmpStage, "extract");
      await fs.mkdir(extractDir, { recursive: true });
      if (platform === "win32") {
        await execFileAsync("powershell", [
          "-NoProfile",
          "-Command",
          `Expand-Archive -Path '${downloadedPath}' -DestinationPath '${extractDir}' -Force`,
        ]);
      } else {
        await execFileAsync("unzip", ["-o", downloadedPath, "-d", extractDir]);
      }
      const found = await findFileRecursive(extractDir, [spec.binaryName, `${spec.binaryName}.exe`]);
      if (!found) {
        throw new Error(`Archive '${chosenName}' did not contain '${spec.binaryName}'.`);
      }
      extractedBinary = found;
    } else {
      extractedBinary = downloadedPath;
    }

    const tmpTarget = `${finalPath}.tmp-${String(process.pid)}`;
    await fs.copyFile(extractedBinary, tmpTarget);
    if (platform !== "win32") {
      await fs.chmod(tmpTarget, 0o755);
    }
    await fs.rename(tmpTarget, finalPath);
    return finalPath;
  } finally {
    await fs.rm(tmpStage, { recursive: true, force: true });
  }
}

export async function ensureSecurityScanners(
  globalPaths: AmoraGlobalPaths,
  repoRoot: string,
  options: SecurityEnsureOptions = {},
): Promise<SecurityEnsureResult> {
  const report = await detectApplicableScanners(globalPaths, repoRoot, options);
  const targets = options.scanners
    ? [...new Set(options.scanners)]
    : [...report.applicable_scanners];

  const alreadyAvailable: ScannerId[] = [];
  const installed: ScannerId[] = [];
  const failed: { readonly id: ScannerId; readonly error: string }[] = [];

  for (const id of targets) {
    const info = report.scanners.find((s) => s.id === id);
    if (info?.available) {
      alreadyAvailable.push(id);
      continue;
    }
    try {
      await installSingleScannerToAmoraTools(globalPaths, id, options);
      installed.push(id);
    } catch (err) {
      failed.push({
        id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return {
    ensured: [...alreadyAvailable, ...installed],
    already_available: alreadyAvailable,
    installed,
    failed,
  };
}

export function parseGitleaksJson(rawJson: string): SecurityFinding[] {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return [];
  }
  const parsed = JSON.parse(trimmed) as unknown;
  if (!Array.isArray(parsed)) {
    return [];
  }
  const findings: SecurityFinding[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const rec = item as Record<string, unknown>;
    const ruleId = typeof rec["RuleID"] === "string" ? rec["RuleID"] : "secret-detected";
    const file = typeof rec["File"] === "string" ? rec["File"] : undefined;
    const line = typeof rec["StartLine"] === "number" ? rec["StartLine"] : undefined;
    const desc =
      typeof rec["Description"] === "string"
        ? rec["Description"]
        : "Potential exposed credential or secret detected.";
    findings.push({
      scanner: "gitleaks",
      category: "secrets",
      kind: "fix",
      severity: "high",
      rule_id: ruleId,
      ...(file !== undefined ? { file } : {}),
      ...(line !== undefined ? { line } : {}),
      message: sanitizeText(desc).text,
    });
  }
  return findings;
}

export function parseOsvScannerJson(rawJson: string): SecurityFinding[] {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return [];
  }
  const parsed = JSON.parse(trimmed) as {
    results?: {
      source?: { path?: string };
      packages?: {
        package?: { name?: string; version?: string };
        vulnerabilities?: {
          id?: string;
          summary?: string;
          database_specific?: { severity?: string };
        }[];
        groups?: { ids?: string[]; max_severity?: string }[];
      }[];
    }[];
  };
  const findings: SecurityFinding[] = [];
  for (const res of parsed.results ?? []) {
    const sourcePath = res.source?.path;
    for (const pkg of res.packages ?? []) {
      const pkgName = pkg.package?.name ?? "dependency";
      const pkgVer = pkg.package?.version ?? "";
      const sevById = new Map<string, BacklogFixSeverity>();
      for (const group of pkg.groups ?? []) {
        const numeric = Number.parseFloat(group.max_severity ?? "");
        const groupSev: BacklogFixSeverity = Number.isFinite(numeric)
          ? numeric >= 7.0
            ? "high"
            : numeric >= 4.0
              ? "medium"
              : "low"
          : normalizeSeverity(group.max_severity);
        for (const vid of group.ids ?? []) {
          sevById.set(vid, groupSev);
        }
      }
      for (const vuln of pkg.vulnerabilities ?? []) {
        const vid = vuln.id ?? "OSV-UNKNOWN";
        const sev =
          sevById.get(vid) ?? normalizeSeverity(vuln.database_specific?.severity ?? "medium");
        const summary = vuln.summary ?? `Known vulnerability in ${pkgName}`;
        findings.push({
          scanner: "osv-scanner",
          category: "sca",
          kind: "fix",
          severity: sev,
          rule_id: vid,
          ...(sourcePath !== undefined ? { file: sourcePath } : {}),
          message: sanitizeText(`${pkgName}${pkgVer ? `@${pkgVer}` : ""}: ${summary}`).text,
        });
      }
    }
  }
  return findings;
}

export function parseOpengrepJson(rawJson: string): SecurityFinding[] {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return [];
  }
  const parsed = JSON.parse(trimmed) as {
    results?: {
      check_id?: string;
      path?: string;
      start?: { line?: number };
      extra?: { severity?: string; message?: string };
    }[];
  };
  const findings: SecurityFinding[] = [];
  for (const res of parsed.results ?? []) {
    const ruleId = res.check_id ?? "opengrep-rule";
    const file = res.path;
    const line = res.start?.line;
    const severity = normalizeSeverity(res.extra?.severity);
    const msg = res.extra?.message ?? `Security finding flagged by ${ruleId}.`;
    findings.push({
      scanner: "opengrep",
      category: "sast",
      kind: "fix",
      severity,
      rule_id: ruleId,
      ...(file !== undefined ? { file } : {}),
      ...(line !== undefined ? { line } : {}),
      message: sanitizeText(msg).text,
    });
  }
  return findings;
}

export function parseTrivyJson(rawJson: string): SecurityFinding[] {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return [];
  }
  const parsed = JSON.parse(trimmed) as {
    Results?: {
      Target?: string;
      Vulnerabilities?: {
        VulnerabilityID?: string;
        PkgName?: string;
        InstalledVersion?: string;
        Severity?: string;
        Title?: string;
      }[];
      Misconfigurations?: {
        ID?: string;
        Title?: string;
        Severity?: string;
        CauseMetadata?: { StartLine?: number };
      }[];
    }[];
  };
  const findings: SecurityFinding[] = [];
  for (const res of parsed.Results ?? []) {
    const target = res.Target;
    for (const vuln of res.Vulnerabilities ?? []) {
      findings.push({
        scanner: "trivy",
        category: "container_iac",
        kind: "fix",
        severity: normalizeSeverity(vuln.Severity),
        rule_id: vuln.VulnerabilityID ?? "TRIVY-VULN",
        ...(target !== undefined ? { file: target } : {}),
        message: sanitizeText(
          `${vuln.PkgName ?? "package"}${vuln.InstalledVersion ? `@${vuln.InstalledVersion}` : ""}: ${vuln.Title ?? "Vulnerability detected"}`,
        ).text,
      });
    }
    for (const mis of res.Misconfigurations ?? []) {
      const line = mis.CauseMetadata?.StartLine;
      findings.push({
        scanner: "trivy",
        category: "container_iac",
        kind: "fix",
        severity: normalizeSeverity(mis.Severity),
        rule_id: mis.ID ?? "TRIVY-MISCONFIG",
        ...(target !== undefined ? { file: target } : {}),
        ...(line !== undefined ? { line } : {}),
        message: sanitizeText(mis.Title ?? "Container or IaC misconfiguration detected.").text,
      });
    }
  }
  return findings;
}

export function parseZizmorJson(rawJson: string): SecurityFinding[] {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return [];
  }
  const parsed = JSON.parse(trimmed) as unknown;
  if (!Array.isArray(parsed)) {
    return [];
  }
  const findings: SecurityFinding[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const rec = item as {
      ident?: string;
      desc?: string;
      determinations?: { severity?: string };
      locations?: {
        symbolic?: {
          key?: { Local?: { verbatim_path?: string } };
          annotation?: string;
        };
        concrete?: { location?: { start_point?: { row?: number } } };
      }[];
    };
    const firstLoc = rec.locations?.[0];
    const file = firstLoc?.symbolic?.key?.Local?.verbatim_path;
    const rawRow = firstLoc?.concrete?.location?.start_point?.row;
    const line = typeof rawRow === "number" ? rawRow + 1 : undefined;
    const annotation = firstLoc?.symbolic?.annotation;
    const desc = rec.desc ?? "CI workflow security issue detected.";
    findings.push({
      scanner: "zizmor",
      category: "ci_workflows",
      kind: "fix",
      severity: normalizeSeverity(rec.determinations?.severity),
      rule_id: rec.ident ?? "zizmor-finding",
      ...(file !== undefined ? { file } : {}),
      ...(line !== undefined ? { line } : {}),
      message: sanitizeText(annotation ? `${desc} (${annotation})` : desc).text,
    });
  }
  return findings;
}

const defaultCommandRunner: ScannerCommandRunner = async (command, args, cwd) => {
  try {
    const { stdout, stderr } = await execFileAsync(command, [...args], {
      cwd,
      maxBuffer: 25 * 1024 * 1024,
      timeout: 120_000,
    });
    return { stdout, stderr, exitCode: 0 };
  } catch (err) {
    const e = err as { stdout?: string; stderr?: string; code?: number | string };
    return {
      stdout: typeof e.stdout === "string" ? e.stdout : "",
      stderr: typeof e.stderr === "string" ? e.stderr : err instanceof Error ? err.message : "",
      exitCode: typeof e.code === "number" ? e.code : 1,
    };
  }
};

async function collectChangedFiles(
  repoRoot: string,
  baseRef: string | undefined,
  runner: ScannerCommandRunner,
): Promise<readonly string[]> {
  const files = new Set<string>();
  const baseArgs = baseRef
    ? ["diff", "--name-only", "--diff-filter=ACMRT", `${baseRef}...HEAD`]
    : ["diff", "--name-only", "--diff-filter=ACMRT", "HEAD"];

  const diffRes = await runner("git", baseArgs, repoRoot);
  if (diffRes.exitCode === 0) {
    for (const line of diffRes.stdout.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed) {
        files.add(trimmed);
      }
    }
  }

  const untrackedRes = await runner(
    "git",
    ["ls-files", "--others", "--exclude-standard"],
    repoRoot,
  );
  if (untrackedRes.exitCode === 0) {
    for (const line of untrackedRes.stdout.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed) {
        files.add(trimmed);
      }
    }
  }

  const existing: string[] = [];
  for (const rel of files) {
    const normalized = rel.split("\\").join("/");
    try {
      const st = await fs.stat(path.join(repoRoot, normalized));
      if (st.isFile()) {
        existing.push(normalized);
      }
    } catch {
      // Ignore deleted paths
    }
  }
  return existing.sort();
}

export async function runSecurityScanners(
  globalPaths: AmoraGlobalPaths,
  repoRoot: string,
  options: SecurityRunOptions = {},
): Promise<SecurityRunReport> {
  const resolvedRoot = path.resolve(repoRoot);
  const mode: SecurityScanMode = options.mode ?? "full";
  const runner = options.runner ?? defaultCommandRunner;

  if (options.ensure) {
    await ensureSecurityScanners(globalPaths, resolvedRoot, options);
  }

  const detectReport = await detectApplicableScanners(globalPaths, resolvedRoot, options);
  const requested = options.scanners
    ? new Set<ScannerId>(options.scanners)
    : new Set<ScannerId>(detectReport.applicable_scanners);

  const changedFiles =
    mode === "diff" ? await collectChangedFiles(resolvedRoot, options.base, runner) : null;

  const executed: ScannerId[] = [];
  const skipped: { readonly id: ScannerId; readonly reason: string }[] = [];
  const findings: SecurityFinding[] = [];

  for (const scanner of detectReport.scanners) {
    if (!requested.has(scanner.id)) {
      continue;
    }
    if (!scanner.available || !scanner.binary_path) {
      skipped.push({
        id: scanner.id,
        reason: "Not installed locally (run with --ensure to provision on demand).",
      });
      continue;
    }

    if (scanner.id === "gitleaks") {
      const reportFile = path.join(
        os.tmpdir(),
        `amora-gitleaks-${String(process.pid)}-${String(Date.now())}.json`,
      );
      try {
        if (mode === "diff" && changedFiles !== null) {
          if (changedFiles.length === 0) {
            skipped.push({ id: "gitleaks", reason: "No changed files in diff scope." });
            continue;
          }
          const stageDir = await fs.mkdtemp(path.join(os.tmpdir(), "amora-gl-diff-"));
          try {
            for (const rel of changedFiles) {
              const dst = path.join(stageDir, rel);
              await fs.mkdir(path.dirname(dst), { recursive: true });
              await fs.copyFile(path.join(resolvedRoot, rel), dst);
            }
            await runner(
              scanner.binary_path,
              [
                "dir",
                "--no-banner",
                "--redact",
                "--report-format",
                "json",
                "--report-path",
                reportFile,
                stageDir,
              ],
              resolvedRoot,
            );
            executed.push("gitleaks");
            const raw = await fs.readFile(reportFile, "utf8").catch(() => "");
            for (const f of parseGitleaksJson(raw)) {
              const normalizedFile = f.file
                ? path.relative(stageDir, f.file).split(path.sep).join("/")
                : undefined;
              findings.push({
                ...f,
                ...(normalizedFile !== undefined && !normalizedFile.startsWith("..")
                  ? { file: normalizedFile }
                  : {}),
              });
            }
          } finally {
            await fs.rm(stageDir, { recursive: true, force: true });
          }
        } else {
          await runner(
            scanner.binary_path,
            [
              "dir",
              "--no-banner",
              "--redact",
              "--report-format",
              "json",
              "--report-path",
              reportFile,
              ".",
            ],
            resolvedRoot,
          );
          executed.push("gitleaks");
          const raw = await fs.readFile(reportFile, "utf8").catch(() => "");
          findings.push(...parseGitleaksJson(raw));
        }
      } finally {
        await fs.rm(reportFile, { force: true });
      }
      continue;
    }

    if (scanner.id === "osv-scanner") {
      if (mode === "diff" && changedFiles !== null) {
        const changedLocks = changedFiles.filter(isLockfilePath);
        if (changedLocks.length === 0) {
          skipped.push({ id: "osv-scanner", reason: "No dependency lockfiles changed in diff." });
          continue;
        }
        const args = ["scan", "source", "--format", "json"];
        for (const lock of changedLocks) {
          args.push("--lockfile", lock);
        }
        const res = await runner(scanner.binary_path, args, resolvedRoot);
        executed.push("osv-scanner");
        if (res.stdout.trim()) {
          findings.push(...parseOsvScannerJson(res.stdout));
        }
      } else {
        const res = await runner(
          scanner.binary_path,
          ["scan", "source", "--format", "json", "."],
          resolvedRoot,
        );
        executed.push("osv-scanner");
        if (res.stdout.trim()) {
          findings.push(...parseOsvScannerJson(res.stdout));
        }
      }
      continue;
    }

    if (scanner.id === "opengrep") {
      const configArg = options.opengrepConfig ?? "auto";
      if (mode === "diff" && changedFiles !== null) {
        const changedSrc = changedFiles.filter(isSourceCodePath);
        if (changedSrc.length === 0) {
          skipped.push({ id: "opengrep", reason: "No source files changed in diff." });
          continue;
        }
        const res = await runner(
          scanner.binary_path,
          ["scan", "--config", configArg, "--json", "--quiet", ...changedSrc],
          resolvedRoot,
        );
        executed.push("opengrep");
        if (res.stdout.trim()) {
          findings.push(...parseOpengrepJson(res.stdout));
        }
      } else {
        const res = await runner(
          scanner.binary_path,
          ["scan", "--config", configArg, "--json", "--quiet", "."],
          resolvedRoot,
        );
        executed.push("opengrep");
        if (res.stdout.trim()) {
          findings.push(...parseOpengrepJson(res.stdout));
        }
      }
      continue;
    }

    if (scanner.id === "trivy") {
      if (mode === "diff" && changedFiles !== null) {
        const changedIac = changedFiles.filter(isContainerOrIacPath);
        if (changedIac.length === 0) {
          skipped.push({ id: "trivy", reason: "No container or IaC files changed in diff." });
          continue;
        }
      }
      const res = await runner(
        scanner.binary_path,
        ["fs", "--scanners", "vuln,misconfig", "--format", "json", "--quiet", "."],
        resolvedRoot,
      );
      executed.push("trivy");
      if (res.stdout.trim()) {
        findings.push(...parseTrivyJson(res.stdout));
      }
      continue;
    }

    const workflowsDir = path.join(resolvedRoot, ".github", "workflows");
    if (mode === "diff" && changedFiles !== null) {
      const changedWf = changedFiles.filter(isGithubWorkflowPath);
      if (changedWf.length === 0) {
        skipped.push({ id: "zizmor", reason: "No CI workflow files changed in diff." });
        continue;
      }
      const res = await runner(
        scanner.binary_path,
        ["--format", "json", ...changedWf],
        resolvedRoot,
      );
      executed.push("zizmor");
      if (res.stdout.trim()) {
        findings.push(...parseZizmorJson(res.stdout));
      }
    } else {
      const res = await runner(
        scanner.binary_path,
        ["--format", "json", workflowsDir],
        resolvedRoot,
      );
      executed.push("zizmor");
      if (res.stdout.trim()) {
        findings.push(...parseZizmorJson(res.stdout));
      }
    }
  }

  findings.sort((a, b) => {
    const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (sevDiff !== 0) {
      return sevDiff;
    }
    return a.scanner.localeCompare(b.scanner) || a.rule_id.localeCompare(b.rule_id);
  });

  const high = findings.filter((f) => f.severity === "high").length;
  const medium = findings.filter((f) => f.severity === "medium").length;
  const low = findings.filter((f) => f.severity === "low").length;

  return {
    repo_root: resolvedRoot,
    mode,
    executed,
    skipped,
    findings,
    counts: {
      high,
      medium,
      low,
      total: findings.length,
    },
  };
}
