import fs from "node:fs/promises";
import path from "node:path";
import type { ProjectManifest, ProjectSurface } from "../../shared/types.js";
import { readJsonIfExists } from "../fs-atomic.js";
import { getProjectPaths, type AmoraGlobalPaths } from "../paths.js";
import { searchL3Domain, type L3IndexBridgeOptions, type L3SearchHit } from "./l3-index-bridge.js";

export interface SkillEntry {
  readonly id: string;
  readonly tier: "level-1" | "level-2" | "level-3";
  readonly skill_md: string;
  readonly reason: string;
}

export interface ResolvedContextBundle {
  readonly surfaces: readonly ProjectSurface[];
  readonly has_graphical_ui: boolean;
  readonly level1_skills: readonly SkillEntry[];
  readonly level2_skills: readonly SkillEntry[];
  readonly level3_overview: string | null;
  readonly level3_hits: readonly L3SearchHit[];
}

export interface ResolveContextOptions {
  readonly surfaces?: readonly ProjectSurface[];
  readonly query?: string;
  readonly projectId?: string;
  readonly level1DirOverride?: string;
  readonly includeBrandIdentity?: boolean;
  readonly l3BridgeOptions?: L3IndexBridgeOptions;
}

const GRAPHICAL_SURFACES = new Set<ProjectSurface>(["web", "mobile-native", "desktop"]);

interface L1ActivationRule {
  readonly id: string;
  readonly surfaces: readonly ProjectSurface[] | "all";
  readonly reason: string;
}

const LEVEL1_RULES: readonly L1ActivationRule[] = [
  { id: "requirements-engineering", surfaces: "all", reason: "Universal discovery and specification discipline" },
  { id: "software-architecture", surfaces: "all", reason: "Universal modular architecture and design patterns" },
  { id: "security-engineering", surfaces: "all", reason: "Universal secure-by-default engineering controls" },
  { id: "software-testing", surfaces: "all", reason: "Universal TDD, property/contract testing, and quality gates" },
  { id: "code-quality-and-review", surfaces: "all", reason: "Universal readability, refactoring, and review rigor" },
  { id: "debugging-and-recovery", surfaces: "all", reason: "Universal root-cause debugging and safe recovery" },
  { id: "observability-reliability", surfaces: "all", reason: "Universal logging, telemetry, and resilience" },
  { id: "performance-efficiency", surfaces: "all", reason: "Universal latency, memory, and algorithmic efficiency" },
  { id: "git-engineering", surfaces: "all", reason: "Universal Git commit, branching, and conflict discipline" },
  { id: "technical-documentation", surfaces: "all", reason: "Universal ADRs, READMEs, and living documentation" },
  { id: "release-delivery-engineering", surfaces: "all", reason: "Universal EditorConfig, SemVer LTS/STS, and release hygiene" },
  { id: "data-persistence-modeling", surfaces: "all", reason: "Technology-agnostic data modeling and atomic persistence" },
  {
    id: "api-interface-contracts",
    surfaces: ["api", "web", "mobile-native", "desktop", "library", "cli"],
    reason: "Interface contracts and backward-compatible boundaries",
  },
  {
    id: "ux-accessibility-ergonomics",
    surfaces: ["web", "mobile-native", "desktop", "cli", "script"],
    reason: "Accessibility (WCAG) for graphical surfaces and ergonomic UX for CLI and scripts",
  },
  {
    id: "ui-craft-anti-slop",
    surfaces: ["web", "mobile-native", "desktop"],
    reason: "Anti-AI-slop visual craft and modern platform UI guidance",
  },
  {
    id: "motion-interaction-design",
    surfaces: ["web", "mobile-native", "desktop"],
    reason: "Fluid choreography, motion physics, and reduced-motion fidelity",
  },
  {
    id: "brand-identity",
    surfaces: ["web", "mobile-native", "desktop"],
    reason: "Cohesive brand identity, design tokens, and visual assets",
  },
];

async function fileExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function resolveLevel1Root(
  globalPaths: AmoraGlobalPaths,
  overrideDir?: string,
): Promise<string> {
  if (overrideDir) {
    return path.resolve(overrideDir);
  }
  if (await fileExists(globalPaths.level1SkillsDir)) {
    return globalPaths.level1SkillsDir;
  }
  return path.resolve(import.meta.dirname, "../../../../content/skills/level-1");
}

async function discoverLevel2Skills(level2Dir: string): Promise<readonly SkillEntry[]> {
  let entries: readonly string[];
  try {
    entries = (await fs.readdir(level2Dir)).sort();
  } catch {
    return [];
  }

  const found: SkillEntry[] = [];
  for (const name of entries) {
    const skillMd = path.join(level2Dir, name, "SKILL.md");
    if (await fileExists(skillMd)) {
      found.push({
        id: name,
        tier: "level-2",
        skill_md: skillMd,
        reason: "Project technology stack and readability standard",
      });
    }
  }
  return found;
}

export async function resolveContextBundle(
  globalPaths: AmoraGlobalPaths,
  repoRoot: string,
  options: ResolveContextOptions = {},
): Promise<ResolvedContextBundle> {
  const projectPaths = getProjectPaths(repoRoot);
  const manifest = await readJsonIfExists<ProjectManifest>(projectPaths.projectManifestFile).catch(
    () => null,
  );
  const surfaces: readonly ProjectSurface[] =
    options.surfaces && options.surfaces.length > 0
      ? options.surfaces
      : manifest?.surfaces && manifest.surfaces.length > 0
        ? manifest.surfaces
        : ["cli"];

  const surfaceSet = new Set<ProjectSurface>(surfaces);
  const hasGraphicalUi = surfaces.some((s) => GRAPHICAL_SURFACES.has(s));

  const level1Root = await resolveLevel1Root(globalPaths, options.level1DirOverride);
  const level1Skills: SkillEntry[] = [];
  for (const rule of LEVEL1_RULES) {
    const active =
      rule.surfaces === "all" ||
      rule.surfaces.some((s) => surfaceSet.has(s)) ||
      (rule.id === "brand-identity" && options.includeBrandIdentity === true);
    if (!active) {
      continue;
    }
    const skillMd = path.join(level1Root, rule.id, "SKILL.md");
    if (await fileExists(skillMd)) {
      level1Skills.push({
        id: rule.id,
        tier: "level-1",
        skill_md: skillMd,
        reason: rule.reason,
      });
    }
  }

  const level2Skills = await discoverLevel2Skills(projectPaths.level2SkillsDir);
  const level3Overview = (await fileExists(projectPaths.level3SkillMdFile))
    ? projectPaths.level3SkillMdFile
    : null;

  let level3Hits: readonly L3SearchHit[] = [];
  const projectId = options.projectId ?? manifest?.project_id;
  if (options.query?.trim() && projectId && level3Overview !== null) {
    const searchRes = await searchL3Domain(
      globalPaths,
      projectId,
      repoRoot,
      options.query,
      8,
      options.l3BridgeOptions,
    );
    level3Hits = searchRes.results;
  }

  return {
    surfaces,
    has_graphical_ui: hasGraphicalUi,
    level1_skills: level1Skills,
    level2_skills: level2Skills,
    level3_overview: level3Overview,
    level3_hits: level3Hits,
  };
}
