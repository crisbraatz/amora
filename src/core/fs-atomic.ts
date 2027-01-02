import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const RENAME_RETRY_CODES = new Set(["EPERM", "EBUSY", "EACCES"]);
const DEFAULT_LOCK_TIMEOUT_MS = 10_000;
const DEFAULT_STALE_LOCK_MS = 60_000;
const LOCK_POLL_MS = 25;

export interface LockOptions {
  readonly timeoutMs?: number;
  readonly staleAfterMs?: number;
}

function getErrnoCode(err: unknown): string | undefined {
  if (typeof err === "object" && err !== null && "code" in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

async function sleep(ms: number): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function renameWithWindowsRetry(tempPath: string, targetPath: string): Promise<void> {
  const maxAttempts = process.platform === "win32" ? 5 : 1;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await fs.rename(tempPath, targetPath);
      return;
    } catch (err) {
      const code = getErrnoCode(err);
      if (attempt < maxAttempts && code !== undefined && RENAME_RETRY_CODES.has(code)) {
        await sleep(attempt * 30);
        continue;
      }
      throw err;
    }
  }
}

/**
 * Crash-safe POSIX/Windows atomic file write:
 * 1. Create unique temp file in the SAME directory (same filesystem/mount).
 * 2. Write payload and flush via fsync.
 * 3. Atomically swap into place via rename.
 */
export async function writeFileAtomic(targetPath: string, content: string | Buffer): Promise<void> {
  const resolved = path.resolve(targetPath);
  const dir = path.dirname(resolved);
  await fs.mkdir(dir, { recursive: true });

  const suffix = randomBytes(6).toString("hex");
  const tempPath = path.join(dir, `.${path.basename(resolved)}.${String(process.pid)}.${suffix}.tmp`);
  let handle: fs.FileHandle | undefined;
  try {
    handle = await fs.open(tempPath, "wx", 0o600);
    await handle.writeFile(content);
    await handle.sync();
    await handle.close();
    handle = undefined;
    await renameWithWindowsRetry(tempPath, resolved);
  } catch (err) {
    if (handle !== undefined) {
      await handle.close().catch(() => undefined);
    }
    await fs.rm(tempPath, { force: true }).catch(() => undefined);
    throw err;
  }
}

export async function writeJsonAtomic(targetPath: string, value: unknown): Promise<void> {
  const serialized = `${JSON.stringify(value, null, 2)}\n`;
  await writeFileAtomic(targetPath, serialized);
}

export async function readJsonIfExists<T>(targetPath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(targetPath, "utf8");
    return JSON.parse(raw) as T;
  } catch (err) {
    if (getErrnoCode(err) === "ENOENT") {
      return null;
    }
    throw err;
  }
}

interface LockMetadata {
  readonly pid: number;
  readonly acquired_at: string;
}

async function isLockStale(lockDir: string, staleAfterMs: number): Promise<boolean> {
  const metaPath = path.join(lockDir, "owner.json");
  try {
    const raw = await fs.readFile(metaPath, "utf8");
    const parsed = JSON.parse(raw) as Partial<LockMetadata>;
    if (typeof parsed.acquired_at === "string") {
      const acquiredMs = Date.parse(parsed.acquired_at);
      if (!Number.isNaN(acquiredMs) && Date.now() - acquiredMs > staleAfterMs) {
        return true;
      }
    }
    return false;
  } catch {
    try {
      const stat = await fs.stat(lockDir);
      return Date.now() - stat.mtimeMs > staleAfterMs;
    } catch {
      return false;
    }
  }
}

/**
 * Cross-platform exclusive lock using atomic mkdir (lockdir) with stale-lock recovery.
 */
export async function withFileLock<T>(
  lockDir: string,
  fn: () => Promise<T>,
  options: LockOptions = {},
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_LOCK_TIMEOUT_MS;
  const staleAfterMs = options.staleAfterMs ?? DEFAULT_STALE_LOCK_MS;
  const resolvedLockDir = path.resolve(lockDir);
  await fs.mkdir(path.dirname(resolvedLockDir), { recursive: true });

  const deadline = Date.now() + timeoutMs;
  let acquired = false;

  while (!acquired) {
    try {
      await fs.mkdir(resolvedLockDir);
      acquired = true;
    } catch (err) {
      if (getErrnoCode(err) !== "EEXIST") {
        throw err;
      }
      if (await isLockStale(resolvedLockDir, staleAfterMs)) {
        await fs.rm(resolvedLockDir, { recursive: true, force: true }).catch(() => undefined);
        continue;
      }
      if (Date.now() >= deadline) {
        throw new Error(`Timed out after ${String(timeoutMs)}ms waiting for lock '${resolvedLockDir}'.`, {
          cause: err,
        });
      }
      await sleep(LOCK_POLL_MS);
    }
  }

  try {
    const metadata: LockMetadata = {
      pid: process.pid,
      acquired_at: new Date().toISOString(),
    };
    await fs
      .writeFile(path.join(resolvedLockDir, "owner.json"), `${JSON.stringify(metadata)}\n`, "utf8")
      .catch(() => undefined);
    return await fn();
  } finally {
    await fs.rm(resolvedLockDir, { recursive: true, force: true }).catch(() => undefined);
  }
}
