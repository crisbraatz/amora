import process from "node:process";
import { compareSemVer, isStableSemVer, parseSemVer } from "../shared/semver.js";
import { readJsonIfExists, writeJsonAtomic } from "./fs-atomic.js";
import type { AmoraGlobalPaths } from "./paths.js";

export const DEFAULT_RELEASE_BASE_URL =
  "https://github.com/crisbraatz/amora/releases/latest/download";

export interface UpdateCheckCache {
  readonly schema_version: "1.0";
  readonly last_checked_day: string;
  readonly checked_at: string;
  readonly current_version: string;
  readonly latest_version: string | null;
  readonly update_available: boolean;
  readonly status: "up_to_date" | "update_available" | "offline_or_failed";
  readonly error?: string;
}

export interface UpdateCheckResult {
  readonly status: "up_to_date" | "update_available" | "offline_or_failed" | "skipped_disabled";
  readonly from_cache: boolean;
  readonly current_version: string;
  readonly latest_version: string | null;
  readonly update_available: boolean;
  readonly checked_at: string;
  readonly message: string;
}

export interface ReleaseManifestSnippet {
  readonly version?: unknown;
}

export interface RunDailyUpdateCheckOptions {
  readonly currentVersion: string;
  readonly now?: Date;
  readonly force?: boolean;
  readonly timeoutMs?: number;
  readonly env?: NodeJS.ProcessEnv;
  readonly fetchImpl?: typeof fetch;
}

export function getUtcCalendarDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function resolveManifestUrl(env: NodeJS.ProcessEnv): string {
  const baseRaw = env["AMORA_RELEASE_BASE_URL"]?.trim() ?? DEFAULT_RELEASE_BASE_URL;
  const normalizedBase = baseRaw.replace(/\/+$/, "");
  if (normalizedBase.endsWith(".json")) {
    return normalizedBase;
  }
  return `${normalizedBase}/release-manifest.json`;
}

export async function runDailyUpdateCheck(
  globalPaths: AmoraGlobalPaths,
  options: RunDailyUpdateCheckOptions,
): Promise<UpdateCheckResult> {
  const now = options.now ?? new Date();
  const env = options.env ?? process.env;
  const nowIso = now.toISOString();
  const today = getUtcCalendarDay(now);

  if (env["AMORA_DISABLE_UPDATE_CHECK"] === "1" && !options.force) {
    return {
      status: "skipped_disabled",
      from_cache: false,
      current_version: options.currentVersion,
      latest_version: null,
      update_available: false,
      checked_at: nowIso,
      message: "Daily update check is disabled via AMORA_DISABLE_UPDATE_CHECK.",
    };
  }

  if (!options.force) {
    const cached = await readJsonIfExists<Partial<UpdateCheckCache>>(
      globalPaths.updateCheckFile,
    ).catch(() => null);
    if (
      cached?.schema_version === "1.0" &&
      cached.last_checked_day === today &&
      cached.current_version === options.currentVersion &&
      cached.status !== undefined &&
      cached.checked_at !== undefined &&
      cached.update_available !== undefined
    ) {
      return {
        status: cached.status,
        from_cache: true,
        current_version: cached.current_version,
        latest_version: cached.latest_version ?? null,
        update_available: cached.update_available,
        checked_at: cached.checked_at,
        message: cached.update_available
          ? `Update available: ${cached.current_version} -> ${cached.latest_version ?? "unknown"}.`
          : cached.status === "offline_or_failed"
            ? "Remote update check failed earlier today (offline fail-open)."
            : `Amora ${cached.current_version} is up to date.`,
      };
    }
  }

  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? 2_000;
  const url = resolveManifestUrl(env);
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchFn(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${String(response.status)}`);
    }
    const payload = (await response.json()) as ReleaseManifestSnippet;
    const latestRaw = typeof payload.version === "string" ? payload.version.trim() : "";
    const parsedLatest = parseSemVer(latestRaw);
    const parsedCurrent = parseSemVer(options.currentVersion);
    if (!parsedLatest || !parsedCurrent) {
      throw new Error(`Invalid semantic version in release manifest: '${latestRaw}'.`);
    }
    if (!isStableSemVer(latestRaw)) {
      throw new Error(`Rejected pre-release version '${latestRaw}' under Amora LTS/STS-only policy.`);
    }

    const updateAvailable = compareSemVer(parsedLatest, parsedCurrent) > 0;
    const status = updateAvailable ? "update_available" : "up_to_date";
    const cacheEntry: UpdateCheckCache = {
      schema_version: "1.0",
      last_checked_day: today,
      checked_at: nowIso,
      current_version: options.currentVersion,
      latest_version: latestRaw,
      update_available: updateAvailable,
      status,
    };
    await writeJsonAtomic(globalPaths.updateCheckFile, cacheEntry).catch(() => undefined);

    return {
      status,
      from_cache: false,
      current_version: options.currentVersion,
      latest_version: latestRaw,
      update_available: updateAvailable,
      checked_at: nowIso,
      message: updateAvailable
        ? `Update available: ${options.currentVersion} -> ${latestRaw}.`
        : `Amora ${options.currentVersion} is up to date.`,
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    // Do NOT cache transient offline/network failures for the full UTC day so reconnecting works immediately
    return {
      status: "offline_or_failed",
      from_cache: false,
      current_version: options.currentVersion,
      latest_version: null,
      update_available: false,
      checked_at: nowIso,
      message: `Update check skipped (offline or unreachable: ${errorMessage}).`,
    };
  } finally {
    clearTimeout(timer);
  }
}
