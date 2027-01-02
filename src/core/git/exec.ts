import { execFile } from "node:child_process";
import process from "node:process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface GitCommandResult {
  readonly stdout: string;
  readonly stderr: string;
}

export class GitExecError extends Error {
  public readonly args: readonly string[];
  public readonly stdout: string;
  public readonly stderr: string;
  public readonly exitCode: number | null;

  public constructor(
    message: string,
    args: readonly string[],
    stdout: string,
    stderr: string,
    exitCode: number | null,
    cause?: unknown,
  ) {
    super(message, cause !== undefined ? { cause } : undefined);
    this.name = "GitExecError";
    this.args = args;
    this.stdout = stdout;
    this.stderr = stderr;
    this.exitCode = exitCode;
  }
}

export async function execGit(
  cwd: string,
  args: readonly string[],
  timeoutMs = 30_000,
): Promise<GitCommandResult> {
  try {
    const { stdout, stderr } = await execFileAsync("git", [...args], {
      cwd,
      shell: false,
      timeout: timeoutMs,
      windowsHide: true,
      maxBuffer: 8 * 1024 * 1024,
      env: {
        ...process.env,
        GIT_TERMINAL_PROMPT: "0",
        LC_ALL: "C",
      },
    });
    return { stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (err) {
    const e = err as { stdout?: string; stderr?: string; code?: number | string; message?: string };
    const stdout = typeof e.stdout === "string" ? e.stdout.trim() : "";
    const stderr = typeof e.stderr === "string" ? e.stderr.trim() : "";
    const exitCode = typeof e.code === "number" ? e.code : null;
    throw new GitExecError(
      `git ${args.join(" ")} failed${stderr ? `: ${stderr}` : ""}`,
      args,
      stdout,
      stderr,
      exitCode,
      err,
    );
  }
}

export async function isGitRepository(dir: string): Promise<boolean> {
  try {
    const res = await execGit(dir, ["rev-parse", "--is-inside-work-tree"]);
    return res.stdout === "true";
  } catch {
    return false;
  }
}

export async function getGitTopLevel(dir: string): Promise<string> {
  const res = await execGit(dir, ["rev-parse", "--show-toplevel"]);
  return res.stdout;
}

export async function getCurrentBranch(repoRoot: string): Promise<string | null> {
  try {
    const res = await execGit(repoRoot, ["symbolic-ref", "--short", "HEAD"]);
    return res.stdout || null;
  } catch {
    return null;
  }
}

export async function hasUncommittedChanges(repoRoot: string): Promise<boolean> {
  const res = await execGit(repoRoot, ["status", "--porcelain"]);
  return res.stdout.length > 0;
}

export async function branchExists(repoRoot: string, branchName: string): Promise<boolean> {
  try {
    await execGit(repoRoot, ["show-ref", "--verify", "--quiet", `refs/heads/${branchName}`]);
    return true;
  } catch {
    return false;
  }
}

export async function hasRemote(repoRoot: string, remoteName = "origin"): Promise<boolean> {
  try {
    const res = await execGit(repoRoot, ["remote"]);
    return res.stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .includes(remoteName);
  } catch {
    return false;
  }
}
