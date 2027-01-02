#!/usr/bin/env node
import { realpathSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import type {
  AdapterId,
  BacklogFixSeverity,
  BacklogKind,
  GitFinishPolicy,
  ProjectSurface,
  SessionCommandType,
  SessionState,
  SessionTask,
  UiReviewMode,
} from "../shared/types.js";
import { getAmoraVersion } from "../shared/version.js";
import {
  loadAdaptersRegistry,
  reconcileAdapters,
  unlinkAllAdapters,
} from "./adapters/linker.js";
import { detectAllAdapters } from "./adapters/providers.js";
import {
  createBacklogItem,
  deleteBacklogItem,
  getBacklogCounts,
  listAllBacklogItems,
  listBacklogItems,
  listRecentGlobalBacklog,
  updateBacklogItem,
} from "./backlog/store.js";
import {
  getFreshCatalogSkill,
  loadCatalogIndex,
  mirrorCatalogSkillToProject,
  pruneExpiredCatalogEntries,
  putCatalogSkill,
  removeProjectLevel2Skill,
} from "./catalog/store.js";
import { validateProjectAmoraPurity } from "./catalog/validator.js";
import {
  ensureL3IndexFresh,
  getL3IndexStatus,
  rebuildL3Index,
  searchL3Domain,
} from "./context/l3-index-bridge.js";
import { resolveContextBundle } from "./context/resolver.js";
import { checkEnvironment } from "./env-check.js";
import {
  createSessionWorktree,
  finishWorktree,
  listGitWorktrees,
  removeSessionWorktree,
  syncWorktreeWithBase,
} from "./git/worktree.js";
import {
  detectApplicableScanners,
  ensureSecurityScanners,
  isScannerId,
  runSecurityScanners,
  type ScannerId,
} from "./security/scanners.js";
import { getGlobalPaths, getSessionDir } from "./paths.js";
import { runPreflight } from "./preflight.js";
import { inspectProjectDirectory } from "./project-inspect.js";
import {
  getProjectStatusSummary,
  listRecentProjects,
  loadProjectsRegistry,
  reconcileProjects,
  recordProjectDependencyUpdate,
  registerOrResolveProject,
} from "./projects.js";
import { renderTaskBriefingMarkdown } from "./session/handoff.js";
import { reconcileSessionsAndWorktrees } from "./session/reconcile.js";
import { getReadyTasksForWave } from "./session/state-machine.js";
import {
  claimSession,
  createSession,
  destroySession,
  listOpenSessions,
  loadSession,
  loadSessionPlan,
  recordCheckpoint,
  releaseSessionClaim,
  saveSessionPlan,
  transitionSession,
  updateTaskStatusAndVerdicts,
} from "./session/store.js";
import {
  bundleSkill,
  diffSources,
  ensureSkillspectorDeps,
  fetchSource,
  finalizeAndMirrorLevel2Skill,
  removeSource,
  scaffoldSkill,
  scanPathStatically,
  snapshotSource,
  validateGeneratedSkill,
  verifySkillArchitectSelf,
} from "./skill-architect/bridge.js";
import { loadSettings, resetSettings, updateSettings, type SettingsPatch } from "./settings.js";
import {
  loadTestTiersConfig,
  planTestTiers,
  type TestTierMode,
} from "./test-tiers/planner.js";
import { runDailyUpdateCheck } from "./update-check.js";

interface ParsedFlags {
  readonly flags: Readonly<Record<string, string | boolean>>;
  readonly positionals: readonly string[];
}

const BOOLEAN_FLAGS = new Set<string>([
  "force",
  "prune",
  "remove-worktree",
  "include-brand-identity",
  "push",
  "install",
  "keep-onboarding",
]);

function parseArgs(argv: readonly string[]): ParsedFlags {
  const flags: Record<string, string | boolean> = {};
  const positionals: string[] = [];

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === undefined) {
      continue;
    }
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const eqIdx = key.indexOf("=");
      if (eqIdx !== -1) {
        flags[key.slice(0, eqIdx)] = key.slice(eqIdx + 1);
      } else if (BOOLEAN_FLAGS.has(key)) {
        const next = argv[i + 1];
        if (next === "true" || next === "false") {
          flags[key] = next;
          i += 1;
        } else {
          flags[key] = true;
        }
      } else {
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith("--")) {
          flags[key] = next;
          i += 1;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positionals.push(token);
    }
  }
  return { flags, positionals };
}

function requireStringFlag(flags: Readonly<Record<string, string | boolean>>, name: string): string {
  const value = flags[name];
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Missing required option '--${name} <value>'.`);
  }
  return value.trim();
}

function optionalStringFlag(
  flags: Readonly<Record<string, string | boolean>>,
  name: string,
): string | undefined {
  const value = flags[name];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function boolFlag(flags: Readonly<Record<string, string | boolean>>, name: string): boolean {
  return flags[name] === true || flags[name] === "true";
}

function optionalIntFlag(
  flags: Readonly<Record<string, string | boolean>>,
  name: string,
): number | undefined {
  const raw = optionalStringFlag(flags, name);
  if (raw === undefined) {
    return undefined;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`Invalid integer value for '--${name}': '${raw}'.`);
  }
  return parsed;
}

export async function dispatchCoreCommand(argv: readonly string[]): Promise<unknown> {
  const { flags, positionals } = parseArgs(argv);
  const [group, action] = positionals;
  const globalPaths = getGlobalPaths(optionalStringFlag(flags, "amora-home"));

  if (!group) {
    throw new Error(
      "Usage: amora-core <preflight|env-check|update-check|adapters|settings|project|context|l3-index|backlog|session|worktree|catalog|skill-architect|test-tiers> [action] [flags]",
    );
  }

  switch (group) {
    case "preflight":
      return runPreflight(globalPaths, {
        currentVersion: optionalStringFlag(flags, "version") ?? getAmoraVersion(),
      });

    case "env-check":
      return checkEnvironment();

    case "update-check":
      return runDailyUpdateCheck(globalPaths, {
        currentVersion: optionalStringFlag(flags, "version") ?? getAmoraVersion(),
        force: boolFlag(flags, "force"),
      });

    case "adapters": {
      const homeDir = optionalStringFlag(flags, "home");
      if (action === "detect") {
        return detectAllAdapters({
          ...(homeDir !== undefined ? { homeDir } : {}),
        });
      }
      if (action === "reconcile") {
        return reconcileAdapters(globalPaths, {
          ...(homeDir !== undefined ? { homeDir } : {}),
        });
      }
      if (action === "list") {
        return loadAdaptersRegistry(globalPaths);
      }
      if (action === "unlink") {
        return { unlinked: await unlinkAllAdapters(globalPaths) };
      }
      throw new Error("Usage: amora-core adapters <detect|reconcile|list|unlink>");
    }

    case "settings": {
      if (action === "get") {
        return loadSettings(globalPaths);
      }
      if (action === "set") {
        const rawJson = requireStringFlag(flags, "json");
        const patch = JSON.parse(rawJson) as SettingsPatch;
        return updateSettings(globalPaths, patch);
      }
      if (action === "reset") {
        return resetSettings(globalPaths, {
          keepOnboardingCompleted: boolFlag(flags, "keep-onboarding"),
        });
      }
      throw new Error("Usage: amora-core settings <get|set|reset>");
    }

    case "project": {
      if (action === "inspect") {
        return inspectProjectDirectory(requireStringFlag(flags, "repo"), {
          amoraHome: globalPaths.root,
        });
      }
      if (action === "register") {
        return registerOrResolveProject(
          globalPaths,
          requireStringFlag(flags, "repo"),
          optionalStringFlag(flags, "name"),
        );
      }
      if (action === "list") {
        return loadProjectsRegistry(globalPaths);
      }
      if (action === "recent") {
        return listRecentProjects(globalPaths, optionalIntFlag(flags, "limit") ?? 5);
      }
      if (action === "status") {
        return getProjectStatusSummary(globalPaths, requireStringFlag(flags, "repo"));
      }
      if (action === "record-update") {
        return recordProjectDependencyUpdate(
          globalPaths,
          requireStringFlag(flags, "repo"),
          optionalStringFlag(flags, "timestamp"),
        );
      }
      if (action === "remove-l2") {
        return removeProjectLevel2Skill(
          requireStringFlag(flags, "repo"),
          requireStringFlag(flags, "skill"),
        );
      }
      if (action === "reconcile") {
        return reconcileProjects(globalPaths, boolFlag(flags, "prune"));
      }
      if (action === "validate-purity") {
        return validateProjectAmoraPurity(requireStringFlag(flags, "repo"));
      }
      throw new Error(
        "Usage: amora-core project <inspect|register|list|recent|status|record-update|remove-l2|reconcile|validate-purity>",
      );
    }

    case "context": {
      if (action !== "resolve") {
        throw new Error(
          "Usage: amora-core context resolve --repo <path> [--project-id <id>] [--query <q>] [--surfaces <a,b>] [--include-brand-identity]",
        );
      }
      const surfacesRaw = optionalStringFlag(flags, "surfaces");
      const surfaces = surfacesRaw
        ? (surfacesRaw.split(",").map((s) => s.trim()).filter(Boolean) as ProjectSurface[])
        : undefined;
      const query = optionalStringFlag(flags, "query");
      const projectId = optionalStringFlag(flags, "project-id");
      const includeBrandIdentity = boolFlag(flags, "include-brand-identity");
      return resolveContextBundle(globalPaths, requireStringFlag(flags, "repo"), {
        ...(surfaces !== undefined ? { surfaces } : {}),
        ...(query !== undefined ? { query } : {}),
        ...(projectId !== undefined ? { projectId } : {}),
        ...(includeBrandIdentity ? { includeBrandIdentity: true } : {}),
      });
    }

    case "l3-index": {
      const projectId = requireStringFlag(flags, "project-id");
      const repo = requireStringFlag(flags, "repo");
      if (action === "status") {
        return getL3IndexStatus(globalPaths, projectId, repo);
      }
      if (action === "rebuild") {
        return rebuildL3Index(globalPaths, projectId, repo);
      }
      if (action === "ensure") {
        return ensureL3IndexFresh(globalPaths, projectId, repo);
      }
      if (action === "search") {
        const limit = optionalIntFlag(flags, "limit") ?? 8;
        return searchL3Domain(globalPaths, projectId, repo, requireStringFlag(flags, "query"), limit);
      }
      throw new Error("Usage: amora-core l3-index <status|rebuild|ensure|search> --project-id <id> --repo <path>");
    }

    case "backlog": {
      if (action === "recent") {
        const repo = optionalStringFlag(flags, "repo");
        const limit = optionalIntFlag(flags, "limit") ?? 5;
        return repo ? listAllBacklogItems(repo, limit) : listRecentGlobalBacklog(globalPaths, limit);
      }
      const repo = requireStringFlag(flags, "repo");
      if (action === "counts") {
        return getBacklogCounts(repo);
      }
      const kind = optionalStringFlag(flags, "kind") as BacklogKind | undefined;
      if (action === "list") {
        return kind ? listBacklogItems(repo, kind) : listAllBacklogItems(repo, optionalIntFlag(flags, "limit"));
      }
      if (!kind) {
        throw new Error("Missing required option '--kind <feature|task|fix>'.");
      }
      if (action === "create") {
        const severity = optionalStringFlag(flags, "severity") as BacklogFixSeverity | undefined;
        return createBacklogItem(repo, {
          kind,
          title: requireStringFlag(flags, "title"),
          body: optionalStringFlag(flags, "body") ?? "",
          source_command: optionalStringFlag(flags, "source-command") ?? "manual",
          ...(severity !== undefined ? { severity } : {}),
        });
      }
      if (action === "update") {
        const title = optionalStringFlag(flags, "title");
        const body = optionalStringFlag(flags, "body");
        const severity = optionalStringFlag(flags, "severity") as BacklogFixSeverity | undefined;
        const newKind = optionalStringFlag(flags, "new-kind") as BacklogKind | undefined;
        return updateBacklogItem(repo, kind, requireStringFlag(flags, "id"), {
          ...(title !== undefined ? { title } : {}),
          ...(body !== undefined ? { body } : {}),
          ...(severity !== undefined ? { severity } : {}),
          ...(newKind !== undefined ? { new_kind: newKind } : {}),
        });
      }
      if (action === "delete") {
        return { deleted: await deleteBacklogItem(repo, kind, requireStringFlag(flags, "id")) };
      }
      throw new Error(
        "Usage: amora-core backlog <list|recent|counts|create|update|delete> [--repo <path>] [--kind <feature|task|fix>]",
      );
    }

    case "session": {
      if (action === "list") {
        return listOpenSessions(
          globalPaths,
          optionalStringFlag(flags, "project-id"),
          optionalIntFlag(flags, "limit"),
        );
      }
      if (action === "reconcile") {
        return reconcileSessionsAndWorktrees(globalPaths, { pruneOrphans: boolFlag(flags, "prune") });
      }
      if (action === "create") {
        const owner = optionalStringFlag(flags, "harness") as AdapterId | "unknown" | undefined;
        const workKind = optionalStringFlag(flags, "work-kind") as BacklogKind | undefined;
        const title = optionalStringFlag(flags, "title");
        const featureBranch = optionalStringFlag(flags, "feature-branch");
        const worktreePath = optionalStringFlag(flags, "worktree");
        const uiReviewMode = optionalStringFlag(flags, "ui-review") as UiReviewMode | undefined;
        const backlogItemId = optionalStringFlag(flags, "backlog-item-id");
        return createSession(globalPaths, {
          project_id: requireStringFlag(flags, "project-id"),
          project_root: requireStringFlag(flags, "repo"),
          command: requireStringFlag(flags, "command") as SessionCommandType,
          ...(workKind !== undefined ? { work_kind: workKind } : {}),
          ...(title !== undefined ? { title } : {}),
          label: requireStringFlag(flags, "label"),
          base_branch: requireStringFlag(flags, "base-branch"),
          ...(owner !== undefined ? { owner_harness: owner } : {}),
          ...(featureBranch !== undefined ? { feature_branch: featureBranch } : {}),
          ...(worktreePath !== undefined ? { worktree_path: worktreePath } : {}),
          ...(uiReviewMode !== undefined ? { ui_review_mode: uiReviewMode } : {}),
          ...(backlogItemId !== undefined ? { backlog_item_id: backlogItemId } : {}),
        });
      }
      const projectId = requireStringFlag(flags, "project-id");
      const sessionId = requireStringFlag(flags, "session-id");
      if (action === "get") {
        return loadSession(globalPaths, projectId, sessionId);
      }
      if (action === "claim") {
        return claimSession(
          globalPaths,
          projectId,
          sessionId,
          (optionalStringFlag(flags, "harness") as AdapterId | "unknown" | undefined) ?? "unknown",
          boolFlag(flags, "force"),
        );
      }
      if (action === "release") {
        return releaseSessionClaim(
          globalPaths,
          projectId,
          sessionId,
          optionalStringFlag(flags, "summary"),
        );
      }
      if (action === "transition") {
        const summary = optionalStringFlag(flags, "summary");
        const uiReviewMode = optionalStringFlag(flags, "ui-review") as UiReviewMode | undefined;
        const featureBranch = optionalStringFlag(flags, "feature-branch");
        const worktreePath = optionalStringFlag(flags, "worktree");
        return transitionSession(
          globalPaths,
          projectId,
          sessionId,
          requireStringFlag(flags, "state") as SessionState,
          {
            ...(summary !== undefined ? { summary } : {}),
            ...(uiReviewMode !== undefined ? { ui_review_mode: uiReviewMode } : {}),
            ...(featureBranch !== undefined ? { feature_branch: featureBranch } : {}),
            ...(worktreePath !== undefined ? { worktree_path: worktreePath } : {}),
          },
        );
      }
      if (action === "plan") {
        const filePath = optionalStringFlag(flags, "file");
        const rawJson = filePath
          ? await fs.readFile(filePath, "utf8")
          : requireStringFlag(flags, "json");
        const parsed = JSON.parse(rawJson) as {
          readonly summary?: unknown;
          readonly tasks?: unknown;
        };
        if (typeof parsed.summary !== "string" || !parsed.summary.trim()) {
          throw new Error("Plan JSON must include a non-empty string 'summary'.");
        }
        if (!Array.isArray(parsed.tasks)) {
          throw new Error("Plan JSON must include a 'tasks' array.");
        }
        return saveSessionPlan(
          globalPaths,
          projectId,
          sessionId,
          parsed.summary,
          parsed.tasks as readonly SessionTask[],
        );
      }
      if (action === "plan-get") {
        return loadSessionPlan(globalPaths, projectId, sessionId);
      }
      if (action === "handoff") {
        const handoffPath = path.join(getSessionDir(globalPaths, projectId, sessionId), "handoff.md");
        const content = await fs.readFile(handoffPath, "utf8");
        return { path: handoffPath, content };
      }
      if (action === "ready-tasks") {
        const wave = Number.parseInt(requireStringFlag(flags, "wave"), 10);
        if (!Number.isInteger(wave) || wave < 1) {
          throw new Error("Invalid '--wave' value (must be an integer >= 1).");
        }
        const plan = await loadSessionPlan(globalPaths, projectId, sessionId);
        if (!plan) {
          throw new Error(`No plan found for session '${sessionId}'.`);
        }
        return {
          wave,
          tasks: getReadyTasksForWave(plan.tasks, wave),
        };
      }
      if (action === "task-update") {
        const taskId = requireStringFlag(flags, "task-id");
        const status = requireStringFlag(flags, "status") as SessionTask["status"];
        const criteriaRaw = optionalStringFlag(flags, "criteria-json");
        const criteria = criteriaRaw
          ? (JSON.parse(criteriaRaw) as Readonly<
              Record<string, { readonly verdict: "pending" | "verified" | "failed"; readonly evidence?: string }>
            >)
          : {};
        return updateTaskStatusAndVerdicts(globalPaths, projectId, sessionId, taskId, status, criteria);
      }
      if (action === "briefing") {
        const taskId = requireStringFlag(flags, "task-id");
        const [record, plan] = await Promise.all([
          loadSession(globalPaths, projectId, sessionId),
          loadSessionPlan(globalPaths, projectId, sessionId),
        ]);
        if (!record || !plan) {
          throw new Error(`Session '${sessionId}' or its plan was not found.`);
        }
        const task = plan.tasks.find((item) => item.id === taskId);
        if (!task) {
          throw new Error(`Task '${taskId}' not found in session '${sessionId}'.`);
        }
        const skillsRaw = optionalStringFlag(flags, "skills");
        const skillPaths = skillsRaw
          ? skillsRaw.split(",").map((s) => s.trim()).filter(Boolean)
          : task.skills_needed;
        return {
          task_id: taskId,
          briefing: renderTaskBriefingMarkdown(record, task, skillPaths),
        };
      }
      if (action === "checkpoint") {
        return recordCheckpoint(globalPaths, projectId, sessionId, requireStringFlag(flags, "summary"));
      }
      if (action === "destroy") {
        return {
          destroyed: await destroySession(globalPaths, projectId, sessionId, {
            removeWorktree: boolFlag(flags, "remove-worktree"),
            deleteBranch: boolFlag(flags, "delete-branch"),
          }),
        };
      }
      throw new Error(
        "Usage: amora-core session <create|list|get|claim|release|transition|plan|plan-get|handoff|ready-tasks|task-update|briefing|checkpoint|destroy|reconcile>",
      );
    }

    case "worktree": {
      if (action === "list") {
        return listGitWorktrees(requireStringFlag(flags, "repo"));
      }
      if (action === "create") {
        const baseBranch = optionalStringFlag(flags, "base-branch");
        return createSessionWorktree(
          globalPaths,
          requireStringFlag(flags, "repo"),
          requireStringFlag(flags, "project-id"),
          requireStringFlag(flags, "session-id"),
          requireStringFlag(flags, "feature-branch"),
          baseBranch,
        );
      }
      if (action === "sync") {
        return syncWorktreeWithBase(
          requireStringFlag(flags, "worktree"),
          requireStringFlag(flags, "base-branch"),
        );
      }
      if (action === "finish") {
        const settings = await loadSettings(globalPaths);
        const strategyFlag = optionalStringFlag(flags, "strategy") as GitFinishPolicy["branch_strategy"] | undefined;
        const policy: GitFinishPolicy = {
          branch_strategy: strategyFlag ?? settings.workflow.git_finish_policy.branch_strategy,
          push_on_finish:
            flags["push"] !== undefined
              ? boolFlag(flags, "push")
              : settings.workflow.git_finish_policy.push_on_finish,
        };
        return finishWorktree(
          requireStringFlag(flags, "repo"),
          requireStringFlag(flags, "worktree"),
          requireStringFlag(flags, "feature-branch"),
          requireStringFlag(flags, "base-branch"),
          policy,
        );
      }
      if (action === "remove") {
        const deleteBranch = optionalStringFlag(flags, "delete-branch");
        await removeSessionWorktree(
          requireStringFlag(flags, "repo"),
          requireStringFlag(flags, "worktree"),
          deleteBranch,
        );
        return { removed: true };
      }
      throw new Error("Usage: amora-core worktree <create|list|sync|finish|remove>");
    }

    case "catalog": {
      if (action === "list") {
        return loadCatalogIndex(globalPaths);
      }
      if (action === "get") {
        const versionLine = optionalStringFlag(flags, "version-line");
        return getFreshCatalogSkill(globalPaths, requireStringFlag(flags, "skill"), new Date(), versionLine);
      }
      if (action === "put") {
        const tagsRaw = optionalStringFlag(flags, "tags");
        const sourceVersion = optionalStringFlag(flags, "source-version");
        const versionLine = optionalStringFlag(flags, "version-line");
        return putCatalogSkill(
          globalPaths,
          requireStringFlag(flags, "skill"),
          requireStringFlag(flags, "source-dir"),
          {
            ...(tagsRaw ? { stack_tags: tagsRaw.split(",") } : {}),
            ...(sourceVersion ? { source_version: sourceVersion } : {}),
            ...(versionLine ? { version_line: versionLine } : {}),
          },
        );
      }
      if (action === "mirror") {
        const versionLine = optionalStringFlag(flags, "version-line");
        return mirrorCatalogSkillToProject(
          globalPaths,
          requireStringFlag(flags, "skill"),
          requireStringFlag(flags, "repo"),
          new Date(),
          versionLine,
        );
      }
      if (action === "prune") {
        return { pruned: await pruneExpiredCatalogEntries(globalPaths) };
      }
      throw new Error("Usage: amora-core catalog <list|get|put|mirror|prune>");
    }

    case "skill-architect": {
      if (action === "self-check") {
        return verifySkillArchitectSelf(globalPaths);
      }
      if (action === "ensure-deps") {
        return ensureSkillspectorDeps(globalPaths, !boolFlag(flags, "install"));
      }
      if (action === "scan") {
        const baselinePath = optionalStringFlag(flags, "baseline");
        return scanPathStatically(globalPaths, requireStringFlag(flags, "path"), {
          ...(baselinePath !== undefined ? { baselinePath } : {}),
          noInstall: true,
        });
      }
      if (action === "fetch") {
        const kind = requireStringFlag(flags, "kind") as "skill" | "official_documentation";
        const url = optionalStringFlag(flags, "url");
        const localHtml = optionalStringFlag(flags, "local-html");
        return fetchSource(globalPaths, {
          kind,
          outDir: requireStringFlag(flags, "out-dir"),
          ...(url !== undefined ? { url } : {}),
          ...(localHtml !== undefined ? { localHtml } : {}),
        });
      }
      if (action === "scaffold") {
        const areasJsonPath = optionalStringFlag(flags, "areas-json");
        return scaffoldSkill(globalPaths, {
          destinationParent: requireStringFlag(flags, "parent"),
          skillName: requireStringFlag(flags, "name"),
          description: requireStringFlag(flags, "description"),
          ...(areasJsonPath !== undefined ? { areasJsonPath } : {}),
        });
      }
      if (action === "snapshot") {
        const baselinePath = optionalStringFlag(flags, "baseline");
        return snapshotSource(globalPaths, {
          skillDir: requireStringFlag(flags, "skill-dir"),
          sourceDir: requireStringFlag(flags, "source-dir"),
          metadataPath: requireStringFlag(flags, "metadata"),
          ...(baselinePath !== undefined ? { baselinePath } : {}),
        });
      }
      if (action === "bundle") {
        const mode = optionalStringFlag(flags, "mode") as "full_as_is" | "partial_as_is" | undefined;
        const includeRaw = optionalStringFlag(flags, "include");
        return bundleSkill(globalPaths, {
          skillDir: requireStringFlag(flags, "skill-dir"),
          sourceId: requireStringFlag(flags, "source-id"),
          ...(mode !== undefined ? { mode } : {}),
          ...(includeRaw ? { include: includeRaw.split(",").map((s) => s.trim()).filter(Boolean) } : {}),
        });
      }
      if (action === "diff") {
        const captureBeforePath = optionalStringFlag(flags, "capture-before");
        const stagingRoot = optionalStringFlag(flags, "staging-root");
        const outputPath = optionalStringFlag(flags, "output");
        const removedRaw = optionalStringFlag(flags, "removed-sources");
        const unreachableRaw = optionalStringFlag(flags, "unreachable-sources");
        const droppedRaw = optionalStringFlag(flags, "dropped-area-sources");
        return diffSources(globalPaths, {
          skillDir: requireStringFlag(flags, "skill-dir"),
          ...(captureBeforePath !== undefined ? { captureBeforePath } : {}),
          ...(stagingRoot !== undefined ? { stagingRoot } : {}),
          ...(outputPath !== undefined ? { outputPath } : {}),
          ...(removedRaw ? { removedSources: removedRaw.split(",").map((s) => s.trim()).filter(Boolean) } : {}),
          ...(unreachableRaw ? { unreachableSources: unreachableRaw.split(",").map((s) => s.trim()).filter(Boolean) } : {}),
          ...(droppedRaw ? { droppedAreaSources: droppedRaw.split(",").map((s) => s.trim()).filter(Boolean) } : {}),
        });
      }
      if (action === "remove-source") {
        return removeSource(
          globalPaths,
          requireStringFlag(flags, "skill-dir"),
          requireStringFlag(flags, "source-id"),
        );
      }
      if (action === "validate") {
        return validateGeneratedSkill(globalPaths, requireStringFlag(flags, "skill-dir"));
      }
      if (action === "finalize-l2") {
        const tagsRaw = optionalStringFlag(flags, "tags");
        const sourceVersion = optionalStringFlag(flags, "source-version");
        return finalizeAndMirrorLevel2Skill(
          globalPaths,
          requireStringFlag(flags, "skill-name"),
          requireStringFlag(flags, "skill-dir"),
          {
            ...(tagsRaw ? { stack_tags: tagsRaw.split(",") } : {}),
            ...(sourceVersion ? { source_version: sourceVersion } : {}),
          },
        );
      }
      throw new Error(
        "Usage: amora-core skill-architect <self-check|ensure-deps|scan|fetch|scaffold|snapshot|bundle|diff|remove-source|validate|finalize-l2>",
      );
    }

    case "security": {
      const repo = requireStringFlag(flags, "repo");
      const scannersRaw = optionalStringFlag(flags, "scanners");
      let scanners: ScannerId[] | undefined;
      if (scannersRaw) {
        const parsed = scannersRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        for (const item of parsed) {
          if (!isScannerId(item)) {
            throw new Error(
              `Unknown security scanner '${item}'. Expected one of: gitleaks, osv-scanner, opengrep, trivy, zizmor.`,
            );
          }
        }
        scanners = parsed as ScannerId[];
      }

      if (action === "detect") {
        return detectApplicableScanners(globalPaths, repo);
      }
      if (action === "ensure") {
        return ensureSecurityScanners(globalPaths, repo, {
          ...(scanners !== undefined ? { scanners } : {}),
        });
      }
      if (action === "run") {
        const modeRaw = optionalStringFlag(flags, "mode");
        if (modeRaw !== undefined && modeRaw !== "diff" && modeRaw !== "full") {
          throw new Error(`Invalid security scan mode '${modeRaw}'. Expected 'diff' or 'full'.`);
        }
        const base = optionalStringFlag(flags, "base");
        const opengrepConfig = optionalStringFlag(flags, "opengrep-config");
        const ensure = boolFlag(flags, "ensure");
        return runSecurityScanners(globalPaths, repo, {
          ...(modeRaw !== undefined ? { mode: modeRaw } : {}),
          ...(base !== undefined ? { base } : {}),
          ...(scanners !== undefined ? { scanners } : {}),
          ...(opengrepConfig !== undefined ? { opengrepConfig } : {}),
          ensure,
        });
      }
      throw new Error("Usage: amora-core security <detect|ensure|run>");
    }

    case "test-tiers": {
      if (action === "validate") {
        const repo = requireStringFlag(flags, "repo");
        const configPath = optionalStringFlag(flags, "config");
        const loaded = await loadTestTiersConfig(repo, configPath);
        return { valid: true, path: loaded.path, areas: Object.keys(loaded.config.areas).sort() };
      }
      if (action === "plan") {
        const repo = requireStringFlag(flags, "repo");
        const tierRaw = optionalStringFlag(flags, "tier") as TestTierMode | undefined;
        const base = optionalStringFlag(flags, "base");
        const head = optionalStringFlag(flags, "head");
        const filesRaw = optionalStringFlag(flags, "files");
        const configPath = optionalStringFlag(flags, "config");
        const files = filesRaw
          ? filesRaw
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined;
        return planTestTiers(repo, {
          ...(tierRaw !== undefined ? { tier: tierRaw } : {}),
          ...(base !== undefined ? { base } : {}),
          ...(head !== undefined ? { head } : {}),
          ...(files !== undefined ? { files } : {}),
          ...(configPath !== undefined ? { configPath } : {}),
          isCi: Boolean(process.env["CI"]),
        });
      }
      throw new Error("Usage: amora-core test-tiers <plan|validate>");
    }

    default:
      throw new Error(`Unknown amora-core command group '${group}'.`);
  }
}

async function main(): Promise<void> {
  try {
    const result = await dispatchCoreCommand(process.argv.slice(2));
    process.stdout.write(`${JSON.stringify({ ok: true, data: result }, null, 2)}\n`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    process.stdout.write(`${JSON.stringify({ ok: false, error: message }, null, 2)}\n`);
    process.exitCode = 1;
  }
}

function isCoreEntrypoint(): boolean {
  if (process.argv[1] === undefined) {
    return false;
  }
  try {
    return pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url;
  } catch {
    return pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
  }
}

if (isCoreEntrypoint()) {
  void main();
}
