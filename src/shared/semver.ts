import type { SemVer } from "./types.js";

const SEMVER_RE =
  /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

const PRERELEASE_KEYWORD_RE = /\b(alpha|beta|rc|preview|canary|next|nightly|dev|snapshot)\b/i;

export function parseSemVer(input: string): SemVer | null {
  const trimmed = input.trim();
  const match = SEMVER_RE.exec(trimmed);
  if (!match) {
    return null;
  }
  const majorStr = match[1];
  const minorStr = match[2];
  const patchStr = match[3];
  if (majorStr === undefined || minorStr === undefined || patchStr === undefined) {
    return null;
  }
  return {
    major: Number(majorStr),
    minor: Number(minorStr),
    patch: Number(patchStr),
    prerelease: match[4] ?? null,
    build: match[5] ?? null,
    raw: trimmed,
  };
}

export function isStableSemVer(input: string): boolean {
  const parsed = parseSemVer(input);
  if (parsed === null) {
    return false;
  }
  if (parsed.prerelease !== null) {
    return false;
  }
  return !PRERELEASE_KEYWORD_RE.test(parsed.raw);
}

export function assertStableSemVer(input: string, label = "version"): SemVer {
  const parsed = parseSemVer(input);
  if (parsed === null) {
    throw new Error(`Invalid semantic ${label}: '${input}'.`);
  }
  if (parsed.prerelease !== null || PRERELEASE_KEYWORD_RE.test(parsed.raw)) {
    throw new Error(
      `Pre-release ${label} '${input}' is prohibited by Amora policy; only stable LTS/STS releases are permitted.`,
    );
  }
  return parsed;
}

export function compareSemVer(a: SemVer, b: SemVer): -1 | 0 | 1 {
  if (a.major !== b.major) {
    return a.major < b.major ? -1 : 1;
  }
  if (a.minor !== b.minor) {
    return a.minor < b.minor ? -1 : 1;
  }
  if (a.patch !== b.patch) {
    return a.patch < b.patch ? -1 : 1;
  }
  if (a.prerelease === b.prerelease) {
    return 0;
  }
  if (a.prerelease === null) {
    return 1;
  }
  if (b.prerelease === null) {
    return -1;
  }
  return a.prerelease < b.prerelease ? -1 : 1;
}

export function isAtLeastVersion(actual: string, minimum: string): boolean {
  const parsedActual = parseSemVer(actual);
  const parsedMinimum = parseSemVer(minimum);
  if (parsedActual === null || parsedMinimum === null) {
    return false;
  }
  return compareSemVer(parsedActual, parsedMinimum) >= 0;
}

export function formatSemVer(v: SemVer): string {
  const base = `${String(v.major)}.${String(v.minor)}.${String(v.patch)}`;
  const pre = v.prerelease !== null ? `-${v.prerelease}` : "";
  const build = v.build !== null ? `+${v.build}` : "";
  return `${base}${pre}${build}`;
}
