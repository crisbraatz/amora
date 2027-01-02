import type { SessionRecord, SessionState, SessionTask } from "../../shared/types.js";

const ALLOWED_TRANSITIONS: Readonly<Record<SessionState, readonly SessionState[]>> = {
  INIT: ["INTERVIEW", "STACK_CURATION", "PLAN_DRAFT", "EXECUTING", "PAUSED", "CANCELLED"],
  INTERVIEW: ["STACK_CURATION", "PLAN_DRAFT", "PAUSED", "CANCELLED"],
  STACK_CURATION: ["PLAN_DRAFT", "PAUSED", "CANCELLED"],
  PLAN_DRAFT: ["PLAN_APPROVED", "INTERVIEW", "PAUSED", "CANCELLED"],
  PLAN_APPROVED: ["EXECUTING", "PAUSED", "CANCELLED"],
  EXECUTING: ["VERIFYING", "PLAN_DRAFT", "PAUSED", "CANCELLED"],
  VERIFYING: ["UI_REVIEW", "L3_SYNC", "EXECUTING", "COMPLETED", "PAUSED", "CANCELLED"],
  UI_REVIEW: ["L3_SYNC", "EXECUTING", "COMPLETED", "PAUSED", "CANCELLED"],
  L3_SYNC: ["COMPLETED", "PAUSED", "CANCELLED"],
  PAUSED: [
    "INIT",
    "INTERVIEW",
    "STACK_CURATION",
    "PLAN_DRAFT",
    "PLAN_APPROVED",
    "EXECUTING",
    "VERIFYING",
    "UI_REVIEW",
    "L3_SYNC",
    "CANCELLED",
  ],
  COMPLETED: [],
  CANCELLED: [],
};

export function isTerminalState(state: SessionState): boolean {
  return state === "COMPLETED" || state === "CANCELLED";
}

export function canTransitionState(from: SessionState, to: SessionState): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertValidTransition(
  record: SessionRecord,
  target: SessionState,
): void {
  if (!canTransitionState(record.state, target)) {
    throw new Error(`Invalid session state transition: '${record.state}' -> '${target}'.`);
  }
  if (target === "UI_REVIEW" && record.ui_review_mode === "none") {
    throw new Error("Cannot enter UI_REVIEW when ui_review_mode is 'none'.");
  }
}

export interface TaskGraphValidation {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly waves: readonly number[];
}

const VALID_TASK_STATUSES = new Set(["pending", "in_progress", "verified", "failed"]);
const VALID_VERDICTS = new Set(["pending", "verified", "failed"]);

export function validateTaskGraph(tasks: readonly SessionTask[]): TaskGraphValidation {
  const errors: string[] = [];
  const byId = new Map<string, SessionTask>();
  const waveScopeOwners = new Map<number, Map<string, string>>();

  for (const task of tasks) {
    if (byId.has(task.id)) {
      errors.push(`Duplicate task ID '${task.id}'.`);
    }
    byId.set(task.id, task);
    if (!Number.isInteger(task.wave) || task.wave < 1) {
      errors.push(`Task '${task.id}' has invalid wave number ${String(task.wave)} (must be >= 1).`);
    }
    if (!VALID_TASK_STATUSES.has(task.status)) {
      errors.push(`Task '${task.id}' has invalid status '${task.status}'.`);
    }
    const criteria = task.acceptance_criteria;
    if (criteria.length === 0) {
      errors.push(`Task '${task.id}' must define at least one Given/When/Then acceptance criterion.`);
    } else {
      for (const ac of criteria) {
        if (!ac.id.trim() || !ac.given.trim() || !ac.when.trim() || !ac.then.trim()) {
          errors.push(`Task '${task.id}' has incomplete acceptance criterion '${ac.id || "(missing id)"}'.`);
        }
        if (!VALID_VERDICTS.has(ac.verdict)) {
          errors.push(`Task '${task.id}' criterion '${ac.id}' has invalid verdict '${ac.verdict}'.`);
        }
      }
    }

    let owners = waveScopeOwners.get(task.wave);
    if (!owners) {
      owners = new Map<string, string>();
      waveScopeOwners.set(task.wave, owners);
    }
    for (const rawFile of task.scope_files) {
      const normalized = rawFile.replace(/\\/g, "/").replace(/^\.\//, "").trim();
      if (!normalized) {
        continue;
      }
      const existingOwner = owners.get(normalized);
      if (existingOwner && existingOwner !== task.id) {
        errors.push(
          `Wave ${String(task.wave)} has overlapping scope_file '${normalized}' between tasks '${existingOwner}' and '${task.id}'.`,
        );
      } else {
        owners.set(normalized, task.id);
      }
    }
  }

  for (const task of tasks) {
    for (const depId of task.depends_on) {
      const dep = byId.get(depId);
      if (!dep) {
        errors.push(`Task '${task.id}' depends on missing task '${depId}'.`);
        continue;
      }
      if (dep.wave >= task.wave) {
        errors.push(
          `Task '${task.id}' (wave ${String(task.wave)}) cannot depend on same-or-later wave task '${depId}' (wave ${String(dep.wave)}).`,
        );
      }
    }
  }

  // Cycle detection via 3-color DFS
  const color = new Map<string, "visiting" | "visited">();
  const visit = (id: string, stack: string[]): void => {
    color.set(id, "visiting");
    const task = byId.get(id);
    if (task) {
      for (const depId of task.depends_on) {
        if (!byId.has(depId)) {
          continue;
        }
        const state = color.get(depId);
        if (state === "visiting") {
          errors.push(`Cyclic dependency detected involving '${[...stack, id, depId].join(" -> ")}'.`);
        } else if (state === undefined) {
          visit(depId, [...stack, id]);
        }
      }
    }
    color.set(id, "visited");
  };

  for (const id of byId.keys()) {
    if (!color.has(id)) {
      visit(id, []);
    }
  }

  const waves = [...new Set(tasks.map((t) => t.wave))].sort((a, b) => a - b);
  return {
    ok: errors.length === 0,
    errors,
    waves,
  };
}

export function isTaskFullyVerified(task: SessionTask): boolean {
  return (
    task.status === "verified" &&
    task.acceptance_criteria.every((criterion) => criterion.verdict === "verified")
  );
}

export function arePriorWavesVerified(tasks: readonly SessionTask[], wave: number): boolean {
  return tasks
    .filter((task) => task.wave < wave)
    .every((task) => isTaskFullyVerified(task));
}

export function getReadyTasksForWave(
  tasks: readonly SessionTask[],
  wave: number,
): readonly SessionTask[] {
  if (!arePriorWavesVerified(tasks, wave)) {
    return [];
  }
  const verifiedIds = new Set(tasks.filter((t) => isTaskFullyVerified(t)).map((t) => t.id));
  return tasks.filter(
    (task) =>
      task.wave === wave &&
      task.status === "pending" &&
      task.depends_on.every((depId) => verifiedIds.has(depId)),
  );
}

export function areAllTasksVerified(tasks: readonly SessionTask[]): boolean {
  if (tasks.length === 0) {
    return true;
  }
  return tasks.every((task) => isTaskFullyVerified(task));
}
