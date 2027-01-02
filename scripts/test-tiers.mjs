#!/usr/bin/env node
/**
 * Deterministic, zero-dependency selective test tier planner and runner for Amora itself.
 *
 * Tiers:
 *   - `fast`     : typecheck + lint (--max-warnings=0) + build + pure unit tests (~10s)
 *   - `affected` : fast + smoke set + only areas / skills / OSes impacted by Git diff
 *                  (Linux-first by default; expands to macOS/Windows only on OS-sensitive changes;
 *                   expands fail-closed to `full` on shared/infra changes or unresolvable CI refs)
 *   - `full`     : 100% of unit, integration, E2E, all 22 skills verify:content, Python test suites,
 *                  ShellCheck, PS1 syntax, across all 3 OSes
 *
 * Usage:
 *   node scripts/test-tiers.mjs plan [--tier auto|fast|affected|full] [--base <ref>] [--head <ref>] [--files <csv>] [--github-output <path>]
 *   node scripts/test-tiers.mjs fast
 *   node scripts/test-tiers.mjs affected [--base <ref>] [--files <csv>]
 *   node scripts/test-tiers.mjs full
 */

import { appendFileSync, existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");
const DEFAULT_CONFIG_PATH = resolve(SCRIPT_DIR, "test-tiers.config.json");

export function normalizePath(filePath) {
  return String(filePath).replaceAll("\\", "/").replace(/^\.\//, "").replace(/\/+$/, "");
}

export function globToRegExp(pattern) {
  const normalized = normalizePath(pattern);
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
      regex += normalized[i].replace(/[.+^${}()|[\]\\]/g, "\\$&");
      i += 1;
    }
  }
  regex += "$";
  return new RegExp(regex);
}

export function matchesAnyGlob(filePath, patterns) {
  const normalized = normalizePath(filePath);
  return patterns.some((pattern) => globToRegExp(pattern).test(normalized));
}

export function loadTiersConfig(configPath = DEFAULT_CONFIG_PATH) {
  return JSON.parse(readFileSync(configPath, "utf8"));
}

export function computeRunTimeoutMinutes(measuredMinutes, timeouts) {
  return Math.max(
    timeouts.minimumRunMinutes,
    Math.ceil(measuredMinutes * timeouts.safetyMultiplier),
  );
}

export function computeCiTimeoutMinutes(runTimeoutMinutes, timeouts) {
  return runTimeoutMinutes + timeouts.ciOverheadMinutes;
}

export function resolveTier(requestedTier = "auto", env = process.env) {
  if (requestedTier === "fast" || requestedTier === "affected" || requestedTier === "full") {
    return requestedTier;
  }
  if (requestedTier !== "auto") {
    throw new Error(`Unsupported tier '${requestedTier}'. Expected auto|fast|affected|full.`);
  }
  const ref = env.GITHUB_REF ?? "";
  if (ref.startsWith("refs/tags/v") || env.GITHUB_EVENT_NAME === "workflow_dispatch") {
    return "full";
  }
  return "affected";
}

function runGit(repoRoot, args) {
  return spawnSync("git", args, {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
}

function resolveGitCommit(repoRoot, ref) {
  const res = runGit(repoRoot, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
  return res.status === 0 ? res.stdout.trim() : null;
}

function diffGitRange(repoRoot, base, head) {
  const mb = runGit(repoRoot, ["merge-base", base, head]);
  const diffBase = mb.status === 0 && mb.stdout.trim() ? mb.stdout.trim() : base;
  const diff = runGit(repoRoot, ["diff", "--name-only", diffBase, head]);
  if (diff.status !== 0) {
    throw new Error(`Failed to diff git range ${diffBase}..${head}: ${diff.stderr.trim()}`);
  }
  return diff.stdout.split(/\r?\n/).map(normalizePath).filter(Boolean);
}

function workingTreeChanges(repoRoot) {
  const out = [];
  for (const args of [
    ["diff", "--name-only"],
    ["diff", "--cached", "--name-only"],
    ["ls-files", "--others", "--exclude-standard"],
  ]) {
    const res = runGit(repoRoot, args);
    if (res.status === 0) {
      out.push(...res.stdout.split(/\r?\n/).map(normalizePath).filter(Boolean));
    }
  }
  return out;
}

export function resolveChangedFiles({
  repoRoot = REPO_ROOT,
  base,
  head,
  files = [],
  env = process.env,
} = {}) {
  if (files.length > 0) {
    const parsed = files
      .flatMap((entry) => String(entry).split(","))
      .map((s) => normalizePath(s.trim()))
      .filter(Boolean);
    return { changedFiles: [...new Set(parsed)].sort(), forceFullReason: null };
  }

  const isCi = Boolean(env.CI || env.GITHUB_ACTIONS);
  const headRef = head || "HEAD";
  const headCommit = resolveGitCommit(repoRoot, headRef);
  if (!headCommit) {
    if (isCi) {
      return { changedFiles: [], forceFullReason: `Unresolvable Git head '${headRef}' (fail-closed)` };
    }
    throw new Error(`Head Git ref does not exist: '${headRef}'.`);
  }

  let committed = [];
  let forceFullReason = null;

  if (base) {
    if (!resolveGitCommit(repoRoot, base)) {
      if (isCi && env.GITHUB_EVENT_NAME === "push" && resolveGitCommit(repoRoot, `${headRef}~1`)) {
        committed = diffGitRange(repoRoot, `${headRef}~1`, headRef);
      } else if (isCi) {
        forceFullReason = `Base Git ref '${base}' unavailable in CI checkout (fail-closed)`;
      } else {
        throw new Error(`Base Git ref does not exist: '${base}'.`);
      }
    } else {
      committed = diffGitRange(repoRoot, base, headRef);
    }
  } else if (env.GITHUB_BASE_REF) {
    const remoteBase = `origin/${env.GITHUB_BASE_REF}`;
    const baseRef = resolveGitCommit(repoRoot, remoteBase) ? remoteBase : env.GITHUB_BASE_REF;
    if (!resolveGitCommit(repoRoot, baseRef)) {
      forceFullReason = `GitHub base ref '${baseRef}' unavailable (fail-closed)`;
    } else {
      committed = diffGitRange(repoRoot, baseRef, headRef);
    }
  } else if (env.GITHUB_EVENT_NAME === "push" && env.GITHUB_EVENT_PATH && existsSync(env.GITHUB_EVENT_PATH)) {
    const payload = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
    const before = String(payload.before ?? "");
    if (before && !/^0+$/.test(before) && resolveGitCommit(repoRoot, before)) {
      committed = diffGitRange(repoRoot, before, headRef);
    } else if (resolveGitCommit(repoRoot, `${headRef}~1`)) {
      committed = diffGitRange(repoRoot, `${headRef}~1`, headRef);
    } else {
      forceFullReason = "Push event without resolvable before/parent commit (fail-closed)";
    }
  } else {
    const candidateBase = ["origin/main", "main"].find((ref) => resolveGitCommit(repoRoot, ref));
    if (candidateBase && resolveGitCommit(repoRoot, candidateBase) !== headCommit) {
      committed = diffGitRange(repoRoot, candidateBase, headRef);
    } else if (resolveGitCommit(repoRoot, `${headRef}~1`)) {
      committed = diffGitRange(repoRoot, `${headRef}~1`, headRef);
    } else if (isCi) {
      forceFullReason = "Initial commit without parent in CI (fail-closed)";
    }
  }

  const localChanges = !head && !isCi ? workingTreeChanges(repoRoot) : [];
  return {
    changedFiles: [...new Set([...committed, ...localChanges])].sort(),
    forceFullReason,
  };
}

function extractSkillVerifyTarget(filePath) {
  const norm = normalizePath(filePath);
  const l1Match = /^content\/skills\/level-1\/([^/]+)\//.exec(norm);
  if (l1Match) {
    return `skills/level-1/${l1Match[1]}`;
  }
  const devMatch = /^dev-skills\/([^/]+)\//.exec(norm);
  if (devMatch) {
    return `dev-skills/${devMatch[1]}`;
  }
  return null;
}

export function buildExecutionPlan({
  tier = "auto",
  repoRoot = REPO_ROOT,
  configPath = DEFAULT_CONFIG_PATH,
  base,
  head,
  files = [],
  env = process.env,
} = {}) {
  const config = loadTiersConfig(configPath);
  const resolvedTier = resolveTier(tier, env);

  const makeFullPlan = (changedFiles, forcedFullReason) => {
    const runMin = computeRunTimeoutMinutes(config.timeouts.fullMeasuredMinutes, config.timeouts);
    const ciTimeoutMinutes = computeCiTimeoutMinutes(runMin, config.timeouts);
    const allIntegration = [
      ...new Set(
        Object.values(config.areas).flatMap((area) => area.integrationTests ?? []),
      ),
    ].sort();
    return {
      tier: "full",
      isDocsOnly: false,
      forcedFullReason,
      changedFiles,
      selectedAreas: Object.keys(config.areas).sort(),
      integrationTests: allIntegration,
      verifyContentMode: "all",
      verifyContentOnly: [],
      runPythonSkillArchitectTests: true,
      runE2e: true,
      runShellcheck: true,
      runPs1Check: true,
      platforms: [...config.platforms.allPlatforms],
      crossOsTriggered: true,
      timeoutMinutes: runMin,
      ciTimeoutMinutes,
    };
  };

  if (resolvedTier === "fast") {
    const runMin = computeRunTimeoutMinutes(config.timeouts.fastMeasuredMinutes, config.timeouts);
    return {
      tier: "fast",
      isDocsOnly: false,
      forcedFullReason: null,
      changedFiles: [],
      selectedAreas: [],
      integrationTests: [],
      verifyContentMode: "none",
      verifyContentOnly: [],
      runPythonSkillArchitectTests: false,
      runE2e: false,
      runShellcheck: false,
      runPs1Check: false,
      platforms: [config.platforms.defaultPlatform],
      crossOsTriggered: false,
      timeoutMinutes: runMin,
      ciTimeoutMinutes: computeCiTimeoutMinutes(runMin, config.timeouts),
    };
  }

  if (resolvedTier === "full") {
    return makeFullPlan([], "Full tier selected");
  }

  const { changedFiles, forceFullReason } = resolveChangedFiles({
    repoRoot,
    base,
    head,
    files,
    env,
  });

  if (forceFullReason) {
    return makeFullPlan(changedFiles, forceFullReason);
  }

  const nonDocsFiles = changedFiles.filter(
    (file) => !matchesAnyGlob(file, config.docsOnlyPatterns),
  );
  const isDocsOnly = changedFiles.length > 0 && nonDocsFiles.length === 0;

  if (isDocsOnly || nonDocsFiles.length === 0) {
    const runMin = computeRunTimeoutMinutes(config.timeouts.fastMeasuredMinutes, config.timeouts);
    return {
      tier: "affected",
      isDocsOnly,
      forcedFullReason: null,
      changedFiles,
      selectedAreas: [],
      integrationTests: [],
      verifyContentMode: "none",
      verifyContentOnly: [],
      runPythonSkillArchitectTests: false,
      runE2e: false,
      runShellcheck: false,
      runPs1Check: false,
      platforms: [config.platforms.defaultPlatform],
      crossOsTriggered: false,
      timeoutMinutes: runMin,
      ciTimeoutMinutes: computeCiTimeoutMinutes(runMin, config.timeouts),
    };
  }

  const sharedHit = nonDocsFiles.find((file) => matchesAnyGlob(file, config.sharedTriggers));
  if (sharedHit) {
    return makeFullPlan(changedFiles, `Shared trigger matched: '${sharedHit}'`);
  }

  const selectedAreas = new Set();
  const integrationTests = new Set(config.smoke.integrationTests ?? []);
  const verifyTargets = new Set(config.smoke.verifyContentTargets ?? []);
  let runPythonSkillArchitectTests = false;
  let runE2e = false;
  let runShellcheck = false;
  let runPs1Check = false;
  let measuredMinutes = config.timeouts.fastMeasuredMinutes + (config.smoke.measuredMinutes ?? 1);

  const unmatchedNonDocs = [];

  for (const file of nonDocsFiles) {
    let matched = false;
    const skillTarget = extractSkillVerifyTarget(file);
    if (skillTarget) {
      matched = true;
      selectedAreas.add(skillTarget);
      verifyTargets.add(skillTarget);
      measuredMinutes += 1;
    }

    for (const [areaId, area] of Object.entries(config.areas)) {
      if (matchesAnyGlob(file, area.patterns)) {
        matched = true;
        if (!selectedAreas.has(areaId)) {
          selectedAreas.add(areaId);
          measuredMinutes += area.measuredMinutes ?? 1;
        }
        for (const t of area.integrationTests ?? []) {
          integrationTests.add(t);
        }
        for (const vt of area.verifyContentTargets ?? []) {
          verifyTargets.add(vt);
        }
        if (area.runPythonSkillArchitectTests) {
          runPythonSkillArchitectTests = true;
        }
        if (area.runE2e) {
          runE2e = true;
        }
        if (area.runShellcheck) {
          runShellcheck = true;
        }
        if (area.runPs1Check) {
          runPs1Check = true;
        }
      }
    }

    if (!matched) {
      unmatchedNonDocs.push(file);
    }
  }

  if (unmatchedNonDocs.length > 0) {
    return makeFullPlan(
      changedFiles,
      `Unmapped non-docs file changed: '${unmatchedNonDocs[0]}' (fail-closed)`,
    );
  }

  const crossOsTriggered = nonDocsFiles.some((file) =>
    matchesAnyGlob(file, config.platforms.crossOsTriggers),
  );
  const platforms = crossOsTriggered
    ? [...config.platforms.allPlatforms]
    : [config.platforms.defaultPlatform];

  const verifyOnlyList = [...verifyTargets].sort();
  const runMin = computeRunTimeoutMinutes(measuredMinutes, config.timeouts);

  return {
    tier: "affected",
    isDocsOnly: false,
    forcedFullReason: null,
    changedFiles,
    selectedAreas: [...selectedAreas].sort(),
    integrationTests: [...integrationTests].sort(),
    verifyContentMode: verifyOnlyList.length > 0 ? "only" : "none",
    verifyContentOnly: verifyOnlyList,
    runPythonSkillArchitectTests,
    runE2e,
    runShellcheck,
    runPs1Check,
    platforms,
    crossOsTriggered,
    timeoutMinutes: runMin,
    ciTimeoutMinutes: computeCiTimeoutMinutes(runMin, config.timeouts),
  };
}

export function formatGithubOutputs(plan) {
  const lines = [
    `tier=${plan.tier}`,
    `is_docs_only=${String(plan.isDocsOnly)}`,
    `cross_os_triggered=${String(plan.crossOsTriggered)}`,
    `run_ubuntu=${String(plan.platforms.includes("ubuntu-latest"))}`,
    `run_macos=${String(plan.platforms.includes("macos-latest"))}`,
    `run_windows=${String(plan.platforms.includes("windows-latest"))}`,
    `integration_tests=${plan.integrationTests.join(" ")}`,
    `verify_content_mode=${plan.verifyContentMode}`,
    `verify_content_only=${plan.verifyContentOnly.join(",")}`,
    `run_python_sa=${String(plan.runPythonSkillArchitectTests)}`,
    `run_e2e=${String(plan.runE2e)}`,
    `run_shellcheck=${String(plan.runShellcheck)}`,
    `run_ps1=${String(plan.runPs1Check)}`,
    `ci_timeout_minutes=${String(plan.ciTimeoutMinutes)}`,
  ];
  return `${lines.join("\n")}\n`;
}

function runStep(cmd, args, label) {
  console.log(`\n==> ${label}`);
  const res = spawnSync(cmd, args, {
    cwd: REPO_ROOT,
    stdio: "inherit",
    shell: false,
    windowsHide: true,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
  });
  if (res.error) {
    throw new Error(`Step failed (${label}): ${res.error.message}`);
  }
  if (res.status !== 0) {
    throw new Error(`Step failed (${label}): exit code ${res.status ?? 1}`);
  }
}

function collectTestFiles(dir) {
  if (!existsSync(dir)) {
    return [];
  }
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTestFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".test.js")) {
      files.push(full);
    }
  }
  return files.sort();
}

function resolvePythonBin() {
  const candidates =
    process.platform === "win32"
      ? [
          { cmd: "py", prefix: ["-3"] },
          { cmd: "python", prefix: [] },
          { cmd: "python3", prefix: [] },
        ]
      : [
          { cmd: "python3", prefix: [] },
          { cmd: "python", prefix: [] },
        ];
  for (const cand of candidates) {
    const res = spawnSync(cand.cmd, [...cand.prefix, "--version"], {
      stdio: "ignore",
      windowsHide: true,
    });
    if (res.status === 0) {
      return cand;
    }
  }
  throw new Error("Python 3 executable not found.");
}

function executePlan(plan) {
  console.log(
    `Amora Test Tiers: tier=${plan.tier}, platforms=[${plan.platforms.join(", ")}], areas=[${plan.selectedAreas.join(", ") || "none"}]`,
  );
  if (plan.forcedFullReason) {
    console.log(`  Expanded to full: ${plan.forcedFullReason}`);
  }
  if (plan.isDocsOnly) {
    console.log("  Docs-only change detected: running fast sanity checks only.");
  }

  // Always run fast tier first via direct Node entrypoints (zero .cmd/shell issues on Windows)
  const tscBin = resolve(REPO_ROOT, "node_modules/typescript/bin/tsc");
  const eslintBin = resolve(REPO_ROOT, "node_modules/eslint/bin/eslint.js");
  runStep(process.execPath, [tscBin, "-p", "tsconfig.json", "--noEmit"], "Typecheck (tsc --noEmit)");
  runStep(process.execPath, [eslintBin, ".", "--max-warnings=0"], "Lint (eslint --max-warnings=0)");
  rmSync(resolve(REPO_ROOT, "dist"), { recursive: true, force: true });
  runStep(process.execPath, [tscBin, "-p", "tsconfig.json"], "Build TypeScript");
  const unitFiles = collectTestFiles(resolve(REPO_ROOT, "dist/tests/unit"));
  runStep(process.execPath, ["--test", ...unitFiles], `Unit tests (fast, ${unitFiles.length} suites)`);

  if (plan.tier === "fast") {
    return;
  }

  if (plan.integrationTests.length > 0) {
    runStep(
      process.execPath,
      ["--test", ...plan.integrationTests.map((t) => resolve(REPO_ROOT, t))],
      `Integration tests (${plan.integrationTests.length} suite(s))`,
    );
  }

  if (plan.runPythonSkillArchitectTests) {
    const py = resolvePythonBin();
    runStep(
      py.cmd,
      [...py.prefix, "-m", "unittest", "discover", "-s", "content/engine/skill-architect/tests", "-v"],
      "Python skill-architect unittest suite",
    );
  }

  if (plan.verifyContentMode === "all") {
    runStep(process.execPath, ["scripts/verify-content.mjs"], "Content verification (all)");
  } else if (plan.verifyContentMode === "only" && plan.verifyContentOnly.length > 0) {
    runStep(
      process.execPath,
      ["scripts/verify-content.mjs", "--only", plan.verifyContentOnly.join(",")],
      `Content verification (--only ${plan.verifyContentOnly.join(",")})`,
    );
  }

  if (plan.runE2e && process.platform !== "win32") {
    const e2eFiles = collectTestFiles(resolve(REPO_ROOT, "dist/tests/e2e"));
    runStep(process.execPath, ["--test", ...e2eFiles], "E2E release & Cross-AI Resume tests");
  }
}

function parseCliArgs(argv) {
  const command = argv[0] ?? "plan";
  const opts = { tier: command === "plan" ? "auto" : command, files: [] };
  for (let i = 1; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--tier" && argv[i + 1]) {
      opts.tier = argv[i + 1];
      i += 1;
    } else if (arg === "--base" && argv[i + 1]) {
      opts.base = argv[i + 1];
      i += 1;
    } else if (arg === "--head" && argv[i + 1]) {
      opts.head = argv[i + 1];
      i += 1;
    } else if (arg === "--files" && argv[i + 1]) {
      opts.files.push(argv[i + 1]);
      i += 1;
    } else if (arg === "--github-output" && argv[i + 1]) {
      opts.githubOutput = argv[i + 1];
      i += 1;
    }
  }
  return { command, opts };
}

function main() {
  const { command, opts } = parseCliArgs(process.argv.slice(2));
  if (!["plan", "fast", "affected", "full"].includes(command)) {
    console.error("Usage: node scripts/test-tiers.mjs <plan|fast|affected|full> [--tier ...] [--base ...] [--files ...] [--github-output ...]");
    process.exit(2);
  }

  const plan = buildExecutionPlan(opts);
  if (command === "plan") {
    console.log(JSON.stringify(plan, null, 2));
    if (opts.githubOutput) {
      appendFileSync(opts.githubOutput, formatGithubOutputs(plan), "utf8");
    }
    return;
  }

  executePlan(plan);
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isEntrypoint) {
  main();
}
