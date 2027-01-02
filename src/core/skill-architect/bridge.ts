import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { promisify } from "node:util";
import { putCatalogSkill, type CatalogSkillEntry } from "../catalog/store.js";
import { checkEnvironment } from "../env-check.js";
import type { AmoraGlobalPaths } from "../paths.js";

const execFileAsync = promisify(execFile);

export interface SkillArchitectBridgeOptions {
  readonly engineDirOverride?: string;
  readonly pythonCommand?: string;
  readonly pythonArgsPrefix?: readonly string[];
  readonly timeoutMs?: number;
}

export interface PythonScriptExecution {
  readonly ok: boolean;
  readonly exitCode: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly parsedJson: unknown;
}

export interface SecurityScanReport {
  readonly ok: boolean;
  readonly passed: boolean;
  readonly exit_code: number | null;
  readonly raw: unknown;
  readonly stderr: string;
}

export interface SkillValidationResult {
  readonly ok: boolean;
  readonly skill_dir: string;
  readonly unittest: {
    readonly ok: boolean;
    readonly stdout: string;
    readonly stderr: string;
  };
  readonly validator: {
    readonly valid: boolean;
    readonly error_count: number;
    readonly warning_count: number;
    readonly errors: readonly string[];
    readonly warnings: readonly string[];
    readonly raw: unknown;
  };
}

function buildAugmentedEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PYTHONDONTWRITEBYTECODE: "1",
    PYTHONUTF8: "1",
    PYTHONIOENCODING: "utf-8",
    GIT_TERMINAL_PROMPT: "0",
  };
  const home = env["HOME"] ?? env["USERPROFILE"] ?? os.homedir();
  const localBin = path.join(home, ".local", "bin");
  const pathKey = Object.keys(env).find((key) => key.toLowerCase() === "path") ?? "PATH";
  const currentPath = env[pathKey] ?? "";
  const sep = process.platform === "win32" ? ";" : ":";
  const parts = currentPath.split(sep).filter(Boolean);
  const alreadyPresent = parts.some((part) =>
    process.platform === "win32"
      ? part.toLowerCase() === localBin.toLowerCase()
      : part === localBin,
  );
  if (!alreadyPresent) {
    env[pathKey] = [localBin, ...parts].join(sep);
  }
  return env;
}

export async function resolveSkillArchitectDir(
  globalPaths: AmoraGlobalPaths,
  overrideDir?: string,
): Promise<string> {
  if (overrideDir) {
    const resolved = path.resolve(overrideDir);
    await fs.access(path.join(resolved, "scripts", "validate_skill.py"));
    return resolved;
  }

  const installedCandidate = globalPaths.skillArchitectDir;
  try {
    await fs.access(path.join(installedCandidate, "scripts", "validate_skill.py"));
    return installedCandidate;
  } catch {
    const devCandidate = path.resolve(import.meta.dirname, "../../../../content/engine/skill-architect");
    await fs.access(path.join(devCandidate, "scripts", "validate_skill.py"));
    return devCandidate;
  }
}

async function resolvePython(options: SkillArchitectBridgeOptions): Promise<{
  readonly command: string;
  readonly prefix: readonly string[];
}> {
  if (options.pythonCommand) {
    return {
      command: options.pythonCommand,
      prefix: options.pythonArgsPrefix ?? [],
    };
  }
  const report = await checkEnvironment();
  if (!report.tools.python.ok || !report.tools.python.command) {
    throw new Error(`Python 3 (>= 3.9 with sqlite3 FTS5) is required: ${report.tools.python.message}`);
  }
  return {
    command: report.tools.python.command,
    prefix: report.tools.python.argsPrefix,
  };
}

function tryParseJson(stdout: string): unknown {
  const trimmed = stdout.trim();
  if (!trimmed) {
    return null;
  }
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return null;
  }
}

async function runPythonCommand(
  args: readonly string[],
  options: SkillArchitectBridgeOptions = {},
): Promise<PythonScriptExecution> {
  const py = await resolvePython(options);
  const timeoutMs = options.timeoutMs ?? 120_000;
  try {
    const { stdout, stderr } = await execFileAsync(py.command, [...py.prefix, ...args], {
      shell: false,
      timeout: timeoutMs,
      windowsHide: true,
      maxBuffer: 16 * 1024 * 1024,
      env: buildAugmentedEnv(),
    });
    return {
      ok: true,
      exitCode: 0,
      stdout: stdout.trim(),
      stderr: stderr.trim(),
      parsedJson: tryParseJson(stdout),
    };
  } catch (err) {
    const e = err as { stdout?: string; stderr?: string; code?: number | string };
    const stdout = typeof e.stdout === "string" ? e.stdout.trim() : "";
    const stderr = typeof e.stderr === "string" ? e.stderr.trim() : "";
    return {
      ok: false,
      exitCode: typeof e.code === "number" ? e.code : null,
      stdout,
      stderr,
      parsedJson: tryParseJson(stdout),
    };
  }
}

async function runEngineScript(
  globalPaths: AmoraGlobalPaths,
  scriptName: string,
  scriptArgs: readonly string[],
  options: SkillArchitectBridgeOptions = {},
): Promise<PythonScriptExecution> {
  const engineDir = await resolveSkillArchitectDir(globalPaths, options.engineDirOverride);
  const scriptPath = path.join(engineDir, "scripts", scriptName);
  return runPythonCommand([scriptPath, ...scriptArgs], options);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function verifySkillArchitectSelf(
  globalPaths: AmoraGlobalPaths,
  options: SkillArchitectBridgeOptions = {},
): Promise<{ readonly ok: boolean; readonly engine_dir: string; readonly report: unknown }> {
  const engineDir = await resolveSkillArchitectDir(globalPaths, options.engineDirOverride);
  const execRes = await runEngineScript(
    globalPaths,
    "validate_skill.py",
    ["--self", engineDir, "--no-install"],
    options,
  );
  const parsed = execRes.parsedJson;
  const valid =
    execRes.ok &&
    isRecord(parsed) &&
    parsed["valid"] === true &&
    parsed["error_count"] === 0;
  return {
    ok: valid,
    engine_dir: engineDir,
    report: parsed ?? execRes.stdout,
  };
}

export async function ensureSkillspectorDeps(
  globalPaths: AmoraGlobalPaths,
  noInstall = true,
  options: SkillArchitectBridgeOptions = {},
): Promise<PythonScriptExecution> {
  const args = ["--ensure-deps", "--require-skillspector"];
  if (noInstall) {
    args.push("--no-install");
  }
  return runEngineScript(globalPaths, "security_scan.py", args, options);
}

/**
 * Always enforces `--require-skillspector` (zero silent fallback when SkillSpector is unavailable).
 */
export async function scanPathStatically(
  globalPaths: AmoraGlobalPaths,
  targetPath: string,
  params: { readonly baselinePath?: string; readonly noInstall?: boolean } = {},
  options: SkillArchitectBridgeOptions = {},
): Promise<SecurityScanReport> {
  const args: string[] = ["--require-skillspector"];
  if (params.noInstall !== false) {
    args.push("--no-install");
  }
  if (params.baselinePath) {
    args.push("--baseline", path.resolve(params.baselinePath));
  }
  args.push(path.resolve(targetPath));

  const execRes = await runEngineScript(globalPaths, "security_scan.py", args, options);
  const parsed = execRes.parsedJson;
  const passed =
    execRes.ok &&
    isRecord(parsed) &&
    parsed["passed"] === true &&
    parsed["blocking_count"] === 0 &&
    parsed["engine"] === "nvidia-skillspector+policy";

  return {
    ok: execRes.ok,
    passed,
    exit_code: execRes.exitCode,
    raw: parsed ?? execRes.stdout,
    stderr: execRes.stderr,
  };
}

export interface FetchSourceInput {
  readonly kind: "skill" | "official_documentation";
  readonly outDir: string;
  readonly url?: string;
  readonly localHtml?: string;
  readonly timeoutSeconds?: number;
}

export async function fetchSource(
  globalPaths: AmoraGlobalPaths,
  input: FetchSourceInput,
  options: SkillArchitectBridgeOptions = {},
): Promise<PythonScriptExecution> {
  const args: string[] = ["--kind", input.kind, "--out-dir", path.resolve(input.outDir)];
  if (input.url) {
    args.push("--url", input.url);
  }
  if (input.localHtml) {
    args.push("--local-html", path.resolve(input.localHtml));
  }
  if (input.timeoutSeconds !== undefined) {
    args.push("--timeout", String(input.timeoutSeconds));
  }
  return runEngineScript(globalPaths, "fetch_source.py", args, options);
}

export interface ScaffoldSkillInput {
  readonly destinationParent: string;
  readonly skillName: string;
  readonly description: string;
  readonly areasJsonPath?: string;
}

export async function scaffoldSkill(
  globalPaths: AmoraGlobalPaths,
  input: ScaffoldSkillInput,
  options: SkillArchitectBridgeOptions = {},
): Promise<PythonScriptExecution> {
  const args: string[] = ["--description", input.description];
  if (input.areasJsonPath) {
    args.push("--areas-json", path.resolve(input.areasJsonPath));
  }
  args.push(path.resolve(input.destinationParent), input.skillName);
  return runEngineScript(globalPaths, "scaffold_skill.py", args, options);
}

export interface SnapshotSourceInput {
  readonly skillDir: string;
  readonly sourceDir: string;
  readonly metadataPath: string;
  readonly baselinePath?: string;
}

export async function snapshotSource(
  globalPaths: AmoraGlobalPaths,
  input: SnapshotSourceInput,
  options: SkillArchitectBridgeOptions = {},
): Promise<PythonScriptExecution> {
  const args: string[] = [
    "--source-dir",
    path.resolve(input.sourceDir),
    "--metadata",
    path.resolve(input.metadataPath),
  ];
  if (input.baselinePath) {
    args.push("--baseline", path.resolve(input.baselinePath));
  }
  args.push(path.resolve(input.skillDir));
  return runEngineScript(globalPaths, "snapshot_source.py", args, options);
}

export interface BundleSkillInput {
  readonly skillDir: string;
  readonly sourceId: string;
  readonly mode?: "full_as_is" | "partial_as_is";
  readonly include?: readonly string[];
}

export async function bundleSkill(
  globalPaths: AmoraGlobalPaths,
  input: BundleSkillInput,
  options: SkillArchitectBridgeOptions = {},
): Promise<PythonScriptExecution> {
  const args: string[] = [path.resolve(input.skillDir), input.sourceId];
  if (input.mode) {
    args.push("--mode", input.mode);
  }
  if (input.include && input.include.length > 0) {
    args.push("--include", ...input.include);
  }
  return runEngineScript(globalPaths, "bundle_skill.py", args, options);
}

export interface DiffSourcesInput {
  readonly skillDir: string;
  readonly captureBeforePath?: string;
  readonly stagingRoot?: string;
  readonly removedSources?: readonly string[];
  readonly unreachableSources?: readonly string[];
  readonly droppedAreaSources?: readonly string[];
  readonly outputPath?: string;
}

export async function diffSources(
  globalPaths: AmoraGlobalPaths,
  input: DiffSourcesInput,
  options: SkillArchitectBridgeOptions = {},
): Promise<PythonScriptExecution> {
  const args: string[] = [];
  if (input.captureBeforePath) {
    args.push("--capture-before", path.resolve(input.captureBeforePath));
  }
  if (input.stagingRoot) {
    args.push("--staging-root", path.resolve(input.stagingRoot));
  }
  if (input.removedSources && input.removedSources.length > 0) {
    args.push("--removed-sources", input.removedSources.join(","));
  }
  if (input.unreachableSources && input.unreachableSources.length > 0) {
    args.push("--unreachable-sources", input.unreachableSources.join(","));
  }
  if (input.droppedAreaSources && input.droppedAreaSources.length > 0) {
    args.push("--dropped-area-sources", input.droppedAreaSources.join(","));
  }
  if (input.outputPath) {
    args.push("--output", path.resolve(input.outputPath));
  }
  args.push(path.resolve(input.skillDir));
  return runEngineScript(globalPaths, "diff_sources.py", args, options);
}

export async function removeSource(
  globalPaths: AmoraGlobalPaths,
  skillDir: string,
  sourceId: string,
  options: SkillArchitectBridgeOptions = {},
): Promise<PythonScriptExecution> {
  return runEngineScript(
    globalPaths,
    "remove_source.py",
    [path.resolve(skillDir), sourceId],
    options,
  );
}

/**
 * Mandatory two-stage skill validation gate:
 * 1. Runs the skill's own Python unittest suite under `<skillDir>/tests/`.
 * 2. Runs `validate_skill.py` (including NVIDIA SkillSpector + baseline SHA-256 verification).
 */
export async function validateGeneratedSkill(
  globalPaths: AmoraGlobalPaths,
  skillDir: string,
  params: { readonly noInstall?: boolean } = {},
  options: SkillArchitectBridgeOptions = {},
): Promise<SkillValidationResult> {
  const resolvedSkillDir = path.resolve(skillDir);
  const testsDir = path.join(resolvedSkillDir, "tests");

  const unittestExec = await runPythonCommand(
    ["-m", "unittest", "discover", "-s", testsDir, "-v"],
    options,
  );

  const valArgs: string[] = ["--require-skillspector"];
  if (params.noInstall !== false) {
    valArgs.push("--no-install");
  }
  valArgs.push(resolvedSkillDir);

  const validatorExec = await runEngineScript(
    globalPaths,
    "validate_skill.py",
    valArgs,
    options,
  );

  const parsed = validatorExec.parsedJson;
  let valid = false;
  let errorCount = 1;
  let warningCount = 0;
  let errors: readonly string[] = [];
  let warnings: readonly string[] = [];

  if (isRecord(parsed)) {
    valid = parsed["valid"] === true;
    errorCount = typeof parsed["error_count"] === "number" ? parsed["error_count"] : valid ? 0 : 1;
    warningCount = typeof parsed["warning_count"] === "number" ? parsed["warning_count"] : 0;
    if (Array.isArray(parsed["errors"])) {
      errors = parsed["errors"].map((item) => String(item));
    }
    if (Array.isArray(parsed["warnings"])) {
      warnings = parsed["warnings"].map((item) => String(item));
    }
  } else if (!validatorExec.ok) {
    errors = [validatorExec.stderr || validatorExec.stdout || "validate_skill.py exited non-zero"];
  }

  const validatorOk = validatorExec.ok && valid && errorCount === 0;
  return {
    ok: unittestExec.ok && validatorOk,
    skill_dir: resolvedSkillDir,
    unittest: {
      ok: unittestExec.ok,
      stdout: unittestExec.stdout,
      stderr: unittestExec.stderr,
    },
    validator: {
      valid: validatorOk,
      error_count: errorCount,
      warning_count: warningCount,
      errors,
      warnings,
      raw: parsed ?? validatorExec.stdout,
    },
  };
}

/**
 * Validates a curated Level 2 skill (mandatory unittest + validate_skill.py) and,
 * only if 100% valid, mirrors the verbatim skill-architect layout into the global
 * 30-day Level 2 reuse catalog (Option A: Full Mirror).
 */
export async function finalizeAndMirrorLevel2Skill(
  globalPaths: AmoraGlobalPaths,
  skillName: string,
  skillDir: string,
  metadata: {
    readonly stack_tags?: readonly string[];
    readonly source_version?: string;
    readonly now?: Date;
  } = {},
  options: SkillArchitectBridgeOptions = {},
): Promise<{
  readonly validation: SkillValidationResult;
  readonly catalog_entry: CatalogSkillEntry;
}> {
  const validation = await validateGeneratedSkill(globalPaths, skillDir, { noInstall: true }, options);
  if (!validation.ok) {
    const reasons = [
      ...(!validation.unittest.ok ? ["Skill unittest suite failed"] : []),
      ...validation.validator.errors,
    ];
    throw new Error(
      `Refusing to mirror unvalidated Level 2 skill '${skillName}': ${reasons.join("; ") || "validation failed"}`,
    );
  }
  const catalogEntry = await putCatalogSkill(globalPaths, skillName, skillDir, metadata);
  return {
    validation,
    catalog_entry: catalogEntry,
  };
}
