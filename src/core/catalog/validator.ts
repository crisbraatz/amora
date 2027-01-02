import type { Dirent } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import type { ProjectManifest } from "../../shared/types.js";
import { readJsonIfExists } from "../fs-atomic.js";
import { getProjectPaths } from "../paths.js";
import { validateProjectTestTiersFile } from "../test-tiers/planner.js";

export interface ProjectPurityViolation {
  readonly code:
    | "LEVEL1_IN_REPO"
    | "EPHEMERAL_STATE_IN_REPO"
    | "SQLITE_IN_REPO"
    | "SYMLINK_IN_AMORA"
    | "INVALID_MANIFEST"
    | "INVALID_TEST_TIERS"
    | "INCOMPLETE_L2_SKILL";
  readonly path: string;
  readonly message: string;
}

export interface ProjectPurityReport {
  readonly ok: boolean;
  readonly repo_root: string;
  readonly violations: readonly ProjectPurityViolation[];
}

const FORBIDDEN_DIRS = new Set(["level-1", "sessions", "worktrees", "cache", ".locks"]);
const FORBIDDEN_FILES = new Set(["checkpoints.jsonl", "handoff.md", "session.json", "plan.json"]);

async function walkAmoraTree(
  currentDir: string,
  amoraRoot: string,
  violations: ProjectPurityViolation[],
): Promise<void> {
  let entries;
  try {
    entries = await fs.readdir(currentDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    const relPath = path.relative(amoraRoot, fullPath).replace(/\\/g, "/");

    if (entry.isSymbolicLink()) {
      violations.push({
        code: "SYMLINK_IN_AMORA",
        path: relPath,
        message: "Symlinks are forbidden inside <repo>/.amora/.",
      });
      continue;
    }

    if (entry.isDirectory()) {
      if (relPath === "skills/level-1" || relPath === "level-1") {
        violations.push({
          code: "LEVEL1_IN_REPO",
          path: relPath,
          message: "Level 1 skills belong strictly to global ~/.amora/ and must never be committed to a project repository.",
        });
        continue;
      }
      if (FORBIDDEN_DIRS.has(entry.name) && entry.name !== "level-1") {
        violations.push({
          code: "EPHEMERAL_STATE_IN_REPO",
          path: relPath,
          message: `Ephemeral directory '${entry.name}' must never exist inside <repo>/.amora/.`,
        });
        continue;
      }
      await walkAmoraTree(fullPath, amoraRoot, violations);
      continue;
    }

    if (entry.isFile()) {
      const lower = entry.name.toLowerCase();
      if (lower.endsWith(".sqlite") || lower.endsWith(".sqlite3") || lower.endsWith(".db")) {
        violations.push({
          code: "SQLITE_IN_REPO",
          path: relPath,
          message: "Local derived SQLite indexes belong in ~/.amora/cache/ and must never enter the project repository.",
        });
      }
      if (FORBIDDEN_FILES.has(lower)) {
        violations.push({
          code: "EPHEMERAL_STATE_IN_REPO",
          path: relPath,
          message: `Ephemeral session artifact '${entry.name}' must never exist inside <repo>/.amora/.`,
        });
      }
    }
  }
}

export async function validateProjectAmoraPurity(repoRoot: string): Promise<ProjectPurityReport> {
  const projectPaths = getProjectPaths(repoRoot);
  const violations: ProjectPurityViolation[] = [];

  try {
    const stat = await fs.stat(projectPaths.amoraDir);
    if (!stat.isDirectory()) {
      return { ok: true, repo_root: projectPaths.repoRoot, violations: [] };
    }
  } catch {
    return { ok: true, repo_root: projectPaths.repoRoot, violations: [] };
  }

  await walkAmoraTree(projectPaths.amoraDir, projectPaths.amoraDir, violations);

  // Verify every project Level 2 skill preserves the complete skill-architect mirror layout
  let l2Entries: Dirent[];
  try {
    l2Entries = await fs.readdir(projectPaths.level2SkillsDir, { withFileTypes: true });
  } catch {
    l2Entries = [];
  }
  for (const entry of l2Entries) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) {
      continue;
    }
    const skillDir = path.join(projectPaths.level2SkillsDir, entry.name);
    for (const reqItem of ["SKILL.md", "manifest.json", "references", "upstream", "tests"]) {
      try {
        await fs.access(path.join(skillDir, reqItem));
      } catch {
        violations.push({
          code: "INCOMPLETE_L2_SKILL",
          path: `skills/level-2/${entry.name}/${reqItem}`,
          message: `Level 2 skill '${entry.name}' is missing required mirror entry '${reqItem}'.`,
        });
      }
    }
  }

  let manifest: Partial<ProjectManifest> | null = null;
  let manifestParseError = false;
  try {
    manifest = await readJsonIfExists<Partial<ProjectManifest>>(projectPaths.projectManifestFile);
  } catch (err) {
    manifestParseError = true;
    violations.push({
      code: "INVALID_MANIFEST",
      path: "project.json",
      message: `project.json contains invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
  if (!manifestParseError && manifest !== null) {
    if (manifest.schema_version !== "1.0") {
      violations.push({
        code: "INVALID_MANIFEST",
        path: "project.json",
        message: "project.json must declare schema_version '1.0'.",
      });
    }
    const warningPolicy: unknown = manifest.warning_policy;
    if (
      warningPolicy !== undefined &&
      warningPolicy !== "strict_zero" &&
      warningPolicy !== "no_new_warnings"
    ) {
      violations.push({
        code: "INVALID_MANIFEST",
        path: "project.json",
        message: `project.json has invalid warning_policy ${JSON.stringify(warningPolicy)}.`,
      });
    }
    const allowsBrownfieldWarnings = warningPolicy === "no_new_warnings";
    if (manifest.warnings_as_errors !== true && !allowsBrownfieldWarnings) {
      violations.push({
        code: "INVALID_MANIFEST",
        path: "project.json",
        message:
          "project.json must keep warnings_as_errors set to true unless brownfield warning_policy is 'no_new_warnings'.",
      });
    }
    const allowsLegacyVersions = manifest.legacy_versions === true;
    if (manifest.lts_sts_only !== true && !allowsLegacyVersions) {
      violations.push({
        code: "INVALID_MANIFEST",
        path: "project.json",
        message:
          "project.json must keep lts_sts_only set to true unless legacy_versions is true for a brownfield repository.",
      });
    }
    const remoteProvider: unknown = manifest.git_remote_provider;
    if (
      remoteProvider !== undefined &&
      remoteProvider !== "github" &&
      remoteProvider !== "gitlab" &&
      remoteProvider !== "none"
    ) {
      violations.push({
        code: "INVALID_MANIFEST",
        path: "project.json",
        message: `project.json has invalid git_remote_provider ${JSON.stringify(remoteProvider)}.`,
      });
    }
  }

  const tiersCheck = await validateProjectTestTiersFile(repoRoot);
  if (tiersCheck.exists && !tiersCheck.ok) {
    violations.push({
      code: "INVALID_TEST_TIERS",
      path: "test-tiers.json",
      message: tiersCheck.error ?? "Invalid .amora/test-tiers.json configuration.",
    });
  }

  return {
    ok: violations.length === 0,
    repo_root: projectPaths.repoRoot,
    violations,
  };
}
