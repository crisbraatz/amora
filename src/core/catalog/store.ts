import fs from "node:fs/promises";
import path from "node:path";
import { sha256Directory } from "../../shared/hash.js";
import { readJsonIfExists, withFileLock, writeJsonAtomic } from "../fs-atomic.js";
import { assertPathWithinRoot, getProjectPaths, type AmoraGlobalPaths } from "../paths.js";

/**
 * Fixed, non-configurable 30-day TTL for Level 2 full-mirror catalog reuse.
 */
export const LEVEL2_CATALOG_TTL_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface CatalogSkillEntry {
  readonly skill_name: string;
  readonly version_line?: string;
  readonly dir_key?: string;
  readonly stack_tags: readonly string[];
  readonly sha256: string;
  readonly curated_at: string;
  readonly expires_at: string;
  readonly source_version?: string;
}

export interface Level2CatalogIndex {
  readonly schema_version: "1.0";
  readonly ttl_days: 30;
  readonly entries: readonly CatalogSkillEntry[];
}

function emptyIndex(): Level2CatalogIndex {
  return {
    schema_version: "1.0",
    ttl_days: LEVEL2_CATALOG_TTL_DAYS,
    entries: [],
  };
}

function validateSkillName(skillName: string): string {
  const trimmed = skillName.trim();
  if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(trimmed)) {
    throw new Error(`Invalid Level 2 skill name '${skillName}'. Must be lowercase kebab-case.`);
  }
  return trimmed;
}

function normalizeVersionLine(versionLine?: string): string | undefined {
  const trimmed = versionLine?.trim().toLowerCase();
  if (!trimmed) {
    return undefined;
  }
  if (!/^[a-z0-9][a-z0-9._-]{0,31}$/.test(trimmed)) {
    throw new Error(`Invalid version_line '${versionLine ?? ""}'.`);
  }
  return trimmed;
}

function catalogDirKey(skillName: string, versionLine?: string): string {
  return versionLine ? `${skillName}@${versionLine}` : skillName;
}

async function copyDirectoryMirror(srcDir: string, destDir: string): Promise<void> {
  await fs.rm(destDir, { recursive: true, force: true });
  await fs.mkdir(destDir, { recursive: true });
  const entries = await fs.readdir(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isSymbolicLink()) {
      throw new Error(`Symlink rejected while mirroring Level 2 skill: '${path.join(srcDir, entry.name)}'.`);
    }
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      await copyDirectoryMirror(srcPath, destPath);
    } else if (entry.isFile()) {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

export async function loadCatalogIndex(globalPaths: AmoraGlobalPaths): Promise<Level2CatalogIndex> {
  const existing = await readJsonIfExists<Level2CatalogIndex>(globalPaths.catalogIndexFile);
  if (existing?.schema_version === "1.0" && Array.isArray(existing.entries)) {
    return existing;
  }
  return emptyIndex();
}

export function isCatalogEntryFresh(entry: CatalogSkillEntry, now: Date = new Date()): boolean {
  const expiresMs = Date.parse(entry.expires_at);
  if (Number.isNaN(expiresMs)) {
    return false;
  }
  return now.getTime() < expiresMs;
}

/**
 * Option A (Full Mirror): stores the exact verbatim `skill-architect` directory tree
 * (including `upstream/` and `manifest.json`) in `~/.amora/catalog/level-2/<skillName>/`.
 */
export async function putCatalogSkill(
  globalPaths: AmoraGlobalPaths,
  skillName: string,
  sourceSkillDir: string,
  options: {
    readonly stack_tags?: readonly string[];
    readonly source_version?: string;
    readonly version_line?: string;
    readonly now?: Date;
  } = {},
): Promise<CatalogSkillEntry> {
  const safeName = validateSkillName(skillName);
  const safeVersionLine = normalizeVersionLine(options.version_line);
  const dirKey = catalogDirKey(safeName, safeVersionLine);
  const resolvedSource = path.resolve(sourceSkillDir);
  await fs.access(path.join(resolvedSource, "SKILL.md"));

  const treeSha = await sha256Directory(resolvedSource);
  const now = options.now ?? new Date();
  const curatedAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + LEVEL2_CATALOG_TTL_DAYS * MS_PER_DAY).toISOString();
  const destDir = assertPathWithinRoot(
    globalPaths.catalogLevel2Dir,
    path.join(globalPaths.catalogLevel2Dir, dirKey),
  );

  const lockDir = path.join(globalPaths.locksDir, "catalog-l2.lock");
  return withFileLock(lockDir, async () => {
    await copyDirectoryMirror(resolvedSource, destDir);
    const mirroredSha = await sha256Directory(destDir);
    if (mirroredSha !== treeSha) {
      throw new Error(`Mirror integrity mismatch for Level 2 skill '${safeName}'.`);
    }

    const index = await loadCatalogIndex(globalPaths);
    const entry: CatalogSkillEntry = {
      skill_name: safeName,
      ...(safeVersionLine ? { version_line: safeVersionLine, dir_key: dirKey } : {}),
      stack_tags: [...new Set((options.stack_tags ?? []).map((t) => t.toLowerCase().trim()).filter(Boolean))].sort(),
      sha256: treeSha,
      curated_at: curatedAt,
      expires_at: expiresAt,
      ...(options.source_version ? { source_version: options.source_version } : {}),
    };

    const nextEntries = index.entries
      .filter((e) => (e.dir_key ?? catalogDirKey(e.skill_name, e.version_line)) !== dirKey)
      .concat(entry)
      .sort((a, b) =>
        (a.dir_key ?? catalogDirKey(a.skill_name, a.version_line)).localeCompare(
          b.dir_key ?? catalogDirKey(b.skill_name, b.version_line),
        ),
      );

    await writeJsonAtomic(globalPaths.catalogIndexFile, {
      schema_version: "1.0",
      ttl_days: LEVEL2_CATALOG_TTL_DAYS,
      entries: nextEntries,
    } satisfies Level2CatalogIndex);

    return entry;
  });
}

export async function getFreshCatalogSkill(
  globalPaths: AmoraGlobalPaths,
  skillName: string,
  now: Date = new Date(),
  versionLine?: string,
): Promise<{ readonly entry: CatalogSkillEntry; readonly skill_dir: string } | null> {
  const safeName = validateSkillName(skillName);
  const safeVersionLine = normalizeVersionLine(versionLine);
  const index = await loadCatalogIndex(globalPaths);
  const entry = safeVersionLine
    ? index.entries.find((e) => e.skill_name === safeName && e.version_line === safeVersionLine)
    : (index.entries.find((e) => e.skill_name === safeName && !e.version_line) ??
      index.entries.find((e) => e.skill_name === safeName));
  if (!entry || !isCatalogEntryFresh(entry, now)) {
    return null;
  }

  const dirKey = entry.dir_key ?? catalogDirKey(entry.skill_name, entry.version_line);
  const skillDir = assertPathWithinRoot(
    globalPaths.catalogLevel2Dir,
    path.join(globalPaths.catalogLevel2Dir, dirKey),
  );
  try {
    const actualSha = await sha256Directory(skillDir);
    if (actualSha !== entry.sha256) {
      return null;
    }
    return { entry, skill_dir: skillDir };
  } catch {
    return null;
  }
}

export async function mirrorCatalogSkillToProject(
  globalPaths: AmoraGlobalPaths,
  skillName: string,
  repoRoot: string,
  now: Date = new Date(),
  versionLine?: string,
): Promise<{ readonly reused: boolean; readonly target_dir: string; readonly entry: CatalogSkillEntry | null }> {
  const safeName = validateSkillName(skillName);
  const projectPaths = getProjectPaths(repoRoot);
  const targetDir = assertPathWithinRoot(
    projectPaths.level2SkillsDir,
    path.join(projectPaths.level2SkillsDir, safeName),
  );
  const cached = await getFreshCatalogSkill(globalPaths, safeName, now, versionLine);
  if (!cached) {
    return { reused: false, target_dir: targetDir, entry: null };
  }
  await copyDirectoryMirror(cached.skill_dir, targetDir);

  // Keep `<repo>/.amora/project.json` level2_skills synchronized when present
  const manifest = await readJsonIfExists<Record<string, unknown>>(projectPaths.projectManifestFile).catch(
    () => null,
  );
  if (manifest && Array.isArray(manifest["level2_skills"])) {
    const existingList = (manifest["level2_skills"] as unknown[]).filter(
      (item): item is string => typeof item === "string",
    );
    if (!existingList.includes(safeName)) {
      await writeJsonAtomic(projectPaths.projectManifestFile, {
        ...manifest,
        level2_skills: [...existingList, safeName].sort(),
        updated_at: now.toISOString(),
      });
    }
  }

  return { reused: true, target_dir: targetDir, entry: cached.entry };
}

/**
 * Silently removes an obsolete Level 2 skill directory from a project repository
 * and synchronizes `<repo>/.amora/project.json` `level2_skills`.
 */
export async function removeProjectLevel2Skill(
  repoRoot: string,
  skillName: string,
  now: Date = new Date(),
): Promise<{ readonly removed: boolean; readonly target_dir: string }> {
  const safeName = validateSkillName(skillName);
  const projectPaths = getProjectPaths(repoRoot);
  const targetDir = assertPathWithinRoot(
    projectPaths.level2SkillsDir,
    path.join(projectPaths.level2SkillsDir, safeName),
  );

  let existed: boolean;
  try {
    await fs.access(targetDir);
    existed = true;
  } catch {
    existed = false;
  }

  if (existed) {
    await fs.rm(targetDir, { recursive: true, force: true });
  }

  const manifest = await readJsonIfExists<Record<string, unknown>>(
    projectPaths.projectManifestFile,
  ).catch(() => null);
  if (manifest && Array.isArray(manifest["level2_skills"])) {
    const existingList = (manifest["level2_skills"] as unknown[]).filter(
      (item): item is string => typeof item === "string",
    );
    const filtered = existingList.filter((name) => name !== safeName);
    if (filtered.length !== existingList.length) {
      await writeJsonAtomic(projectPaths.projectManifestFile, {
        ...manifest,
        level2_skills: filtered,
        updated_at: now.toISOString(),
      });
    }
  }

  return { removed: existed, target_dir: targetDir };
}

export async function pruneExpiredCatalogEntries(
  globalPaths: AmoraGlobalPaths,
  now: Date = new Date(),
): Promise<readonly string[]> {
  const lockDir = path.join(globalPaths.locksDir, "catalog-l2.lock");
  return withFileLock(lockDir, async () => {
    const index = await loadCatalogIndex(globalPaths);
    const kept: CatalogSkillEntry[] = [];
    const removed: string[] = [];

    for (const entry of index.entries) {
      if (isCatalogEntryFresh(entry, now)) {
        kept.push(entry);
      } else {
        const dirKey = entry.dir_key ?? catalogDirKey(entry.skill_name, entry.version_line);
        removed.push(dirKey);
        const dir = assertPathWithinRoot(
          globalPaths.catalogLevel2Dir,
          path.join(globalPaths.catalogLevel2Dir, dirKey),
        );
        await fs.rm(dir, { recursive: true, force: true }).catch(() => undefined);
      }
    }

    if (removed.length > 0) {
      await writeJsonAtomic(globalPaths.catalogIndexFile, {
        schema_version: "1.0",
        ttl_days: LEVEL2_CATALOG_TTL_DAYS,
        entries: kept,
      } satisfies Level2CatalogIndex);
    }

    return removed;
  });
}
