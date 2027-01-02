import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { promisify } from "node:util";
import { sha256String } from "../../shared/hash.js";
import { checkEnvironment } from "../env-check.js";
import { getProjectL3IndexPath, getProjectPaths, type AmoraGlobalPaths } from "../paths.js";

function resolveScopedL3DbPath(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  repoRoot: string,
): string {
  const baseDbPath = getProjectL3IndexPath(globalPaths, projectId);
  const canonicalRepo = path.resolve(repoRoot).replace(/\\/g, "/");
  const suffix = sha256String(canonicalRepo).slice(0, 12);
  return path.join(path.dirname(baseDbPath), `l3-index-${suffix}.sqlite`);
}

const execFileAsync = promisify(execFile);

export interface L3IndexStatus {
  readonly exists: boolean;
  readonly fresh: boolean;
  readonly doc_count: number;
  readonly corpus_sha256: string;
  readonly indexed_sha256: string | null;
}

export interface L3SearchHit {
  readonly rel_path: string;
  readonly kind: "overview" | "feature" | "decision" | "reference";
  readonly title: string;
  readonly snippet: string;
  readonly score: number;
}

export interface L3SearchResponse {
  readonly ok: boolean;
  readonly query: string;
  readonly results: readonly L3SearchHit[];
}

export interface L3IndexBridgeOptions {
  readonly pythonCommand?: string;
  readonly pythonArgsPrefix?: readonly string[];
  readonly scriptPath?: string;
}

async function resolveScriptPath(
  globalPaths: AmoraGlobalPaths,
  overridePath?: string,
): Promise<string> {
  if (overridePath) {
    return path.resolve(overridePath);
  }
  const installedPath = path.join(globalPaths.l3IndexDir, "l3_index.py");
  try {
    await fs.access(installedPath);
    return installedPath;
  } catch {
    // Fallback to source repository layout during local development and tests
    const devPath = path.resolve(import.meta.dirname, "../../../../content/engine/l3-index/l3_index.py");
    await fs.access(devPath);
    return devPath;
  }
}

async function resolvePythonInvocation(options: L3IndexBridgeOptions): Promise<{
  readonly command: string;
  readonly prefix: readonly string[];
}> {
  if (options.pythonCommand) {
    return {
      command: options.pythonCommand,
      prefix: options.pythonArgsPrefix ?? [],
    };
  }
  const envReport = await checkEnvironment();
  if (!envReport.tools.python.ok || !envReport.tools.python.command) {
    throw new Error(`Python 3 with sqlite3 FTS5 is required: ${envReport.tools.python.message}`);
  }
  return {
    command: envReport.tools.python.command,
    prefix: envReport.tools.python.argsPrefix,
  };
}

async function runL3Python(
  globalPaths: AmoraGlobalPaths,
  scriptArgs: readonly string[],
  options: L3IndexBridgeOptions = {},
): Promise<unknown> {
  const [scriptPath, py] = await Promise.all([
    resolveScriptPath(globalPaths, options.scriptPath),
    resolvePythonInvocation(options),
  ]);
  const { stdout } = await execFileAsync(py.command, [...py.prefix, scriptPath, ...scriptArgs], {
    shell: false,
    timeout: 15_000,
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
    env: {
      ...process.env,
      PYTHONDONTWRITEBYTECODE: "1",
      PYTHONUTF8: "1",
      PYTHONIOENCODING: "utf-8",
    },
  });
  return JSON.parse(stdout) as unknown;
}

export async function getL3IndexStatus(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  repoRoot: string,
  options: L3IndexBridgeOptions = {},
): Promise<L3IndexStatus> {
  const projectPaths = getProjectPaths(repoRoot);
  const dbPath = resolveScopedL3DbPath(globalPaths, projectId, repoRoot);
  return (await runL3Python(
    globalPaths,
    ["status", "--l3-dir", projectPaths.level3BusinessDomainDir, "--db", dbPath],
    options,
  )) as L3IndexStatus;
}

export async function rebuildL3Index(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  repoRoot: string,
  options: L3IndexBridgeOptions = {},
): Promise<{ readonly ok: boolean; readonly db_path: string; readonly doc_count: number; readonly corpus_sha256: string }> {
  const projectPaths = getProjectPaths(repoRoot);
  const dbPath = resolveScopedL3DbPath(globalPaths, projectId, repoRoot);
  return (await runL3Python(
    globalPaths,
    ["rebuild", "--l3-dir", projectPaths.level3BusinessDomainDir, "--db", dbPath],
    options,
  )) as { readonly ok: boolean; readonly db_path: string; readonly doc_count: number; readonly corpus_sha256: string };
}

export async function ensureL3IndexFresh(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  repoRoot: string,
  options: L3IndexBridgeOptions = {},
): Promise<{ readonly rebuilt: boolean; readonly doc_count: number; readonly db_path: string }> {
  const dbPath = resolveScopedL3DbPath(globalPaths, projectId, repoRoot);
  const status = await getL3IndexStatus(globalPaths, projectId, repoRoot, options);
  if (status.fresh) {
    return { rebuilt: false, doc_count: status.doc_count, db_path: dbPath };
  }
  const built = await rebuildL3Index(globalPaths, projectId, repoRoot, options);
  return { rebuilt: true, doc_count: built.doc_count, db_path: built.db_path };
}

export async function searchL3Domain(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  repoRoot: string,
  query: string,
  limit = 8,
  options: L3IndexBridgeOptions = {},
): Promise<L3SearchResponse> {
  await ensureL3IndexFresh(globalPaths, projectId, repoRoot, options);
  const dbPath = resolveScopedL3DbPath(globalPaths, projectId, repoRoot);
  return (await runL3Python(
    globalPaths,
    ["search", "--db", dbPath, "--query", query, "--limit", String(limit)],
    options,
  )) as L3SearchResponse;
}
