#!/usr/bin/env node
/**
 * Deterministic content validator for Amora's embedded Level 1 skills,
 * development skills, commands, protocols, and private skill-architect engine.
 */

import { execFile, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, "..");
const ENGINE_DIR = path.join(REPO_ROOT, "content", "engine", "skill-architect");
const L3_INDEX_TESTS_DIR = path.join(REPO_ROOT, "content", "engine", "l3-index", "tests");
const VALIDATOR_SCRIPT = path.join(ENGINE_DIR, "scripts", "validate_skill.py");
const L1_DIR = path.join(REPO_ROOT, "content", "skills", "level-1");
const DEV_SKILLS_DIR = path.join(REPO_ROOT, "dev-skills");
const COMMANDS_DIR = path.join(REPO_ROOT, "content", "commands");
const PROTOCOLS_DIR = path.join(REPO_ROOT, "content", "engine", "protocols");
const MAX_CONCURRENCY = 4;

const EXPECTED_COMMANDS = [
  "amora",
  "amora-audit",
  "amora-backlog",
  "amora-config",
  "amora-project",
  "amora-session",
  "amora-update",
  "amora-work",
];

const EXPECTED_PROTOCOLS = [
  "core-invariants.md",
  "l2-curation.md",
  "three-act-delivery.md",
];

const FORBIDDEN_USER_QUOTE_JARGON = [
  /\b(L1|L2|L3|born-green|allowlist|worktree|skill-architect|brand-identity|amora-core|feature_branch|merge_to_base|Act\s+[123])\b/i,
  /\.amora\//i,
];

const FORBIDDEN_MODEL_VERSION_PATTERNS = [
  /\b(?:claude|opus|sonnet|haiku|gpt|gemini|o[134])[-_\s]?\d+(?:\.\d+)?\b/i,
];

const FORBIDDEN_FORGE_PATTERNS = [
  /\bgithub\s+actions\b/i,
  /\bazure\s+devops\b/i,
  /\bgitlab\s+ci\b/i,
  /\bkubernetes\b/i,
  /\bgh\s+pr\s+create\b/i,
];

const VALID_CORE_COMMANDS = {
  preflight: null,
  "env-check": null,
  "update-check": null,
  adapters: new Set(["detect", "reconcile", "list", "unlink"]),
  settings: new Set(["get", "set", "reset"]),
  project: new Set([
    "inspect",
    "register",
    "list",
    "recent",
    "status",
    "record-update",
    "remove-l2",
    "reconcile",
    "validate-purity",
  ]),
  context: new Set(["resolve"]),
  "l3-index": new Set(["status", "rebuild", "ensure", "search"]),
  backlog: new Set(["list", "recent", "counts", "create", "update", "delete"]),
  session: new Set([
    "create",
    "list",
    "get",
    "claim",
    "release",
    "transition",
    "plan",
    "plan-get",
    "handoff",
    "ready-tasks",
    "task-update",
    "briefing",
    "checkpoint",
    "destroy",
    "reconcile",
  ]),
  worktree: new Set(["create", "list", "sync", "finish", "remove"]),
  catalog: new Set(["list", "get", "put", "mirror", "prune"]),
  "skill-architect": new Set([
    "self-check",
    "ensure-deps",
    "scan",
    "fetch",
    "scaffold",
    "snapshot",
    "bundle",
    "diff",
    "remove-source",
    "validate",
    "finalize-l2",
  ]),
  security: new Set(["detect", "ensure", "run"]),
  "test-tiers": new Set(["plan", "validate"]),
};

function checkCoreInvocations(relPath, text) {
  const errors = [];
  const re = /\bamora-core\s+([a-z0-9-]+)(?:\s+([a-z0-9-]+))?/g;
  let match = re.exec(text);
  while (match !== null) {
    const group = match[1];
    const action = match[2];
    if (!(group in VALID_CORE_COMMANDS)) {
      errors.push(`Unknown amora-core command group '${group}' in ${relPath}`);
    } else {
      const allowedActions = VALID_CORE_COMMANDS[group];
      if (allowedActions !== null && action && !action.startsWith("--") && !allowedActions.has(action)) {
        errors.push(`Unknown amora-core action '${group} ${action}' in ${relPath}`);
      }
    }
    match = re.exec(text);
  }
  return errors;
}

function resolvePythonCommand() {
  const candidates =
    process.platform === "win32"
      ? [
          { bin: "py", prefixArgs: ["-3"] },
          { bin: "python", prefixArgs: [] },
          { bin: "python3", prefixArgs: [] },
        ]
      : [
          { bin: "python3", prefixArgs: [] },
          { bin: "python", prefixArgs: [] },
        ];

  for (const candidate of candidates) {
    try {
      const out = execFileSync(
        candidate.bin,
        [
          ...candidate.prefixArgs,
          "-c",
          "import sys; print(f'{sys.version_info[0]}.{sys.version_info[1]}|{sys.executable}')",
        ],
        {
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
          timeout: 5000,
        },
      ).trim();
      const [verPart, exePart = ""] = out.split("|");
      if (
        process.platform === "win32" &&
        exePart.replace(/\\/g, "/").toLowerCase().includes("/microsoft/windowsapps/")
      ) {
        continue;
      }
      const [majorStr, minorStr] = (verPart ?? "").split(".");
      const major = Number(majorStr);
      const minor = Number(minorStr);
      if (major === 3 && minor >= 9) {
        return candidate;
      }
    } catch {
      // Try next candidate
    }
  }
  throw new Error("Python 3.9+ executable not found.");
}

async function runPython(pythonCmd, args) {
  const { stdout } = await execFileAsync(pythonCmd.bin, [...pythonCmd.prefixArgs, ...args], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    env: {
      ...process.env,
      PYTHONDONTWRITEBYTECODE: "1",
    },
    timeout: 600000,
  });
  return stdout;
}

function listSkillDirs(parentDir) {
  if (!fs.existsSync(parentDir)) {
    return [];
  }
  return fs
    .readdirSync(parentDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => path.join(parentDir, entry.name))
    .sort();
}

function collectMarkdownFiles(dir, acc) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectMarkdownFiles(fullPath, acc);
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      acc.push(fullPath);
    }
  }
}

function checkForgeAgnosticism(skillDir) {
  const failures = [];
  const filesToScan = [];
  const skillMd = path.join(skillDir, "SKILL.md");
  if (fs.existsSync(skillMd)) {
    filesToScan.push(skillMd);
  }
  const refsDir = path.join(skillDir, "references");
  if (fs.existsSync(refsDir)) {
    collectMarkdownFiles(refsDir, filesToScan);
  }

  for (const filePath of filesToScan) {
    const content = fs.readFileSync(filePath, "utf8");
    const rel = path.relative(REPO_ROOT, filePath);
    for (const pattern of FORBIDDEN_FORGE_PATTERNS) {
      const match = pattern.exec(content);
      if (match) {
        failures.push(`Forge/platform leakage in ${rel}: matched '${match[0]}'`);
      }
    }
  }
  return failures;
}

async function validateSkillDirectory(pythonCmd, skillDir, checkAgnostic) {
  const rel = path.relative(REPO_ROOT, skillDir);
  const errors = [];

  const testsDir = path.join(skillDir, "tests");
  try {
    await runPython(pythonCmd, ["-m", "unittest", "discover", "-s", testsDir, "-v"]);
  } catch (err) {
    errors.push(`Unittest failed for ${rel}: ${err instanceof Error ? err.message : String(err)}`);
  }

  try {
    const out = await runPython(pythonCmd, [VALIDATOR_SCRIPT, "--require-skillspector", "--no-install", skillDir]);
    const parsed = JSON.parse(out);
    if (!parsed.valid || parsed.error_count > 0) {
      errors.push(`Validator failed for ${rel}: ${JSON.stringify(parsed.errors)}`);
    }
  } catch (err) {
    errors.push(`Validator exited non-zero for ${rel}: ${err instanceof Error ? err.message : String(err)}`);
  }

  if (checkAgnostic) {
    errors.push(...checkForgeAgnosticism(skillDir));
  }

  return { rel, errors };
}

async function runPool(items, workerFn, limit) {
  const results = [];
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      const item = items[idx];
      if (item !== undefined) {
        results[idx] = await workerFn(item);
      }
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

function parseOnlyTargets(argv) {
  const idx = argv.indexOf("--only");
  if (idx === -1) {
    return null;
  }
  const raw = argv[idx + 1] ?? "";
  const items = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length > 0 ? new Set(items) : null;
}

async function main() {
  const onlyTargets = parseOnlyTargets(process.argv.slice(2));
  const shouldRun = (key) => onlyTargets === null || onlyTargets.has("all") || onlyTargets.has(key);
  const pythonCmd = resolvePythonCommand();
  const allErrors = [];

  // 1. Validate embedded skill-architect engine (--self)
  if (shouldRun("engine")) {
    try {
      const out = await runPython(pythonCmd, [
        VALIDATOR_SCRIPT,
        "--self",
        ENGINE_DIR,
        "--require-skillspector",
        "--no-install",
      ]);
      const parsed = JSON.parse(out);
      if (!parsed.valid || parsed.error_count > 0) {
        allErrors.push(`Engine self-validation failed: ${JSON.stringify(parsed.errors)}`);
      } else {
        console.log("OK   content/engine/skill-architect (--self)");
      }
    } catch (err) {
      allErrors.push(`Engine self-validation error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // 1b. Validate embedded L3 FTS5 indexer tests when present
  if (shouldRun("l3-index") && fs.existsSync(L3_INDEX_TESTS_DIR)) {
    try {
      await runPython(pythonCmd, ["-m", "unittest", "discover", "-s", L3_INDEX_TESTS_DIR, "-v"]);
      console.log("OK   content/engine/l3-index (unittest)");
    } catch (err) {
      allErrors.push(`L3 indexer tests failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // 2. Validate Level 1 skills + dev-skills (all or only selected targets)
  const l1Skills = listSkillDirs(L1_DIR);
  if (l1Skills.length === 0) {
    allErrors.push("No Level 1 skills found under content/skills/level-1/");
  }
  const devSkills = listSkillDirs(DEV_SKILLS_DIR);
  const allJobs = [
    ...l1Skills.map((dir) => ({
      dir,
      targetKey: `skills/level-1/${path.basename(dir)}`,
      groupKey: "skills/level-1",
      checkAgnostic: true,
    })),
    ...devSkills.map((dir) => ({
      dir,
      targetKey: `dev-skills/${path.basename(dir)}`,
      groupKey: "dev-skills",
      checkAgnostic: false,
    })),
  ];
  const jobs =
    onlyTargets === null || onlyTargets.has("all")
      ? allJobs
      : allJobs.filter((j) => onlyTargets.has(j.targetKey) || onlyTargets.has(j.groupKey));

  const skillResults = await runPool(
    jobs,
    async (job) => {
      const res = await validateSkillDirectory(pythonCmd, job.dir, job.checkAgnostic);
      if (res.errors.length === 0) {
        console.log(`OK   ${res.rel}`);
      } else {
        console.error(`FAIL ${res.rel}`);
      }
      return res;
    },
    MAX_CONCURRENCY,
  );

  for (const res of skillResults) {
    allErrors.push(...res.errors);
  }

  // 3. Validate canonical commands directory (exact 13-command parity + invariants)
  if (shouldRun("commands")) {
    if (!fs.existsSync(COMMANDS_DIR)) {
      allErrors.push("Missing content/commands/ directory.");
    } else {
      const commandFiles = fs
        .readdirSync(COMMANDS_DIR)
        .filter((name) => name.endsWith(".md"))
        .sort();
      const actualNames = commandFiles.map((f) => f.slice(0, -3)).sort();
      const expectedSorted = [...EXPECTED_COMMANDS].sort();
      if (JSON.stringify(actualNames) !== JSON.stringify(expectedSorted)) {
        allErrors.push(
          `Command parity mismatch in content/commands/: expected ${JSON.stringify(expectedSorted)}, got ${JSON.stringify(actualNames)}`,
        );
      }
      for (const fileName of commandFiles) {
        const fullPath = path.join(COMMANDS_DIR, fileName);
        const text = fs.readFileSync(fullPath, "utf8");
        if (!text.trim()) {
          allErrors.push(`Empty command file: content/commands/${fileName}`);
        }
        if (!text.includes("amora-core preflight")) {
          allErrors.push(`Missing 'amora-core preflight' in content/commands/${fileName}`);
        }
        if (!text.includes("## Scope Boundary")) {
          allErrors.push(`Missing '## Scope Boundary' in content/commands/${fileName}`);
        }
        allErrors.push(...checkCoreInvocations(`content/commands/${fileName}`, text));
        for (const pattern of FORBIDDEN_FORGE_PATTERNS) {
          const match = pattern.exec(text);
          if (match) {
            allErrors.push(`Forge leakage in content/commands/${fileName}: '${match[0]}'`);
          }
        }
        for (const pattern of FORBIDDEN_MODEL_VERSION_PATTERNS) {
          const match = pattern.exec(text);
          if (match) {
            allErrors.push(`Hardcoded model version in content/commands/${fileName}: '${match[0]}'`);
          }
        }
        const lines = text.split(/\r?\n/);
        for (let idx = 0; idx < lines.length; idx += 1) {
          const line = lines[idx] ?? "";
          if (!line.startsWith(">")) {
            continue;
          }
          for (const pattern of FORBIDDEN_USER_QUOTE_JARGON) {
            const match = pattern.exec(line);
            if (match) {
              allErrors.push(
                `Internal engine jargon leaked in user-facing quote block content/commands/${fileName}:${String(idx + 1)}: '${match[0]}'`,
              );
            }
          }
        }
      }
      console.log(`OK   content/commands (${commandFiles.length} canonical commands verified)`);
    }
  }

  // 4. Validate internal engine protocols
  if (shouldRun("protocols")) {
    if (!fs.existsSync(PROTOCOLS_DIR)) {
      allErrors.push("Missing content/engine/protocols/ directory.");
    } else {
      const protocolFiles = fs
        .readdirSync(PROTOCOLS_DIR)
        .filter((name) => name.endsWith(".md"))
        .sort();
      if (JSON.stringify(protocolFiles) !== JSON.stringify(EXPECTED_PROTOCOLS)) {
        allErrors.push(
          `Protocol parity mismatch in content/engine/protocols/: expected ${JSON.stringify(EXPECTED_PROTOCOLS)}, got ${JSON.stringify(protocolFiles)}`,
        );
      }
      for (const fileName of protocolFiles) {
        const fullPath = path.join(PROTOCOLS_DIR, fileName);
        const text = fs.readFileSync(fullPath, "utf8");
        if (!text.trim()) {
          allErrors.push(`Empty protocol file: content/engine/protocols/${fileName}`);
        }
        allErrors.push(...checkCoreInvocations(`content/engine/protocols/${fileName}`, text));
        for (const pattern of FORBIDDEN_FORGE_PATTERNS) {
          const match = pattern.exec(text);
          if (match) {
            allErrors.push(`Forge leakage in content/engine/protocols/${fileName}: '${match[0]}'`);
          }
        }
        for (const pattern of FORBIDDEN_MODEL_VERSION_PATTERNS) {
          const match = pattern.exec(text);
          if (match) {
            allErrors.push(`Hardcoded model version in content/engine/protocols/${fileName}: '${match[0]}'`);
          }
        }
      }
      console.log(`OK   content/engine/protocols (${protocolFiles.length} protocols verified)`);
    }
  }

  if (allErrors.length > 0) {
    for (const error of allErrors) {
      console.error(`ERROR: ${error}`);
    }
    process.exit(1);
  }

  console.log(`\nContent verification passed (${jobs.length} skill(s) checked).`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
