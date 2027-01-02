import { execFileSync } from "node:child_process";
import process from "node:process";

export interface DetectOsLocaleOptions {
  readonly env?: NodeJS.ProcessEnv;
  readonly platform?: NodeJS.Platform;
  readonly intlLocale?: string;
  readonly macAppleLocale?: () => string | null;
}

/**
 * Normalizes POSIX / macOS / BCP-47 locale identifiers (e.g. `pt_BR.UTF-8`,
 * `es_ES@euro`, `en-US`) into a clean BCP-47 tag (`pt-BR`, `es-ES`, `en-US`).
 * Returns `null` for non-language sentinel locales such as `C` or `POSIX`.
 */
export function normalizeLocaleTag(raw: string | undefined | null): string | null {
  if (!raw) {
    return null;
  }
  const stripped = raw
    .trim()
    .split(".")[0]
    ?.split("@")[0]
    ?.trim();
  if (!stripped) {
    return null;
  }
  const upper = stripped.toUpperCase();
  if (upper === "C" || upper === "POSIX") {
    return null;
  }

  const parts = stripped.replace(/_/g, "-").split("-").filter(Boolean);
  if (parts.length === 0) {
    return null;
  }
  const lang = parts[0]?.toLowerCase() ?? "";
  if (!/^[a-z]{2,3}$/.test(lang)) {
    return null;
  }
  if (parts.length === 1) {
    return lang;
  }
  const second = parts[1] ?? "";
  if (/^[a-zA-Z]{2}$/.test(second)) {
    return `${lang}-${second.toUpperCase()}`;
  }
  if (/^[a-zA-Z]{4}$/.test(second)) {
    const script = `${second.slice(0, 1).toUpperCase()}${second.slice(1).toLowerCase()}`;
    const region = parts[2] && /^[a-zA-Z]{2}$/.test(parts[2]) ? `-${parts[2].toUpperCase()}` : "";
    return `${lang}-${script}${region}`;
  }
  return lang;
}

function readMacAppleLocaleDefault(): string | null {
  try {
    const out = execFileSync("defaults", ["read", "-g", "AppleLocale"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 1500,
    }).trim();
    return out || null;
  } catch {
    return null;
  }
}

/**
 * Deterministically detects the operating system conversation locale across
 * macOS, Linux, and Windows with zero external dependencies.
 *
 * Precedence:
 * 1. Explicit POSIX locale env vars (`LC_ALL`, `LC_MESSAGES`, `LANG`) when not `C`/`POSIX`
 * 2. macOS `AppleLocale` user defaults (when running on darwin without explicit env override)
 * 3. `Intl.DateTimeFormat().resolvedOptions().locale` (native V8/ICU OS locale on all platforms)
 * 4. Fallback `"en-US"`
 */
export function detectOsLocale(options: DetectOsLocaleOptions = {}): string {
  const env = options.env ?? process.env;
  const platform = options.platform ?? process.platform;

  for (const key of ["LC_ALL", "LC_MESSAGES", "LANG"] as const) {
    const normalized = normalizeLocaleTag(env[key]);
    if (normalized) {
      return normalized;
    }
  }

  if (platform === "darwin") {
    const appleRaw = options.macAppleLocale ? options.macAppleLocale() : readMacAppleLocaleDefault();
    const normalizedApple = normalizeLocaleTag(appleRaw);
    if (normalizedApple) {
      return normalizedApple;
    }
  }

  try {
    const rawIntl = options.intlLocale ?? Intl.DateTimeFormat().resolvedOptions().locale;
    const normalizedIntl = normalizeLocaleTag(rawIntl);
    if (normalizedIntl) {
      return normalizedIntl;
    }
  } catch {
    // Fall through to en-US
  }

  return "en-US";
}
