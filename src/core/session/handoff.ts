import type { SessionRecord, SessionTask } from "../../shared/types.js";
import { sanitizeText } from "../security/sanitizer.js";

export const MAX_BRIEFING_BYTES = 8 * 1024;

export interface SessionPlanDocument {
  readonly schema_version: "1.0";
  readonly summary: string;
  readonly tasks: readonly SessionTask[];
  readonly updated_at: string;
}

export interface CheckpointEntry {
  readonly seq: number;
  readonly timestamp: string;
  readonly state: SessionRecord["state"];
  readonly summary: string;
  readonly actor_harness: SessionRecord["claim"]["owner_harness"];
}

export function enforceUtf8ByteBudget(text: string, maxBytes: number = MAX_BRIEFING_BYTES): string {
  if (Buffer.byteLength(text, "utf8") <= maxBytes) {
    return text;
  }
  const suffix = "\n\n<!-- Truncated deterministically to stay within the 8 KB briefing budget. -->\n";
  const suffixBytes = Buffer.byteLength(suffix, "utf8");
  const targetBytes = Math.max(0, maxBytes - suffixBytes);

  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (Buffer.byteLength(text.slice(0, mid), "utf8") <= targetBytes) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return `${text.slice(0, low).trimEnd()}${suffix}`;
}

export function renderHandoffMarkdown(
  record: SessionRecord,
  plan: SessionPlanDocument | null,
  recentCheckpoints: readonly CheckpointEntry[],
): string {
  const headerLines: string[] = [
    `# Amora Session Handoff — ${record.session_id}`,
    "",
    "## Session Snapshot",
    `- **Command**: \`/amora-${record.command}\``,
    `- **State**: \`${record.state}\``,
    `- **Project**: \`${record.project_id}\` (\`${record.project_root}\`)`,
    `- **Base Branch**: \`${record.base_branch}\``,
  ];

  if (record.feature_branch) {
    headerLines.push(`- **Feature Branch**: \`${record.feature_branch}\``);
  }
  if (record.worktree_path) {
    headerLines.push(`- **Worktree**: \`${record.worktree_path}\``);
  }
  headerLines.push(
    `- **UI Review Mode**: \`${record.ui_review_mode}\``,
    `- **Claim**: \`${record.claim.status}\` (owner: \`${record.claim.owner_harness}\`)`,
    `- **Updated At**: \`${record.updated_at}\``,
  );

  const footerLines: string[] = [];
  if (recentCheckpoints.length > 0) {
    footerLines.push("", "## Recent Checkpoints");
    const tail = recentCheckpoints.slice(-8);
    for (const cp of tail) {
      footerLines.push(`- #${String(cp.seq)} [${cp.state}] (${cp.timestamp}): ${sanitizeText(cp.summary).text}`);
    }
  }
  footerLines.push(
    "",
    "## Resume Instructions",
    `1. Claim the session with \`amora-core session claim --project-id ${record.project_id} --session-id ${record.session_id} --harness <adapter>\` before editing any files.`,
    "2. Inspect the current state and remaining pending tasks above.",
    "3. Continue strictly within the assigned worktree and record checkpoints after each wave.",
    "",
  );

  const headerText = sanitizeText(headerLines.join("\n")).text;
  const footerText = sanitizeText(footerLines.join("\n")).text;

  let planText = "";
  if (plan) {
    const planSummary = typeof plan.summary === "string" ? plan.summary : "";
    const planTasks: readonly SessionTask[] = Array.isArray(plan.tasks) ? plan.tasks : [];
    const taskLines = planTasks.map((task) => {
      const criteria: SessionTask["acceptance_criteria"] = Array.isArray(task.acceptance_criteria)
        ? task.acceptance_criteria
        : [];
      const verifiedCount = criteria.filter((c) => c.verdict === "verified").length;
      const taskTitle = typeof task.title === "string" ? task.title : "";
      return `- [Wave ${String(task.wave)} | ${task.status}] \`${task.id}\`: ${sanitizeText(taskTitle).text} (${String(verifiedCount)}/${String(criteria.length)} criteria verified)`;
    });
    const rawPlanBlock = sanitizeText(
      ["", "## Approved Plan Summary", planSummary, "", "## Task Progress", ...taskLines].join("\n"),
    ).text;

    const fixedBytes = Buffer.byteLength(`${headerText}\n${footerText}`, "utf8");
    const budgetForPlan = Math.max(256, MAX_BRIEFING_BYTES - fixedBytes);
    if (Buffer.byteLength(rawPlanBlock, "utf8") <= budgetForPlan) {
      planText = rawPlanBlock;
    } else {
      // Summarize completed tasks first so pending tasks, checkpoints, and resume instructions stay intact
      const pendingLines = planTasks
        .filter((t) => t.status !== "verified")
        .map((task) => {
          const criteria: SessionTask["acceptance_criteria"] = Array.isArray(task.acceptance_criteria)
            ? task.acceptance_criteria
            : [];
          const verifiedCount = criteria.filter((c) => c.verdict === "verified").length;
          const taskTitle = typeof task.title === "string" ? task.title : "";
          return `- [Wave ${String(task.wave)} | ${task.status}] \`${task.id}\`: ${sanitizeText(taskTitle).text} (${String(verifiedCount)}/${String(criteria.length)} criteria verified)`;
        });
      const verifiedCountTotal = planTasks.length - pendingLines.length;
      const compactSummary = enforceUtf8ByteBudget(
        [
          "",
          "## Approved Plan Summary",
          planSummary,
          "",
          "## Task Progress",
          ...(verifiedCountTotal > 0 ? [`- (${String(verifiedCountTotal)} verified task(s) omitted for brevity)`] : []),
          ...pendingLines,
        ].join("\n"),
        budgetForPlan,
      );
      planText = sanitizeText(compactSummary).text;
    }
  }

  return enforceUtf8ByteBudget(`${headerText}${planText}${footerText}`, MAX_BRIEFING_BYTES);
}

export function renderTaskBriefingMarkdown(
  record: SessionRecord,
  task: SessionTask,
  skillPaths: readonly string[],
): string {
  const lines: string[] = [
    `# Task Briefing — ${task.id}: ${sanitizeText(task.title).text}`,
    "",
    `- **Session**: \`${record.session_id}\``,
    `- **Wave**: ${String(task.wave)}`,
    `- **Worktree**: \`${record.worktree_path ?? record.project_root}\``,
    "",
    "## Scope Files",
    ...(task.scope_files.length > 0
      ? task.scope_files.map((f) => `- \`${f}\``)
      : ["- (See plan scope)"]),
    "",
    "## Required Skills (Load Selectively)",
    ...(skillPaths.length > 0
      ? skillPaths.map((s) => `- \`${s}\``)
      : ["- None specified"]),
    "",
    "## Acceptance Criteria (Given / When / Then)",
  ];

  for (const ac of task.acceptance_criteria) {
    lines.push(
      `- **${ac.id}** (${ac.verdict}): Given ${sanitizeText(ac.given).text}, When ${sanitizeText(ac.when).text}, Then ${sanitizeText(ac.then).text}.`,
    );
  }

  if (task.verification_command) {
    lines.push("", "## Verification Command", "```sh", task.verification_command, "```");
  }

  lines.push("");
  return enforceUtf8ByteBudget(sanitizeText(lines.join("\n")).text, MAX_BRIEFING_BYTES);
}
