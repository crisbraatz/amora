import os from "node:os";
import path from "node:path";
import process from "node:process";

export interface AmoraGlobalPaths {
  readonly root: string;
  readonly manifestFile: string;
  readonly updateCheckFile: string;
  readonly settingsFile: string;
  readonly projectsFile: string;
  readonly adaptersFile: string;
  readonly binDir: string;
  readonly toolsDir: string;
  readonly runtimeDir: string;
  readonly engineDir: string;
  readonly skillArchitectDir: string;
  readonly l3IndexDir: string;
  readonly protocolsDir: string;
  readonly level1SkillsDir: string;
  readonly commandsDir: string;
  readonly catalogDir: string;
  readonly catalogLevel2Dir: string;
  readonly catalogIndexFile: string;
  readonly cacheDir: string;
  readonly sessionsDir: string;
  readonly worktreesDir: string;
  readonly locksDir: string;
}

export interface AmoraProjectPaths {
  readonly repoRoot: string;
  readonly amoraDir: string;
  readonly projectManifestFile: string;
  readonly testTiersFile: string;
  readonly readmeFile: string;
  readonly backlogDir: string;
  readonly backlogTasksDir: string;
  readonly backlogFeaturesDir: string;
  readonly backlogFixesDir: string;
  readonly skillsDir: string;
  readonly level2SkillsDir: string;
  readonly level3BusinessDomainDir: string;
  readonly level3SkillMdFile: string;
  readonly level3ReferencesDir: string;
  readonly level3FeaturesDir: string;
  readonly level3DecisionsDir: string;
}

export function resolveAmoraHome(env: NodeJS.ProcessEnv = process.env): string {
  const override = env["AMORA_HOME"]?.trim();
  if (override) {
    return path.resolve(override);
  }
  return path.join(os.homedir(), ".amora");
}

export function getGlobalPaths(amoraHome?: string): AmoraGlobalPaths {
  const root = path.resolve(amoraHome ?? resolveAmoraHome());
  const engineDir = path.join(root, "engine");
  const catalogDir = path.join(root, "catalog");
  const catalogLevel2Dir = path.join(catalogDir, "level-2");
  return {
    root,
    manifestFile: path.join(root, "manifest.json"),
    updateCheckFile: path.join(root, "update-check.json"),
    settingsFile: path.join(root, "settings.json"),
    projectsFile: path.join(root, "projects.json"),
    adaptersFile: path.join(root, "adapters.json"),
    binDir: path.join(root, "bin"),
    toolsDir: path.join(root, "tools"),
    runtimeDir: path.join(root, "runtime"),
    engineDir,
    skillArchitectDir: path.join(engineDir, "skill-architect"),
    l3IndexDir: path.join(engineDir, "l3-index"),
    protocolsDir: path.join(engineDir, "protocols"),
    level1SkillsDir: path.join(root, "skills", "level-1"),
    commandsDir: path.join(root, "commands"),
    catalogDir,
    catalogLevel2Dir,
    catalogIndexFile: path.join(catalogLevel2Dir, "index.json"),
    cacheDir: path.join(root, "cache"),
    sessionsDir: path.join(root, "sessions"),
    worktreesDir: path.join(root, "worktrees"),
    locksDir: path.join(root, ".locks"),
  };
}

export function getProjectPaths(repoRoot: string): AmoraProjectPaths {
  const resolvedRoot = path.resolve(repoRoot);
  const amoraDir = path.join(resolvedRoot, ".amora");
  const backlogDir = path.join(amoraDir, "backlog");
  const skillsDir = path.join(amoraDir, "skills");
  const level3BusinessDomainDir = path.join(skillsDir, "level-3", "business-domain");
  const level3ReferencesDir = path.join(level3BusinessDomainDir, "references");
  return {
    repoRoot: resolvedRoot,
    amoraDir,
    projectManifestFile: path.join(amoraDir, "project.json"),
    testTiersFile: path.join(amoraDir, "test-tiers.json"),
    readmeFile: path.join(amoraDir, "README.md"),
    backlogDir,
    backlogTasksDir: path.join(backlogDir, "tasks"),
    backlogFeaturesDir: path.join(backlogDir, "features"),
    backlogFixesDir: path.join(backlogDir, "fixes"),
    skillsDir,
    level2SkillsDir: path.join(skillsDir, "level-2"),
    level3BusinessDomainDir,
    level3SkillMdFile: path.join(level3BusinessDomainDir, "SKILL.md"),
    level3ReferencesDir,
    level3FeaturesDir: path.join(level3ReferencesDir, "features"),
    level3DecisionsDir: path.join(level3ReferencesDir, "decisions"),
  };
}

export function getSessionDir(globalPaths: AmoraGlobalPaths, projectId: string, sessionId: string): string {
  const projectDir = assertPathWithinRoot(
    globalPaths.sessionsDir,
    path.join(globalPaths.sessionsDir, projectId),
  );
  return assertPathWithinRoot(projectDir, path.join(projectDir, sessionId));
}

export function getWorktreeDir(globalPaths: AmoraGlobalPaths, projectId: string, sessionId: string): string {
  const projectDir = assertPathWithinRoot(
    globalPaths.worktreesDir,
    path.join(globalPaths.worktreesDir, projectId),
  );
  return assertPathWithinRoot(projectDir, path.join(projectDir, sessionId));
}

export function getProjectL3IndexPath(globalPaths: AmoraGlobalPaths, projectId: string): string {
  const projectCacheDir = assertPathWithinRoot(
    globalPaths.cacheDir,
    path.join(globalPaths.cacheDir, projectId),
  );
  return assertPathWithinRoot(projectCacheDir, path.join(projectCacheDir, "l3-index.sqlite"));
}

export function assertPathWithinRoot(rootDir: string, candidatePath: string): string {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedCandidate = path.resolve(candidatePath);
  const rel = path.relative(resolvedRoot, resolvedCandidate);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error(`Path traversal rejected: '${candidatePath}' escapes root '${resolvedRoot}'.`);
  }
  return resolvedCandidate;
}
