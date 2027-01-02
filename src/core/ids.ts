import { randomBytes } from "node:crypto";

const CROCKFORD_ALPHABET = "0123456789abcdefghjkmnpqrstvwxyz";
const SHORT_ID_ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";

/**
 * Generate a collision-resistant, non-sequential short ID (default 4 chars, e.g. 'k7m2')
 * used as filename prefixes in .amora/backlog/, Level 3 features/, and ADRs to eliminate
 * parallel merge conflicts.
 */
export function generateShortId(length = 4): string {
  if (!Number.isInteger(length) || length < 4 || length > 16) {
    throw new RangeError(`Short ID length must be an integer between 4 and 16 (got ${String(length)}).`);
  }
  const bytes = randomBytes(length * 2);
  let result = "";
  let idx = 0;
  const maxValid = Math.floor(256 / SHORT_ID_ALPHABET.length) * SHORT_ID_ALPHABET.length;

  while (result.length < length) {
    const byte = bytes[idx];
    idx += 1;
    if (byte === undefined) {
      const extra = randomBytes(length);
      for (const b of extra) {
        if (b < maxValid && result.length < length) {
          const ch = SHORT_ID_ALPHABET[b % SHORT_ID_ALPHABET.length];
          if (ch !== undefined) {
            result += ch;
          }
        }
      }
      continue;
    }
    if (byte < maxValid) {
      const ch = SHORT_ID_ALPHABET[byte % SHORT_ID_ALPHABET.length];
      if (ch !== undefined) {
        result += ch;
      }
    }
  }
  return result;
}

/**
 * Generate a time-sortable, lowercase session ID (timestamp prefix + random suffix).
 */
export function generateSessionId(nowMs: number = Date.now()): string {
  let time = Math.max(0, Math.floor(nowMs));
  let timePart = "";
  for (let i = 0; i < 10; i += 1) {
    const ch = CROCKFORD_ALPHABET[time % 32];
    timePart = `${ch ?? "0"}${timePart}`;
    time = Math.floor(time / 32);
  }
  const randBytes = randomBytes(8);
  let randPart = "";
  for (const byte of randBytes) {
    const ch = CROCKFORD_ALPHABET[byte % 32];
    randPart += ch ?? "0";
  }
  return `sess-${timePart}-${randPart}`;
}

export function generateClaimToken(): string {
  return randomBytes(16).toString("hex");
}

export function toSlug(input: string, maxLength = 48): string {
  const normalized = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
  return normalized || "item";
}
