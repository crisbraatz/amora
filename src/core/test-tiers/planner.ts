import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { readJsonIfExists } from "../fs-atomic.js";
import { getProjectPaths } from "../paths.js";

export type TestTierMode = "auto" | "fast" | "affected" | "full";
export type ResolvedTestTier = "fast" | "affected" | "full";

export interface TestTierTimeoutsConfig {
  readonly safety_multiplier: number;
  readonly minimum_run_minutes: number;
  readonly ci_overhead_minutes: number;
}

export interface TestTierSuiteSpec {
  readonly commands: readonly string[];
  readonly measured_minutes: number;
}

export interface TestTierAreaSpec {
  readonly patterns: readonly string[];
  readonly commands: readonly string[];
  readonly measured_minutes: number;
}

export interface TestTierPlatformsConfig {
  readonly default_platform: string;
  readonly all_platforms: readonly string[];
  readonly cross_os_triggers: readonly string[];
}

export interface TestTiersConfig {
  readonly schema_version: "1.0";
  readonly timeouts: TestTierTimeoutsConfig;
  readonly docs_only_patterns: readonly string[];
  readonly shared_triggers: readonly string[];
  readonly tiers: {
    readonly fast: TestTierSuiteSpec;
    readonly smoke?: TestTierSuiteSpec;
    readonly full: TestTierSuiteSpec;
  };
  readonly areas: Readonly<Record<string, TestTierAreaSpec>>;
  readonly platforms?: TestTierPlatformsConfig;
}

export interface PlannedTestStep {
  readonly id: string;
  readonly kind: "fast" | "area" | "smoke" | "full";
  readonly commands: readonly string[];
  readonly measured_minutes: number;
  readonly timeout_minutes: number;
  readonly ci_timeout_minutes: number;
}

export interface TestTiersPlan {
  readonly config_path: string;
  readonly tier: ResolvedTestTier;
  readonly is_docs_only: boolean;
  readonly forced_full_reason: string | null;
  readonly changed_files: readonly string[];
  readonly selected_areas: readonly string[];
  readonly platforms: readonly string[];
  readonly cross_os_triggered: boolean;
  readonly steps: readonly PlannedTestStep[];
  readonly total_timeout_minutes: number;
}

export interface PlanTestTiersOptions {
  readonly tier?: TestTierMode;
  readonly base?: string;
  readonly head?: string;
  readonly files?: readonly string[];
  readonly configPath?: string;
  readonly isCi?: boolean;
}

export function normalizeRepoPath(filePath: string): string {
  return filePath.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
}

export function globToRegExp(pattern: string): RegExp {
  const normalized = normalizeRepoPath(pattern);
  let regex = "^";
  let i = 0;

  while (i < normalized.length) {
    if (normalized.startsWith("**/", i)) {
      regex += "(?:.+/)?";
      i += 3;
    } else if (normalized.startsWith("/**", i) && i + 3 === normalized.length) {
      regex += "/.+";
      i += 3;
    } else if (normalized.startsWith("**", i)) {
      regex += ".*";
      i += 2;
    } else if (normalized[i] === "*") {
      regex += "[^/]*";
      i += 1;
    } else if (normalized[i] === "?") {
      regex += "[^/]";
      i += 1;
    } else {
      const ch = normalized[i] ?? "";
      regex += ch.replace(/[.+^${}()|[\]\\]/g, "\\$&");
      i += 1;
    }
  }

  regex += "$";
  return new RegExp(regex);
}

export function matchesAnyGlob(filePath: string, patterns: readonly string[]): boolean {
  const normalized = normalizeRepoPath(filePath);
  return patterns.some((pattern) => globToRegExp(pattern).test(normalized));
}

export function computeRunTimeoutMinutes(
  measuredMinutes: number,
  timeouts: TestTierTimeoutsConfig,
): number {
  return Math.max(
    timeouts.minimum_run_minutes,
    Math.ceil(measuredMinutes * timeouts.safety_multiplier),
  );
}

export function computeCiTimeoutMinutes(
  runTimeoutMinutes: number,
  timeouts: TestTierTimeoutsConfig,
): number {
  return runTimeoutMinutes + timeouts.ci_overhead_minutes;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertStringArray(value: unknown, field: string, allowEmpty = true): readonly string[] {
  if (!Array.isArray(value)) {
    throw new Error(`Invalid test-tiers config: '${field}' must be an array of strings.`);
  }
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || !item.trim()) {
      throw new Error(`Invalid test-tiers config: '${field}' must contain only non-empty strings.`);
    }
    out.push(item.trim());
  }
  if (!allowEmpty && out.length === 0) {
    throw new Error(`Invalid test-tiers config: '${field}' must contain at least one entry.`);
  }
  return out;
}

function assertPositiveNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new Error(`Invalid test-tiers config: '${field}' must be a positive number.`);
  }
  return value;
}

function assertNonNegativeNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error(`Invalid test-tiers config: '${field}' must be a non-negative number.`);
  }
  return value;
}

function validateSuiteSpec(raw: unknown, field: string): TestTierSuiteSpec {
  if (!isRecord(raw)) {
    throw new Error(`Invalid test-tiers config: '${field}' must be an object.`);
  }
  return {
    commands: assertStringArray(raw["commands"], `${field}.commands`, false),
    measured_minutes: assertPositiveNumber(raw["measured_minutes"], `${field}.measured_minutes`),
  };
}

export function validateTestTiersConfig(raw: unknown): TestTiersConfig {
  if (!isRecord(raw)) {
    throw new Error("Invalid test-tiers config: root must be a JSON object.");
  }
  if (raw["schema_version"] !== "1.0") {
    throw new Error("Invalid test-tiers config: 'schema_version' must be '1.0'.");
  }
  if (!isRecord(raw["timeouts"])) {
    throw new Error("Invalid test-tiers config: 'timeouts' must be an object.");
  }
  const timeouts: TestTierTimeoutsConfig = {
    safety_multiplier: assertPositiveNumber(
      raw["timeouts"]["safety_multiplier"],
      "timeouts.safety_multiplier",
    ),
    minimum_run_minutes: assertPositiveNumber(
      raw["timeouts"]["minimum_run_minutes"],
      "timeouts.minimum_run_minutes",
    ),
    ci_overhead_minutes: assertNonNegativeNumber(
      raw["timeouts"]["ci_overhead_minutes"],
      "timeouts.ci_overhead_minutes",
    ),
  };

  if (!isRecord(raw["tiers"])) {
    throw new Error("Invalid test-tiers config: 'tiers' must be an object.");
  }
  const fast = validateSuiteSpec(raw["tiers"]["fast"], "tiers.fast");
  const full = validateSuiteSpec(raw["tiers"]["full"], "tiers.full");
  const smoke =
    raw["tiers"]["smoke"] !== undefined
      ? validateSuiteSpec(raw["tiers"]["smoke"], "tiers.smoke")
      : undefined;

  const docsOnlyPatterns = assertStringArray(raw["docs_only_patterns"] ?? [], "docs_only_patterns");
  const sharedTriggers = assertStringArray(raw["shared_triggers"] ?? [], "shared_triggers");

  const rawAreas = raw["areas"] ?? {};
  if (!isRecord(rawAreas)) {
    throw new Error("Invalid test-tiers config: 'areas' must be an object.");
  }
  const areas: Record<string, TestTierAreaSpec> = {};
  for (const [areaId, rawArea] of Object.entries(rawAreas)) {
    if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(areaId)) {
      throw new Error(`Invalid test-tiers config: area ID '${areaId}' must be kebab/snake lowercase.`);
    }
    if (!isRecord(rawArea)) {
      throw new Error(`Invalid test-tiers config: area '${areaId}' must be an object.`);
    }
    areas[areaId] = {
      patterns: assertStringArray(rawArea["patterns"], `areas.${areaId}.patterns`, false),
      commands: assertStringArray(rawArea["commands"], `areas.${areaId}.commands`, false),
      measured_minutes: assertPositiveNumber(
        rawArea["measured_minutes"],
        `areas.${areaId}.measured_minutes`,
      ),
    };
  }

  let platforms: TestTierPlatformsConfig | undefined;
  if (raw["platforms"] !== undefined) {
    if (!isRecord(raw["platforms"])) {
      throw new Error("Invalid test-tiers config: 'platforms' must be an object.");
    }
    const defaultPlatform = raw["platforms"]["default_platform"];
    if (typeof defaultPlatform !== "string" || !defaultPlatform.trim()) {
      throw new Error("Invalid test-tiers config: 'platforms.default_platform' must be a non-empty string.");
    }
    const allPlatforms = assertStringArray(
      raw["platforms"]["all_platforms"],
      "platforms.all_platforms",
      false,
    );
    if (!allPlatforms.includes(defaultPlatform.trim())) {
      throw new Error(
        `Invalid test-tiers config: 'platforms.default_platform' ('${defaultPlatform.trim()}') must be listed in 'platforms.all_platforms'.`,
      );
    }
    platforms = {
      default_platform: defaultPlatform.trim(),
      all_platforms: allPlatforms,
      cross_os_triggers: assertStringArray(
        raw["platforms"]["cross_os_triggers"] ?? [],
        "platforms.cross_os_triggers",
      ),
    };
  }

  return {
    schema_version: "1.0",
    timeouts,
    docs_only_patterns: docsOnlyPatterns,
    shared_triggers: sharedTriggers,
    tiers: {
      fast,
      ...(smoke !== undefined ? { smoke } : {}),
      full,
    },
    areas,
    ...(platforms !== undefined ? { platforms } : {}),
  };
}

export async function loadTestTiersConfig(
  repoRoot: string,
  configPathOverride?: string,
): Promise<{ readonly path: string; readonly config: TestTiersConfig }> {
  const targetPath = configPathOverride
    ? path.resolve(configPathOverride)
    : getProjectPaths(repoRoot).testTiersFile;
  const raw = await readJsonIfExists<unknown>(targetPath);
  if (raw === null) {
    throw new Error(`Test tiers config not found at '${targetPath}'.`);
  }
  return {
    path: targetPath,
    config: validateTestTiersConfig(raw),
  };
}

function runGitSync(repoRoot: string, args: readonly string[]): { readonly ok: boolean; readonly stdout: string; readonly stderr: string } {
  try {
    const stdout = execFileSync("git", args, {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    });
    return { ok: true, stdout, stderr: "" };
  } catch (err) {
    let stderr: string;
    if (typeof err === "object" && err !== null && "stderr" in err) {
      const rawStderr = (err as { stderr?: unknown }).stderr;
      stderr =
        typeof rawStderr === "string"
          ? rawStderr
          : Buffer.isBuffer(rawStderr)
            ? rawStderr.toString("utf8")
            : "";
    } else {
      stderr = err instanceof Error ? err.message : String(err);
    }
    return { ok: false, stdout: "", stderr };
  }
}

function resolveGitCommit(repoRoot: string, ref: string): string | null {
  const res = runGitSync(repoRoot, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
  return res.ok ? res.stdout.trim() : null;
}

function diffGitRange(repoRoot: string, baseRef: string, headRef: string): readonly string[] {
  const mergeBase = runGitSync(repoRoot, ["merge-base", baseRef, headRef]);
  const diffBase = mergeBase.ok && mergeBase.stdout.trim() ? mergeBase.stdout.trim() : baseRef;
  const diff = runGitSync(repoRoot, ["diff", "--name-only", diffBase, headRef]);
  if (!diff.ok) {
    throw new Error(`Failed to diff git range ${diffBase}..${headRef}: ${diff.stderr.trim()}`);
  }
  return diff.stdout.split(/\r?\n/).map(normalizeRepoPath).filter(Boolean);
}

function listWorkingTreeChanges(repoRoot: string): readonly string[] {
  const collected: string[] = [];
  for (const args of [
    ["diff", "--name-only"],
    ["diff", "--cached", "--name-only"],
    ["ls-files", "--others", "--exclude-standard"],
  ] as const) {
    const res = runGitSync(repoRoot, args);
    if (res.ok) {
      collected.push(...res.stdout.split(/\r?\n/).map(normalizeRepoPath).filter(Boolean));
    }
  }
  return collected;
}

export function resolveChangedFilesForPlan(
  repoRoot: string,
  options: {
    readonly base?: string;
    readonly head?: string;
    readonly files?: readonly string[];
    readonly isCi?: boolean;
  } = {},
): { readonly changed_files: readonly string[]; readonly force_full_reason: string | null } {
  if (options.files && options.files.length > 0) {
    const normalized = [...new Set(options.files.map(normalizeRepoPath).filter(Boolean))].sort();
    return { changed_files: normalized, force_full_reason: null };
  }

  const trimmedHead = options.head?.trim();
  const headRef = trimmedHead && trimmedHead.length > 0 ? trimmedHead : "HEAD";
  const headCommit = resolveGitCommit(repoRoot, headRef);
  if (!headCommit) {
    if (options.isCi) {
      return { changed_files: [], force_full_reason: `Unresolvable Git head ref '${headRef}' (fail-closed)` };
    }
    throw new Error(`Head Git ref does not exist: '${headRef}'.`);
  }

  let committedFiles: readonly string[] = [];
  let forceFullReason: string | null = null;

  if (options.base) {
    if (!resolveGitCommit(repoRoot, options.base)) {
      if (options.isCi) {
        forceFullReason = `Base Git ref '${options.base}' does not exist in shallow/CI checkout (fail-closed)`;
      } else {
        throw new Error(`Base Git ref does not exist: '${options.base}'.`);
      }
    } else {
      committedFiles = diffGitRange(repoRoot, options.base, headRef);
    }
  } else {
    const defaultBase = ["origin/main", "main", "origin/master", "master"].find(
      (candidate) => resolveGitCommit(repoRoot, candidate) !== null,
    );
    if (defaultBase && resolveGitCommit(repoRoot, defaultBase) !== headCommit) {
      committedFiles = diffGitRange(repoRoot, defaultBase, headRef);
    } else if (resolveGitCommit(repoRoot, `${headRef}~1`) !== null) {
      committedFiles = diffGitRange(repoRoot, `${headRef}~1`, headRef);
    } else if (options.isCi) {
      forceFullReason = "Initial commit with no parent ref in CI (fail-closed)";
    }
  }

  const workingTreeFiles = !options.head && !options.isCi ? listWorkingTreeChanges(repoRoot) : [];
  const merged = [...new Set([...committedFiles, ...workingTreeFiles])].sort();
  return { changed_files: merged, force_full_reason: forceFullReason };
}

function buildStep(
  id: string,
  kind: PlannedTestStep["kind"],
  suite: TestTierSuiteSpec,
  timeouts: TestTierTimeoutsConfig,
): PlannedTestStep {
  const timeoutMinutes = computeRunTimeoutMinutes(suite.measured_minutes, timeouts);
  return {
    id,
    kind,
    commands: suite.commands,
    measured_minutes: suite.measured_minutes,
    timeout_minutes: timeoutMinutes,
    ci_timeout_minutes: computeCiTimeoutMinutes(timeoutMinutes, timeouts),
  };
}

export async function planTestTiers(
  repoRoot: string,
  options: PlanTestTiersOptions = {},
): Promise<TestTiersPlan> {
  const resolvedRoot = path.resolve(repoRoot);
  const { path: configPath, config } = await loadTestTiersConfig(resolvedRoot, options.configPath);
  const requestedTier: TestTierMode = options.tier ?? "auto";

  if (requestedTier === "fast") {
    const fastStep = buildStep("fast", "fast", config.tiers.fast, config.timeouts);
    const platforms = config.platforms ? [config.platforms.default_platform] : [];
    return {
      config_path: configPath,
      tier: "fast",
      is_docs_only: false,
      forced_full_reason: null,
      changed_files: [],
      selected_areas: [],
      platforms,
      cross_os_triggered: false,
      steps: [fastStep],
      total_timeout_minutes: fastStep.timeout_minutes,
    };
  }

  if (requestedTier === "full") {
    const fullStep = buildStep("full", "full", config.tiers.full, config.timeouts);
    const platforms = config.platforms ? [...config.platforms.all_platforms] : [];
    return {
      config_path: configPath,
      tier: "full",
      is_docs_only: false,
      forced_full_reason: "Explicit full tier requested",
      changed_files: [],
      selected_areas: Object.keys(config.areas).sort(),
      platforms,
      cross_os_triggered: config.platforms !== undefined,
      steps: [fullStep],
      total_timeout_minutes: fullStep.timeout_minutes,
    };
  }

  const diffOpts: {
    readonly base?: string;
    readonly head?: string;
    readonly files?: readonly string[];
    readonly isCi?: boolean;
  } = {
    ...(options.base !== undefined ? { base: options.base } : {}),
    ...(options.head !== undefined ? { head: options.head } : {}),
    ...(options.files !== undefined ? { files: options.files } : {}),
    ...(options.isCi !== undefined ? { isCi: options.isCi } : {}),
  };
  const { changed_files: changedFiles, force_full_reason: gitForceFullReason } =
    resolveChangedFilesForPlan(resolvedRoot, diffOpts);

  if (gitForceFullReason) {
    const fullStep = buildStep("full", "full", config.tiers.full, config.timeouts);
    const platforms = config.platforms ? [...config.platforms.all_platforms] : [];
    return {
      config_path: configPath,
      tier: "full",
      is_docs_only: false,
      forced_full_reason: gitForceFullReason,
      changed_files: changedFiles,
      selected_areas: Object.keys(config.areas).sort(),
      platforms,
      cross_os_triggered: config.platforms !== undefined,
      steps: [fullStep],
      total_timeout_minutes: fullStep.timeout_minutes,
    };
  }

  const nonDocsFiles = changedFiles.filter(
    (file) => !matchesAnyGlob(file, config.docs_only_patterns),
  );
  const isDocsOnly = changedFiles.length > 0 && nonDocsFiles.length === 0;

  // Check cross-OS trigger match
  const crossOsTriggered =
    config.platforms !== undefined &&
    !isDocsOnly &&
    nonDocsFiles.some(
      (file) =>
        matchesAnyGlob(file, config.platforms?.cross_os_triggers ?? []) ||
        matchesAnyGlob(file, config.shared_triggers),
    );

  const matchedSharedTrigger = nonDocsFiles.find((file) =>
    matchesAnyGlob(file, config.shared_triggers),
  );
  if (matchedSharedTrigger) {
    const fullStep = buildStep("full", "full", config.tiers.full, config.timeouts);
    const platforms = config.platforms ? [...config.platforms.all_platforms] : [];
    return {
      config_path: configPath,
      tier: "full",
      is_docs_only: false,
      forced_full_reason: `Shared/infrastructure file changed: '${matchedSharedTrigger}'`,
      changed_files: changedFiles,
      selected_areas: Object.keys(config.areas).sort(),
      platforms,
      cross_os_triggered: config.platforms !== undefined,
      steps: [fullStep],
      total_timeout_minutes: fullStep.timeout_minutes,
    };
  }

  const fastStep = buildStep("fast", "fast", config.tiers.fast, config.timeouts);
  const platforms = config.platforms
    ? crossOsTriggered
      ? [...config.platforms.all_platforms]
      : [config.platforms.default_platform]
    : [];

  if (isDocsOnly || nonDocsFiles.length === 0) {
    return {
      config_path: configPath,
      tier: "affected",
      is_docs_only: isDocsOnly,
      forced_full_reason: null,
      changed_files: changedFiles,
      selected_areas: [],
      platforms,
      cross_os_triggered: false,
      steps: [fastStep],
      total_timeout_minutes: fastStep.timeout_minutes,
    };
  }

  const selectedAreas: string[] = [];
  const areaSteps: PlannedTestStep[] = [];
  for (const areaId of Object.keys(config.areas).sort()) {
    const spec = config.areas[areaId];
    if (!spec) {
      continue;
    }
    if (nonDocsFiles.some((file) => matchesAnyGlob(file, spec.patterns))) {
      selectedAreas.push(areaId);
      areaSteps.push(buildStep(`area:${areaId}`, "area", spec, config.timeouts));
    }
  }

  // If a non-docs file did not match any known area AND areas exist, fail closed to full!
  const unmatchedNonDocs = nonDocsFiles.filter(
    (file) =>
      !Object.values(config.areas).some((spec) => matchesAnyGlob(file, spec.patterns)),
  );
  if (Object.keys(config.areas).length > 0 && unmatchedNonDocs.length > 0 && selectedAreas.length === 0) {
    const fullStep = buildStep("full", "full", config.tiers.full, config.timeouts);
    const fullPlatforms = config.platforms ? [...config.platforms.all_platforms] : [];
    return {
      config_path: configPath,
      tier: "full",
      is_docs_only: false,
      forced_full_reason: `Unmapped non-docs file changed: '${unmatchedNonDocs[0] ?? ""}' (fail-closed)`,
      changed_files: changedFiles,
      selected_areas: Object.keys(config.areas).sort(),
      platforms: fullPlatforms,
      cross_os_triggered: config.platforms !== undefined,
      steps: [fullStep],
      total_timeout_minutes: fullStep.timeout_minutes,
    };
  }

  const steps: PlannedTestStep[] = [fastStep, ...areaSteps];
  if (config.tiers.smoke) {
    steps.push(buildStep("smoke", "smoke", config.tiers.smoke, config.timeouts));
  }

  const totalTimeout = steps.reduce((sum, step) => sum + step.timeout_minutes, 0);
  return {
    config_path: configPath,
    tier: "affected",
    is_docs_only: false,
    forced_full_reason: null,
    changed_files: changedFiles,
    selected_areas: selectedAreas,
    platforms,
    cross_os_triggered: crossOsTriggered,
    steps,
    total_timeout_minutes: totalTimeout,
  };
}

export async function validateProjectTestTiersFile(
  repoRoot: string,
  configPathOverride?: string,
): Promise<{ readonly exists: boolean; readonly ok: boolean; readonly path: string; readonly error?: string }> {
  const targetPath = configPathOverride
    ? path.resolve(configPathOverride)
    : getProjectPaths(repoRoot).testTiersFile;
  try {
    await fs.access(targetPath);
  } catch {
    return { exists: false, ok: true, path: targetPath };
  }
  try {
    await loadTestTiersConfig(repoRoot, targetPath);
    return { exists: true, ok: true, path: targetPath };
  } catch (err) {
    return {
      exists: true,
      ok: false,
      path: targetPath,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
