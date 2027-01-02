import fs from "node:fs/promises";
import path from "node:path";
import type {
  AdapterId,
  BacklogKind,
  SessionCommandType,
  SessionRecord,
  SessionState,
  SessionTask,
  UiReviewMode,
} from "../../shared/types.js";
import { readJsonIfExists, withFileLock, writeFileAtomic, writeJsonAtomic } from "../fs-atomic.js";
import { removeSessionWorktree } from "../git/worktree.js";
import { generateClaimToken, generateSessionId, toSlug } from "../ids.js";
import { getSessionDir, type AmoraGlobalPaths } from "../paths.js";
import { sanitizeJsonValue, sanitizeText } from "../security/sanitizer.js";
import {
  renderHandoffMarkdown,
  type CheckpointEntry,
  type SessionPlanDocument,
} from "./handoff.js";
import {
  areAllTasksVerified,
  arePriorWavesVerified,
  assertValidTransition,
  isTerminalState,
  validateTaskGraph,
} from "./state-machine.js";

export interface StoredSessionRecord extends SessionRecord {
  readonly paused_from?: SessionState;
}

export interface CreateSessionInput {
  readonly project_id: string;
  readonly project_root: string;
  readonly command: SessionCommandType;
  readonly work_kind?: BacklogKind;
  readonly title?: string;
  readonly label: string;
  readonly base_branch: string;
  readonly owner_harness?: AdapterId | "unknown";
  readonly feature_branch?: string;
  readonly worktree_path?: string;
  readonly ui_review_mode?: UiReviewMode;
  readonly backlog_item_id?: string;
}

export interface ClaimResult {
  readonly ok: boolean;
  readonly session: StoredSessionRecord;
  readonly forced_takeover: boolean;
  readonly message: string;
}

function stripPausedFrom(record: StoredSessionRecord): SessionRecord {
  return {
    schema_version: record.schema_version,
    session_id: record.session_id,
    project_id: record.project_id,
    project_root: record.project_root,
    command: record.command,
    ...(record.work_kind !== undefined ? { work_kind: record.work_kind } : {}),
    ...(record.title !== undefined ? { title: record.title } : {}),
    slug: record.slug,
    state: record.state,
    base_branch: record.base_branch,
    ...(record.feature_branch !== undefined ? { feature_branch: record.feature_branch } : {}),
    ...(record.worktree_path !== undefined ? { worktree_path: record.worktree_path } : {}),
    ui_review_mode: record.ui_review_mode,
    ...(record.backlog_item_id !== undefined ? { backlog_item_id: record.backlog_item_id } : {}),
    claim: record.claim,
    checkpoint_count: record.checkpoint_count,
    created_at: record.created_at,
    updated_at: record.updated_at,
  };
}

function sessionLockDir(globalPaths: AmoraGlobalPaths, projectId: string, sessionId: string): string {
  return path.join(globalPaths.locksDir, `session-${projectId}-${sessionId}.lock`);
}

function sessionPaths(globalPaths: AmoraGlobalPaths, projectId: string, sessionId: string): {
  readonly dir: string;
  readonly recordFile: string;
  readonly planFile: string;
  readonly checkpointsFile: string;
  readonly handoffFile: string;
} {
  const dir = getSessionDir(globalPaths, projectId, sessionId);
  return {
    dir,
    recordFile: path.join(dir, "session.json"),
    planFile: path.join(dir, "plan.json"),
    checkpointsFile: path.join(dir, "checkpoints.jsonl"),
    handoffFile: path.join(dir, "handoff.md"),
  };
}

async function readCheckpoints(checkpointsFile: string): Promise<readonly CheckpointEntry[]> {
  try {
    const raw = await fs.readFile(checkpointsFile, "utf8");
    const entries: CheckpointEntry[] = [];
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) {
        continue;
      }
      entries.push(JSON.parse(trimmed) as CheckpointEntry);
    }
    return entries;
  } catch {
    return [];
  }
}

async function refreshHandoff(
  paths: ReturnType<typeof sessionPaths>,
  record: StoredSessionRecord,
): Promise<void> {
  const [plan, checkpoints] = await Promise.all([
    readJsonIfExists<SessionPlanDocument>(paths.planFile).catch(() => null),
    readCheckpoints(paths.checkpointsFile),
  ]);
  const handoff = renderHandoffMarkdown(record, plan, checkpoints);
  await writeFileAtomic(paths.handoffFile, handoff);
}

export async function createSession(
  globalPaths: AmoraGlobalPaths,
  input: CreateSessionInput,
): Promise<StoredSessionRecord> {
  const sessionId = generateSessionId();
  const now = new Date().toISOString();
  const slug = toSlug(input.label, 48);
  const paths = sessionPaths(globalPaths, input.project_id, sessionId);

  const record: StoredSessionRecord = {
    schema_version: "1.0",
    session_id: sessionId,
    project_id: input.project_id,
    project_root: path.resolve(input.project_root),
    command: input.command,
    ...(input.work_kind !== undefined ? { work_kind: input.work_kind } : {}),
    title: sanitizeText((input.title ?? input.label).trim()).text,
    slug,
    state: "INIT",
    base_branch: input.base_branch,
    ...(input.feature_branch ? { feature_branch: input.feature_branch } : {}),
    ...(input.worktree_path ? { worktree_path: path.resolve(input.worktree_path) } : {}),
    ui_review_mode: input.ui_review_mode ?? "none",
    ...(input.backlog_item_id ? { backlog_item_id: input.backlog_item_id } : {}),
    claim: {
      owner_harness: input.owner_harness ?? "unknown",
      claim_token: generateClaimToken(),
      claimed_at: now,
      status: "active",
    },
    checkpoint_count: 0,
    created_at: now,
    updated_at: now,
  };

  await withFileLock(sessionLockDir(globalPaths, input.project_id, sessionId), async () => {
    await fs.mkdir(paths.dir, { recursive: true });
    await writeJsonAtomic(paths.recordFile, record);
    await refreshHandoff(paths, record);
  });

  return record;
}

export async function loadSession(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  sessionId: string,
): Promise<StoredSessionRecord | null> {
  const paths = sessionPaths(globalPaths, projectId, sessionId);
  return readJsonIfExists<StoredSessionRecord>(paths.recordFile);
}

export async function loadSessionPlan(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  sessionId: string,
): Promise<SessionPlanDocument | null> {
  const paths = sessionPaths(globalPaths, projectId, sessionId);
  return readJsonIfExists<SessionPlanDocument>(paths.planFile);
}

export async function listOpenSessions(
  globalPaths: AmoraGlobalPaths,
  projectIdFilter?: string,
  limit?: number,
): Promise<readonly StoredSessionRecord[]> {
  let projectDirs: readonly string[];
  try {
    projectDirs = (await fs.readdir(globalPaths.sessionsDir)).sort();
  } catch {
    return [];
  }

  const sessions: StoredSessionRecord[] = [];
  for (const projectId of projectDirs) {
    if (projectIdFilter && projectId !== projectIdFilter) {
      continue;
    }
    const projDir = path.join(globalPaths.sessionsDir, projectId);
    let sessionDirs: readonly string[];
    try {
      sessionDirs = (await fs.readdir(projDir)).sort();
    } catch {
      continue;
    }
    for (const sessionId of sessionDirs) {
      const record = await loadSession(globalPaths, projectId, sessionId).catch(() => null);
      if (record && !isTerminalState(record.state)) {
        sessions.push(record);
      }
    }
  }

  sessions.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return limit !== undefined ? sessions.slice(0, Math.max(1, limit)) : sessions;
}

export async function countOpenSessions(globalPaths: AmoraGlobalPaths): Promise<number> {
  const open = await listOpenSessions(globalPaths);
  return open.length;
}

export async function transitionSession(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  sessionId: string,
  nextState: SessionState,
  options: {
    readonly summary?: string;
    readonly ui_review_mode?: UiReviewMode;
    readonly feature_branch?: string;
    readonly worktree_path?: string;
  } = {},
): Promise<StoredSessionRecord> {
  const paths = sessionPaths(globalPaths, projectId, sessionId);
  return withFileLock(sessionLockDir(globalPaths, projectId, sessionId), async () => {
    const current = await readJsonIfExists<StoredSessionRecord>(paths.recordFile);
    if (!current) {
      throw new Error(`Session '${sessionId}' not found for project '${projectId}'.`);
    }

    const withUpdates: StoredSessionRecord = {
      ...current,
      ui_review_mode: options.ui_review_mode ?? current.ui_review_mode,
      ...(options.feature_branch ? { feature_branch: options.feature_branch } : {}),
      ...(options.worktree_path ? { worktree_path: path.resolve(options.worktree_path) } : {}),
    };
    assertValidTransition(withUpdates, nextState);

    if (nextState === "UI_REVIEW" || nextState === "L3_SYNC" || nextState === "COMPLETED") {
      const existingPlan = await readJsonIfExists<SessionPlanDocument>(paths.planFile);
      if (existingPlan && !areAllTasksVerified(existingPlan.tasks)) {
        throw new Error(
          `Cannot transition from ${current.state} to ${nextState} while unverified tasks or acceptance criteria remain.`,
        );
      }
    }

    const now = new Date().toISOString();
    let checkpointCount = withUpdates.checkpoint_count;
    if (options.summary?.trim()) {
      checkpointCount += 1;
      const entry: CheckpointEntry = {
        seq: checkpointCount,
        timestamp: now,
        state: nextState,
        summary: sanitizeText(options.summary.trim()).text,
        actor_harness: withUpdates.claim.owner_harness,
      };
      await fs.appendFile(paths.checkpointsFile, `${JSON.stringify(entry)}\n`, "utf8");
    }

    const updated: StoredSessionRecord = {
      ...stripPausedFrom(withUpdates),
      state: nextState,
      ...(current.state === "PAUSED" && !isTerminalState(nextState) && nextState !== "PAUSED"
        ? {
            claim: {
              ...withUpdates.claim,
              status: "active",
              claimed_at: now,
            },
          }
        : {}),
      ...(nextState === "PAUSED" ? { paused_from: current.state } : {}),
      checkpoint_count: checkpointCount,
      updated_at: now,
    };

    await writeJsonAtomic(paths.recordFile, updated);
    await refreshHandoff(paths, updated);
    return updated;
  });
}

export async function saveSessionPlan(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  sessionId: string,
  summary: string,
  tasks: readonly SessionTask[],
): Promise<SessionPlanDocument> {
  const validation = validateTaskGraph(tasks);
  if (!validation.ok) {
    throw new Error(`Invalid session task graph: ${validation.errors.join("; ")}`);
  }

  const paths = sessionPaths(globalPaths, projectId, sessionId);
  return withFileLock(sessionLockDir(globalPaths, projectId, sessionId), async () => {
    const current = await readJsonIfExists<StoredSessionRecord>(paths.recordFile);
    if (!current) {
      throw new Error(`Session '${sessionId}' not found for project '${projectId}'.`);
    }

    const sanitizedTasks = sanitizeJsonValue(tasks).value;
    const planDoc: SessionPlanDocument = {
      schema_version: "1.0",
      summary: sanitizeText(summary).text,
      tasks: sanitizedTasks,
      updated_at: new Date().toISOString(),
    };
    await writeJsonAtomic(paths.planFile, planDoc);
    await refreshHandoff(paths, current);
    return planDoc;
  });
}

export async function recordCheckpoint(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  sessionId: string,
  summary: string,
): Promise<CheckpointEntry> {
  const paths = sessionPaths(globalPaths, projectId, sessionId);
  return withFileLock(sessionLockDir(globalPaths, projectId, sessionId), async () => {
    const current = await readJsonIfExists<StoredSessionRecord>(paths.recordFile);
    if (!current) {
      throw new Error(`Session '${sessionId}' not found for project '${projectId}'.`);
    }
    const now = new Date().toISOString();
    const seq = current.checkpoint_count + 1;
    const entry: CheckpointEntry = {
      seq,
      timestamp: now,
      state: current.state,
      summary: sanitizeText(summary.trim()).text,
      actor_harness: current.claim.owner_harness,
    };
    await fs.appendFile(paths.checkpointsFile, `${JSON.stringify(entry)}\n`, "utf8");
    const updated: StoredSessionRecord = {
      ...current,
      checkpoint_count: seq,
      updated_at: now,
    };
    await writeJsonAtomic(paths.recordFile, updated);
    await refreshHandoff(paths, updated);
    return entry;
  });
}

export async function updateTaskStatusAndVerdicts(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  sessionId: string,
  taskId: string,
  status: SessionTask["status"],
  criterionUpdates: Readonly<
    Record<string, { readonly verdict: "pending" | "verified" | "failed"; readonly evidence?: string }>
  > = {},
): Promise<SessionPlanDocument> {
  const paths = sessionPaths(globalPaths, projectId, sessionId);
  return withFileLock(sessionLockDir(globalPaths, projectId, sessionId), async () => {
    const [current, plan] = await Promise.all([
      readJsonIfExists<StoredSessionRecord>(paths.recordFile),
      readJsonIfExists<SessionPlanDocument>(paths.planFile),
    ]);
    if (!current || !plan) {
      throw new Error(`Session '${sessionId}' or its plan was not found.`);
    }

    const targetTask = plan.tasks.find((task) => task.id === taskId);
    if (!targetTask) {
      throw new Error(`Task '${taskId}' not found in session '${sessionId}'.`);
    }

    if (
      (status === "in_progress" || status === "verified") &&
      targetTask.wave > 1 &&
      !arePriorWavesVerified(plan.tasks, targetTask.wave)
    ) {
      throw new Error(
        `Wave gate blocked: cannot mark wave ${String(targetTask.wave)} task '${taskId}' as '${status}' until all tasks and criteria in prior waves are verified.`,
      );
    }

    const nextTasks = plan.tasks.map((task) => {
      if (task.id !== taskId) {
        return task;
      }
      return {
        ...task,
        status,
        acceptance_criteria: task.acceptance_criteria.map((ac) => {
          const upd = criterionUpdates[ac.id];
          if (!upd) {
            return ac;
          }
          const sanitizedEvidence =
            upd.evidence !== undefined ? sanitizeText(upd.evidence).text : ac.evidence;
          return {
            ...ac,
            verdict: upd.verdict,
            ...(sanitizedEvidence !== undefined ? { evidence: sanitizedEvidence } : {}),
          };
        }),
      };
    });

    const nextPlan: SessionPlanDocument = {
      ...plan,
      tasks: nextTasks,
      updated_at: new Date().toISOString(),
    };
    await writeJsonAtomic(paths.planFile, nextPlan);
    await refreshHandoff(paths, current);
    return nextPlan;
  });
}

export async function claimSession(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  sessionId: string,
  harness: AdapterId | "unknown",
  force = false,
): Promise<ClaimResult> {
  const paths = sessionPaths(globalPaths, projectId, sessionId);
  return withFileLock(sessionLockDir(globalPaths, projectId, sessionId), async () => {
    const current = await readJsonIfExists<StoredSessionRecord>(paths.recordFile);
    if (!current) {
      throw new Error(`Session '${sessionId}' not found for project '${projectId}'.`);
    }
    if (isTerminalState(current.state)) {
      throw new Error(`Cannot claim terminal session '${sessionId}' in state '${current.state}'.`);
    }

    const STALE_CLAIM_MS = 6 * 60 * 60 * 1000;
    const claimedAtMs = Date.parse(current.claim.claimed_at);
    const isStale = !Number.isNaN(claimedAtMs) && Date.now() - claimedAtMs > STALE_CLAIM_MS;
    const activeConflict = current.claim.status === "active";

    if (activeConflict && !force) {
      return {
        ok: false,
        session: current,
        forced_takeover: false,
        message: isStale
          ? `Session '${sessionId}' has a stale active claim from '${current.claim.owner_harness}' (${current.claim.claimed_at}). Pass --force to take over.`
          : `Session '${sessionId}' is actively claimed by '${current.claim.owner_harness}'. Pass --force to take over.`,
      };
    }

    const now = new Date().toISOString();
    const resumedState: SessionState =
      current.state === "PAUSED" ? (current.paused_from ?? "EXECUTING") : current.state;
    const updated: StoredSessionRecord = {
      ...stripPausedFrom(current),
      state: resumedState,
      claim: {
        owner_harness: harness,
        claim_token: generateClaimToken(),
        claimed_at: now,
        status: "active",
      },
      checkpoint_count: current.checkpoint_count + 1,
      updated_at: now,
    };

    const entry: CheckpointEntry = {
      seq: updated.checkpoint_count,
      timestamp: now,
      state: resumedState,
      summary: activeConflict
        ? `Force takeover from '${current.claim.owner_harness}' by '${harness}'.`
        : `Session claimed by '${harness}'.`,
      actor_harness: harness,
    };
    await fs.appendFile(paths.checkpointsFile, `${JSON.stringify(entry)}\n`, "utf8");
    await writeJsonAtomic(paths.recordFile, updated);
    await refreshHandoff(paths, updated);

    return {
      ok: true,
      session: updated,
      forced_takeover: activeConflict,
      message: activeConflict
        ? `Forced takeover succeeded for '${harness}'.`
        : `Session claimed by '${harness}'.`,
    };
  });
}

export async function releaseSessionClaim(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  sessionId: string,
  summary = "Session paused and claim released for handoff.",
): Promise<StoredSessionRecord> {
  const paths = sessionPaths(globalPaths, projectId, sessionId);
  return withFileLock(sessionLockDir(globalPaths, projectId, sessionId), async () => {
    const current = await readJsonIfExists<StoredSessionRecord>(paths.recordFile);
    if (!current) {
      throw new Error(`Session '${sessionId}' not found for project '${projectId}'.`);
    }
    const now = new Date().toISOString();
    const seq = current.checkpoint_count + 1;
    const updated: StoredSessionRecord = {
      ...current,
      state: "PAUSED",
      paused_from: current.state === "PAUSED" ? (current.paused_from ?? "EXECUTING") : current.state,
      claim: {
        ...current.claim,
        status: "released",
      },
      checkpoint_count: seq,
      updated_at: now,
    };
    const entry: CheckpointEntry = {
      seq,
      timestamp: now,
      state: "PAUSED",
      summary: sanitizeText(summary).text,
      actor_harness: current.claim.owner_harness,
    };
    await fs.appendFile(paths.checkpointsFile, `${JSON.stringify(entry)}\n`, "utf8");
    await writeJsonAtomic(paths.recordFile, updated);
    await refreshHandoff(paths, updated);
    return updated;
  });
}

/**
 * Deletes the ephemeral session folder immediately upon completion or cancellation
 * (Amora never retains historical session debris). Optionally removes the associated worktree.
 */
export async function destroySession(
  globalPaths: AmoraGlobalPaths,
  projectId: string,
  sessionId: string,
  options: { readonly removeWorktree?: boolean; readonly deleteBranch?: boolean } = {},
): Promise<boolean> {
  const paths = sessionPaths(globalPaths, projectId, sessionId);
  return withFileLock(sessionLockDir(globalPaths, projectId, sessionId), async () => {
    const current = await readJsonIfExists<StoredSessionRecord>(paths.recordFile);
    if (!current) {
      return false;
    }

    if (options.removeWorktree && current.worktree_path) {
      await removeSessionWorktree(
        current.project_root,
        current.worktree_path,
        options.deleteBranch ? current.feature_branch : undefined,
      );
    }

    await fs.rm(paths.dir, { recursive: true, force: true });
    // Remove empty parent project session folder if no other sessions exist for it
    const projectSessionsDir = path.dirname(paths.dir);
    try {
      const remaining = await fs.readdir(projectSessionsDir);
      if (remaining.length === 0) {
        await fs.rmdir(projectSessionsDir);
      }
    } catch {
      // Ignore if already removed
    }
    return true;
  });
}
