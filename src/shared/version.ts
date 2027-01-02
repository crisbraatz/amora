import { readFileSync } from "node:fs";
import path from "node:path";

let cachedVersion: string | null = null;

export function getAmoraVersion(): string {
  if (cachedVersion !== null) {
    return cachedVersion;
  }
  const candidates = [
    path.resolve(import.meta.dirname, "../../../package.json"),
    path.resolve(import.meta.dirname, "../../package.json"),
  ];
  for (const candidate of candidates) {
    try {
      const raw = readFileSync(candidate, "utf8");
      const parsed = JSON.parse(raw) as { version?: unknown };
      if (typeof parsed.version === "string" && parsed.version.trim()) {
        cachedVersion = parsed.version.trim();
        return cachedVersion;
      }
    } catch {
      // Try next candidate
    }
  }
  cachedVersion = "0.1.0";
  return cachedVersion;
}
