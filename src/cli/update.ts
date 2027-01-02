import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { promisify } from "node:util";
import { reconcileAdapters, type ReconcileAdaptersOptions } from "../core/adapters/linker.js";
import {
  checkEnvironment,
  REQUIRED_SKILLSPECTOR_VERSION,
  type CheckEnvironmentOptions,
} from "../core/env-check.js";
import { writeFileAtomic, writeJsonAtomic } from "../core/fs-atomic.js";
import type { AmoraGlobalPaths } from "../core/paths.js";
import { listOpenSessions } from "../core/session/store.js";
import {
  DEFAULT_RELEASE_BASE_URL,
  runDailyUpdateCheck,
} from "../core/update-check.js";
import { isStableSemVer } from "../shared/semver.js";

const execFileAsync = promisify(execFile);
const FETCH_TIMEOUT_MS = 30_000;

export interface UpdateCommandOptions {
  readonly currentVersion: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly fetchImpl?: typeof fetch;
  readonly envCheckOptions?: CheckEnvironmentOptions;
  readonly adapterOptions?: ReconcileAdaptersOptions;
}

export interface BlockingSessionSummary {
  readonly slug: string;
  readonly command: string;
  readonly state: string;
}

export interface UpdateResult {
  readonly status: "blocked_by_sessions" | "up_to_date" | "updated" | "error";
  readonly currentVersion: string;
  readonly targetVersion: string | null;
  readonly openSessions: readonly BlockingSessionSummary[];
  readonly sharedOutdatedTools: readonly { readonly name: string; readonly message: string }[];
  readonly message: string;
}

interface ReleaseManifestPayload {
  readonly version?: string;
  readonly artifacts?: Readonly<
    Record<
      string,
      {
        readonly url?: string;
        readonly sha256?: string;
      }
    >
  >;
}

function getPlatformArtifactKey(platform: NodeJS.Platform): string {
  return platform === "win32" ? "windows" : "posix";
}

function resolveManifestUrl(env: NodeJS.ProcessEnv): string {
  const baseRaw = env["AMORA_RELEASE_BASE_URL"]?.trim() ?? DEFAULT_RELEASE_BASE_URL;
  const normalizedBase = baseRaw.replace(/\/+$/, "");
  return normalizedBase.endsWith(".json")
    ? normalizedBase
    : `${normalizedBase}/release-manifest.json`;
}

async function fetchWithTimeout(
  fetchFn: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs = FETCH_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  try {
    return await fetchFn(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function pathExists(target: string): Promise<boolean> {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

async function swapReleaseTreeWithRollback(
  extractDir: string,
  globalPaths: AmoraGlobalPaths,
): Promise<void> {
  const backupDir = await fs.mkdtemp(path.join(os.tmpdir(), "amora-update-backup-"));
  const targets: readonly { readonly src: string; readonly dst: string; readonly key: string }[] = [
    { src: path.join(extractDir, "runtime"), dst: path.join(globalPaths.root, "runtime"), key: "runtime" },
    { src: path.join(extractDir, "engine"), dst: path.join(globalPaths.root, "engine"), key: "engine" },
    { src: path.join(extractDir, "commands"), dst: path.join(globalPaths.root, "commands"), key: "commands" },
    { src: path.join(extractDir, "skills", "level-1"), dst: globalPaths.level1SkillsDir, key: "level-1" },
  ];

  for (const item of targets) {
    if (!(await pathExists(item.src))) {
      await fs.rm(backupDir, { recursive: true, force: true }).catch(() => undefined);
      throw new Error(`Release archive is missing required directory '${item.key}'.`);
    }
  }

  const swapped: { readonly dst: string; readonly backup: string | null }[] = [];
  try {
    await fs.mkdir(path.dirname(globalPaths.level1SkillsDir), { recursive: true });
    for (const item of targets) {
      const hadExisting = await pathExists(item.dst);
      const backupTarget = path.join(backupDir, item.key);
      if (hadExisting) {
        await fs.cp(item.dst, backupTarget, { recursive: true });
      }
      const stagingDst = `${item.dst}.new-${String(process.pid)}`;
      await fs.rm(stagingDst, { recursive: true, force: true });
      await fs.cp(item.src, stagingDst, { recursive: true });
      await fs.rm(item.dst, { recursive: true, force: true });
      await fs.rename(stagingDst, item.dst);
      swapped.push({ dst: item.dst, backup: hadExisting ? backupTarget : null });
    }

    const srcLicense = path.join(extractDir, "LICENSE");
    if (await pathExists(srcLicense)) {
      await fs.copyFile(srcLicense, path.join(globalPaths.root, "LICENSE"));
    }
  } catch (err) {
    for (const entry of swapped.reverse()) {
      await fs.rm(entry.dst, { recursive: true, force: true }).catch(() => undefined);
      if (entry.backup) {
        await fs.cp(entry.backup, entry.dst, { recursive: true }).catch(() => undefined);
      }
    }
    throw err;
  } finally {
    await fs.rm(backupDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

export async function executeAmoraUpdate(
  globalPaths: AmoraGlobalPaths,
  options: UpdateCommandOptions,
): Promise<UpdateResult> {
  const env = options.env ?? process.env;
  const openSessions = await listOpenSessions(globalPaths);
  if (openSessions.length > 0) {
    return {
      status: "blocked_by_sessions",
      currentVersion: options.currentVersion,
      targetVersion: null,
      openSessions: openSessions.map((s) => ({
        slug: s.slug,
        command: `/amora-${s.command}`,
        state: s.state,
      })),
      sharedOutdatedTools: [],
      message: `Update blocked: ${String(openSessions.length)} open Amora session(s) active. Finish or discard them with /amora-session first.`,
    };
  }

  const envReport = await checkEnvironment(options.envCheckOptions);
  const sharedOutdatedTools = [
    envReport.tools.git,
    envReport.tools.node,
    envReport.tools.python,
  ]
    .filter((tool) => !tool.ok)
    .map((tool) => ({ name: tool.name, message: tool.message }));

  const check = await runDailyUpdateCheck(globalPaths, {
    currentVersion: options.currentVersion,
    force: true,
    env,
    ...(options.fetchImpl !== undefined ? { fetchImpl: options.fetchImpl } : {}),
  });

  if (check.status === "offline_or_failed") {
    return {
      status: "error",
      currentVersion: options.currentVersion,
      targetVersion: null,
      openSessions: [],
      sharedOutdatedTools,
      message: `Update failed: ${check.message}`,
    };
  }

  if (!check.update_available || !check.latest_version) {
    await reconcileAdapters(globalPaths, options.adapterOptions);
    return {
      status: "up_to_date",
      currentVersion: options.currentVersion,
      targetVersion: options.currentVersion,
      openSessions: [],
      sharedOutdatedTools,
      message: `Amora v${options.currentVersion} is already up to date. AI adapters reconciled.`,
    };
  }

  if (!isStableSemVer(check.latest_version)) {
    return {
      status: "error",
      currentVersion: options.currentVersion,
      targetVersion: check.latest_version,
      openSessions: [],
      sharedOutdatedTools,
      message: `Update aborted: candidate version '${check.latest_version}' violates Amora's stable LTS/STS-only policy.`,
    };
  }

  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const manifestUrl = resolveManifestUrl(env);
  const manifestRes = await fetchWithTimeout(fetchFn, manifestUrl, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (!manifestRes.ok) {
    return {
      status: "error",
      currentVersion: options.currentVersion,
      targetVersion: check.latest_version,
      openSessions: [],
      sharedOutdatedTools,
      message: `Update failed: could not download release manifest (HTTP ${String(manifestRes.status)}).`,
    };
  }

  const manifest = (await manifestRes.json()) as ReleaseManifestPayload;
  if (manifest.version && manifest.version !== check.latest_version) {
    return {
      status: "error",
      currentVersion: options.currentVersion,
      targetVersion: check.latest_version,
      openSessions: [],
      sharedOutdatedTools,
      message: `Update aborted: manifest version '${manifest.version}' does not match expected '${check.latest_version}'.`,
    };
  }

  const platformKey = getPlatformArtifactKey(options.adapterOptions?.platform ?? process.platform);
  const artifact = manifest.artifacts?.[platformKey];

  if (!artifact?.url || !artifact.sha256) {
    return {
      status: "error",
      currentVersion: options.currentVersion,
      targetVersion: check.latest_version,
      openSessions: [],
      sharedOutdatedTools,
      message: `Update aborted: release manifest for v${check.latest_version} is missing a verified '${platformKey}' artifact URL or SHA-256 digest.`,
    };
  }

  const archiveRes = await fetchWithTimeout(fetchFn, artifact.url, { method: "GET" }, 60_000);
  if (!archiveRes.ok) {
    return {
      status: "error",
      currentVersion: options.currentVersion,
      targetVersion: check.latest_version,
      openSessions: [],
      sharedOutdatedTools,
      message: `Update failed: could not download release archive (HTTP ${String(archiveRes.status)}).`,
    };
  }
  const bytes = Buffer.from(await archiveRes.arrayBuffer());
  const actualSha = createHash("sha256").update(bytes).digest("hex");
  if (actualSha !== artifact.sha256.toLowerCase()) {
    return {
      status: "error",
      currentVersion: options.currentVersion,
      targetVersion: check.latest_version,
      openSessions: [],
      sharedOutdatedTools,
      message: `Update aborted: SHA-256 verification failed for release archive (expected ${artifact.sha256}, got ${actualSha}).`,
    };
  }

  const stagingPath = path.join(globalPaths.cacheDir, `release-${check.latest_version}.pkg`);
  await writeFileAtomic(stagingPath, bytes);

  const isGzip = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  const isZip = bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b;
  if ((platformKey === "posix" && !isGzip) || (platformKey === "windows" && !isZip)) {
    await fs.rm(stagingPath, { force: true }).catch(() => undefined);
    return {
      status: "error",
      currentVersion: options.currentVersion,
      targetVersion: check.latest_version,
      openSessions: [],
      sharedOutdatedTools,
      message: `Update aborted: downloaded '${platformKey}' artifact is not a valid ${platformKey === "posix" ? ".tar.gz" : ".zip"} release archive.`,
    };
  }

  const extractDir = await fs.mkdtemp(path.join(os.tmpdir(), "amora-update-extract-"));
  try {
    if (isGzip) {
      await execFileAsync("tar", ["-xzf", path.basename(stagingPath), "-C", extractDir], {
        cwd: path.dirname(stagingPath),
        shell: false,
        windowsHide: true,
      });
    } else {
      if (!envReport.tools.python.ok || !envReport.tools.python.command) {
        throw new Error("A verified Python 3 runtime is required to extract Windows release archives.");
      }
      const safeZipScript = [
        "import os, sys, zipfile",
        "dest = os.path.realpath(sys.argv[2])",
        "with zipfile.ZipFile(sys.argv[1]) as zf:",
        "    for info in zf.infolist():",
        "        target = os.path.realpath(os.path.join(dest, info.filename))",
        "        if not (target == dest or target.startswith(dest + os.sep)):",
        "            raise ValueError(f'Unsafe zip path: {info.filename}')",
        "    zf.extractall(dest)",
      ].join("\n");
      await execFileAsync(
        envReport.tools.python.command,
        [...envReport.tools.python.argsPrefix, "-c", safeZipScript, stagingPath, extractDir],
        { shell: false, windowsHide: true },
      );
    }

    await swapReleaseTreeWithRollback(extractDir, globalPaths);
  } catch (err) {
    await fs.rm(stagingPath, { force: true }).catch(() => undefined);
    return {
      status: "error",
      currentVersion: options.currentVersion,
      targetVersion: check.latest_version,
      openSessions: [],
      sharedOutdatedTools,
      message: `Update failed and rolled back cleanly: ${err instanceof Error ? err.message : String(err)}`,
    };
  } finally {
    await fs.rm(extractDir, { recursive: true, force: true }).catch(() => undefined);
  }

  await writeJsonAtomic(globalPaths.manifestFile, {
    schema_version: "1.0",
    version: check.latest_version,
    updated_at: new Date().toISOString(),
    artifact_sha256: actualSha,
  });
  await fs.rm(stagingPath, { force: true }).catch(() => undefined);

  await reconcileAdapters(globalPaths, options.adapterOptions);

  if (!envReport.tools.skillspector.ok && envReport.tools.uv.ok && !options.envCheckOptions?.runner) {
    try {
      await execFileAsync(
        "uv",
        ["tool", "install", "--force", "--python", "3.13", `skillspector==${REQUIRED_SKILLSPECTOR_VERSION}`],
        { shell: false, windowsHide: true, timeout: 120_000 },
      );
    } catch {
      // Non-fatal; Doctor will report if SkillSpector still needs attention
    }
  }

  return {
    status: "updated",
    currentVersion: options.currentVersion,
    targetVersion: check.latest_version,
    openSessions: [],
    sharedOutdatedTools,
    message: `Updated Amora from v${options.currentVersion} to v${check.latest_version}. Open a new terminal to use the updated version.`,
  };
}
