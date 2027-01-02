import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { promisify } from "node:util";
import { compareSemVer, isStableSemVer, parseSemVer } from "../shared/semver.js";

const execFileAsync = promisify(execFile);

export const REQUIRED_NODE_MIN = "26.0.0";
export const REQUIRED_GIT_MIN = "2.25.0";
export const REQUIRED_PYTHON_MIN = "3.9.0";
export const REQUIRED_SKILLSPECTOR_VERSION = "2.14.0";

export interface CommandExecResult {
  readonly ok: boolean;
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number | null;
}

export type CommandRunner = (
  command: string,
  args: readonly string[],
  timeoutMs?: number,
) => Promise<CommandExecResult>;

export interface ToolCheckResult {
  readonly name: "git" | "node" | "python" | "uv" | "skillspector";
  readonly ok: boolean;
  readonly required: true;
  readonly command: string | null;
  readonly argsPrefix: readonly string[];
  readonly version: string | null;
  readonly message: string;
  readonly details?: Readonly<Record<string, unknown>>;
}

export interface EnvironmentReport {
  readonly ok: boolean;
  readonly platform: NodeJS.Platform;
  readonly arch: string;
  readonly tools: {
    readonly git: ToolCheckResult;
    readonly node: ToolCheckResult;
    readonly python: ToolCheckResult;
    readonly uv: ToolCheckResult;
    readonly skillspector: ToolCheckResult;
  };
}

export interface CheckEnvironmentOptions {
  readonly platform?: NodeJS.Platform;
  readonly env?: NodeJS.ProcessEnv;
  readonly runner?: CommandRunner;
  readonly nodeVersionOverride?: string;
}

export async function defaultCommandRunner(
  command: string,
  args: readonly string[],
  timeoutMs = 5_000,
): Promise<CommandExecResult> {
  try {
    const { stdout, stderr } = await execFileAsync(command, [...args], {
      shell: false,
      timeout: timeoutMs,
      windowsHide: true,
      maxBuffer: 1024 * 1024,
      env: {
        ...process.env,
        GIT_TERMINAL_PROMPT: "0",
      },
    });
    return { ok: true, stdout: stdout.trim(), stderr: stderr.trim(), exitCode: 0 };
  } catch (err) {
    const errorObj = err as {
      stdout?: string;
      stderr?: string;
      code?: number | string;
    };
    return {
      ok: false,
      stdout: typeof errorObj.stdout === "string" ? errorObj.stdout.trim() : "",
      stderr: typeof errorObj.stderr === "string" ? errorObj.stderr.trim() : "",
      exitCode: typeof errorObj.code === "number" ? errorObj.code : null,
    };
  }
}

export function isWindowsStoreStubPath(executablePath: string): boolean {
  const normalized = executablePath.replace(/\\/g, "/").toLowerCase();
  return normalized.includes("/microsoft/windowsapps/");
}

export function extractSemVerToken(text: string): string | null {
  const match = /\bv?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?)\b/i.exec(text);
  return match?.[1] ?? null;
}

function checkMinStableVersion(versionRaw: string | null, minVersion: string): {
  readonly ok: boolean;
  readonly version: string | null;
  readonly reason: string;
} {
  if (!versionRaw) {
    return { ok: false, version: null, reason: "Could not parse semantic version." };
  }
  const parsed = parseSemVer(versionRaw);
  const parsedMin = parseSemVer(minVersion);
  if (!parsed || !parsedMin) {
    return { ok: false, version: versionRaw, reason: `Invalid version '${versionRaw}'.` };
  }
  if (!isStableSemVer(versionRaw)) {
    return {
      ok: false,
      version: versionRaw,
      reason: `Pre-release version '${versionRaw}' is blocked by Amora's LTS/STS-only policy.`,
    };
  }
  if (compareSemVer(parsed, parsedMin) < 0) {
    return {
      ok: false,
      version: versionRaw,
      reason: `Version ${versionRaw} is below the required minimum ${minVersion}.`,
    };
  }
  return { ok: true, version: versionRaw, reason: "OK" };
}

async function checkGit(runner: CommandRunner): Promise<ToolCheckResult> {
  const res = await runner("git", ["--version"]);
  if (!res.ok) {
    return {
      name: "git",
      ok: false,
      required: true,
      command: null,
      argsPrefix: [],
      version: null,
      message: "Git was not found on PATH.",
    };
  }
  const token = extractSemVerToken(`${res.stdout}\n${res.stderr}`);
  const check = checkMinStableVersion(token, REQUIRED_GIT_MIN);
  return {
    name: "git",
    ok: check.ok,
    required: true,
    command: "git",
    argsPrefix: [],
    version: check.version,
    message: check.ok ? `Git ${check.version ?? ""} ready.` : check.reason,
  };
}

function checkNode(nodeVersionOverride?: string): ToolCheckResult {
  const raw = (nodeVersionOverride ?? process.versions.node).replace(/^v/i, "");
  const check = checkMinStableVersion(raw, REQUIRED_NODE_MIN);
  return {
    name: "node",
    ok: check.ok,
    required: true,
    command: process.execPath,
    argsPrefix: [],
    version: check.version,
    message: check.ok ? `Node.js ${check.version ?? ""} ready.` : check.reason,
  };
}

const PYTHON_PROBE_SCRIPT = [
  "import json, sqlite3, sys",
  "con = sqlite3.connect(':memory:')",
  "fts5 = False",
  "try:",
  "  con.execute('CREATE VIRTUAL TABLE t USING fts5(x)')",
  "  fts5 = True",
  "except Exception:",
  "  fts5 = False",
  "finally:",
  "  con.close()",
  "ver = f'{sys.version_info[0]}.{sys.version_info[1]}.{sys.version_info[2]}'",
  "pre = sys.version_info.releaselevel != 'final'",
  "print(json.dumps({'version': ver, 'prerelease': pre, 'executable': sys.executable, 'sqlite': sqlite3.sqlite_version, 'fts5': fts5}))",
].join("\n");

interface PythonProbeOutput {
  readonly version: string;
  readonly prerelease: boolean;
  readonly executable: string;
  readonly sqlite: string;
  readonly fts5: boolean;
}

async function checkPython(platform: NodeJS.Platform, runner: CommandRunner): Promise<ToolCheckResult> {
  const candidates: readonly (readonly [string, readonly string[]])[] =
    platform === "win32"
      ? [
          ["py", ["-3"]],
          ["python", []],
          ["python3", []],
        ]
      : [
          ["python3", []],
          ["python", []],
        ];

  let lastReason = "Python 3 (>= 3.9 with sqlite3 FTS5) was not found.";
  for (const [cmd, prefix] of candidates) {
    const res = await runner(cmd, [...prefix, "-c", PYTHON_PROBE_SCRIPT]);
    if (!res.ok || !res.stdout) {
      continue;
    }
    let parsed: PythonProbeOutput;
    try {
      parsed = JSON.parse(res.stdout) as PythonProbeOutput;
    } catch {
      lastReason = `Unexpected probe output from '${cmd}'.`;
      continue;
    }

    if (platform === "win32" && isWindowsStoreStubPath(parsed.executable)) {
      lastReason = "Ignored Microsoft Store Python stub in WindowsApps.";
      continue;
    }
    if (parsed.prerelease) {
      lastReason = `Python pre-release (${parsed.version}) is blocked by Amora's LTS/STS-only policy.`;
      continue;
    }

    const versionCheck = checkMinStableVersion(parsed.version, REQUIRED_PYTHON_MIN);
    if (!versionCheck.ok) {
      lastReason = versionCheck.reason;
      continue;
    }
    if (!parsed.fts5) {
      lastReason = `Python ${parsed.version} sqlite3 (${parsed.sqlite}) lacks FTS5 support.`;
      continue;
    }

    return {
      name: "python",
      ok: true,
      required: true,
      command: cmd,
      argsPrefix: prefix,
      version: parsed.version,
      message: `Python ${parsed.version} (sqlite3 ${parsed.sqlite} FTS5) ready.`,
      details: {
        executable: parsed.executable,
        sqlite_version: parsed.sqlite,
        fts5: parsed.fts5,
      },
    };
  }

  return {
    name: "python",
    ok: false,
    required: true,
    command: null,
    argsPrefix: [],
    version: null,
    message: lastReason,
  };
}

async function checkUv(
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
  runner: CommandRunner,
): Promise<ToolCheckResult> {
  const home = env["HOME"] ?? env["USERPROFILE"] ?? os.homedir();
  const exe = platform === "win32" ? "uv.exe" : "uv";
  const localBin = path.join(home, ".local", "bin", exe);
  const candidates: string[] = ["uv"];
  try {
    await fs.access(localBin);
    candidates.push(localBin);
  } catch {
    // Only probe PATH candidate when ~/.local/bin/uv is absent
  }

  for (const cmd of candidates) {
    const res = await runner(cmd, ["--version"]);
    if (!res.ok) {
      continue;
    }
    const token = extractSemVerToken(`${res.stdout}\n${res.stderr}`);
    const ok = token !== null && isStableSemVer(token);
    return {
      name: "uv",
      ok,
      required: true,
      command: cmd,
      argsPrefix: [],
      version: token,
      message: ok ? `uv ${token} ready.` : `Invalid or pre-release uv version '${token ?? "unknown"}'.`,
    };
  }

  return {
    name: "uv",
    ok: false,
    required: true,
    command: null,
    argsPrefix: [],
    version: null,
    message: "uv was not found on PATH (required for pinned NVIDIA SkillSpector).",
  };
}

async function resolveSkillspectorCandidates(
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
): Promise<readonly string[]> {
  const home = env["HOME"] ?? env["USERPROFILE"] ?? os.homedir();
  const exe = platform === "win32" ? "skillspector.exe" : "skillspector";
  const candidates: string[] = ["skillspector"];
  const extraDirs = [
    env["UV_TOOL_BIN_DIR"]?.trim(),
    env["XDG_BIN_HOME"]?.trim(),
    path.join(home, ".local", "bin"),
  ].filter((dir): dir is string => Boolean(dir));

  for (const dir of extraDirs) {
    const full = path.join(dir, exe);
    if (candidates.includes(full)) {
      continue;
    }
    try {
      await fs.access(full);
      candidates.push(full);
    } catch {
      // Skip absent candidate
    }
  }
  return candidates;
}

async function checkSkillspector(
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
  runner: CommandRunner,
): Promise<ToolCheckResult> {
  const candidates = await resolveSkillspectorCandidates(platform, env);
  let foundVersion: string | null = null;
  let foundCmd: string | null = null;

  for (const cmd of candidates) {
    const res = await runner(cmd, ["--version"]);
    if (!res.ok) {
      continue;
    }
    const token = extractSemVerToken(`${res.stdout}\n${res.stderr}`);
    if (token !== null) {
      foundVersion = token;
      foundCmd = cmd;
      if (token === REQUIRED_SKILLSPECTOR_VERSION) {
        return {
          name: "skillspector",
          ok: true,
          required: true,
          command: cmd,
          argsPrefix: [],
          version: token,
          message: `NVIDIA SkillSpector ${token} (pinned) ready.`,
        };
      }
    }
  }

  if (foundVersion !== null && foundCmd !== null) {
    return {
      name: "skillspector",
      ok: false,
      required: true,
      command: foundCmd,
      argsPrefix: [],
      version: foundVersion,
      message: `NVIDIA SkillSpector ${foundVersion} does not match required pinned version ${REQUIRED_SKILLSPECTOR_VERSION}.`,
    };
  }

  return {
    name: "skillspector",
    ok: false,
    required: true,
    command: null,
    argsPrefix: [],
    version: null,
    message: `NVIDIA SkillSpector ${REQUIRED_SKILLSPECTOR_VERSION} was not found.`,
  };
}

export async function checkEnvironment(options: CheckEnvironmentOptions = {}): Promise<EnvironmentReport> {
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  const runner = options.runner ?? defaultCommandRunner;

  const [git, python, uv, skillspector] = await Promise.all([
    checkGit(runner),
    checkPython(platform, runner),
    checkUv(platform, env, runner),
    checkSkillspector(platform, env, runner),
  ]);
  const node = checkNode(options.nodeVersionOverride);

  const ok = git.ok && node.ok && python.ok && uv.ok && skillspector.ok;
  return {
    ok,
    platform,
    arch: process.arch,
    tools: { git, node, python, uv, skillspector },
  };
}
