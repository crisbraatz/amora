import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MAX_BRIEFING_BYTES,
  renderHandoffMarkdown,
  renderTaskBriefingMarkdown,
} from "../../src/core/session/handoff.js";
import {
  areAllTasksVerified,
  assertValidTransition,
  getReadyTasksForWave,
  validateTaskGraph,
} from "../../src/core/session/state-machine.js";
import type { SessionRecord, SessionTask } from "../../src/shared/types.js";

function sampleRecord(overrides: Partial<SessionRecord> = {}): SessionRecord {
  return {
    schema_version: "1.0",
    session_id: "sess-0001-abcdefgh",
    project_id: "proj-1234567890ab",
    project_root: "/tmp/demo",
    command: "work",
    work_kind: "feature",
    title: "Add billing",
    slug: "add-billing",
    state: "VERIFYING",
    base_branch: "main",
    ui_review_mode: "none",
    claim: {
      owner_harness: "claude",
      claim_token: "a".repeat(32),
      claimed_at: "2027-01-02T00:00:00Z",
      status: "active",
    },
    checkpoint_count: 1,
    created_at: "2027-01-02T00:00:00Z",
    updated_at: "2027-01-02T00:00:00Z",
    ...overrides,
  };
}

function sampleTask(overrides: Partial<SessionTask> = {}): SessionTask {
  return {
    id: "t1",
    title: "Implement core handler",
    wave: 1,
    scope_files: ["src/handler.ts"],
    skills_needed: ["software-testing"],
    depends_on: [],
    acceptance_criteria: [
      {
        id: "ac1",
        given: "valid input",
        when: "handler runs",
        then: "returns 200",
        verdict: "pending",
      },
    ],
    status: "pending",
    ...overrides,
  };
}

await describe("session state machine and handoff", async () => {
  await it("enforces valid transitions and blocks UI_REVIEW when ui_review_mode is none", () => {
    assert.throws(() => {
      assertValidTransition(sampleRecord({ state: "VERIFYING", ui_review_mode: "none" }), "UI_REVIEW");
    }, /ui_review_mode/);

    assert.doesNotThrow(() => {
      assertValidTransition(
        sampleRecord({ state: "VERIFYING", ui_review_mode: "snapshots" }),
        "UI_REVIEW",
      );
    });

    assert.throws(() => {
      assertValidTransition(sampleRecord({ state: "COMPLETED" }), "EXECUTING");
    }, /Invalid session state transition/);
  });

  await it("validates wave task graphs and detects cycles and backward wave dependencies", () => {
    const okGraph = validateTaskGraph([
      sampleTask({ id: "t1", wave: 1 }),
      sampleTask({ id: "t2", wave: 2, depends_on: ["t1"] }),
    ]);
    assert.equal(okGraph.ok, true);
    assert.deepEqual(okGraph.waves, [1, 2]);

    const cycleGraph = validateTaskGraph([
      sampleTask({ id: "a", wave: 1, depends_on: ["b"] }),
      sampleTask({ id: "b", wave: 1, depends_on: ["a"] }),
    ]);
    assert.equal(cycleGraph.ok, false);
    assert.ok(cycleGraph.errors.some((e) => e.includes("Cyclic")));

    const backwardWave = validateTaskGraph([
      sampleTask({ id: "a", wave: 1, depends_on: ["b"] }),
      sampleTask({ id: "b", wave: 2 }),
    ]);
    assert.equal(backwardWave.ok, false);

    // Same-wave dependency must fail (deps must belong to an earlier wave)
    const sameWaveDep = validateTaskGraph([
      sampleTask({ id: "a", wave: 1, scope_files: ["src/a.ts"] }),
      sampleTask({ id: "b", wave: 1, scope_files: ["src/b.ts"], depends_on: ["a"] }),
    ]);
    assert.equal(sameWaveDep.ok, false);
    assert.ok(sameWaveDep.errors.some((e) => e.includes("same-or-later wave")));

    // Overlapping scope_files in the same wave must fail (normalized POSIX/Win separators)
    const overlapWave = validateTaskGraph([
      sampleTask({ id: "a", wave: 1, scope_files: ["./src/shared.ts"] }),
      sampleTask({ id: "b", wave: 1, scope_files: ["src\\shared.ts"] }),
    ]);
    assert.equal(overlapWave.ok, false);
    assert.ok(overlapWave.errors.some((e) => e.includes("overlapping scope_file")));

    // Invalid status / verdict / empty acceptance criteria must fail
    const badEnums = validateTaskGraph([
      sampleTask({
        id: "bad",
        status: "done" as unknown as SessionTask["status"],
        acceptance_criteria: [
          {
            id: "ac1",
            given: " ",
            when: "w",
            then: "t",
            verdict: "ok" as unknown as SessionTask["acceptance_criteria"][number]["verdict"],
          },
        ],
      }),
    ]);
    assert.equal(badEnums.ok, false);
    assert.ok(badEnums.errors.some((e) => e.includes("invalid status")));
    assert.ok(badEnums.errors.some((e) => e.includes("incomplete acceptance criterion")));
    assert.ok(badEnums.errors.some((e) => e.includes("invalid verdict")));

    // Wave 2 MUST remain blocked until every Wave 1 task AND acceptance criterion is verified
    const blockedWave2 = getReadyTasksForWave(
      [
        sampleTask({ id: "t1", wave: 1, status: "verified" }),
        sampleTask({ id: "t2", wave: 2, depends_on: ["t1"], status: "pending" }),
      ],
      2,
    );
    assert.equal(blockedWave2.length, 0);

    const ready = getReadyTasksForWave(
      [
        sampleTask({
          id: "t1",
          wave: 1,
          status: "verified",
          acceptance_criteria: [
            { id: "ac1", given: "valid input", when: "handler runs", then: "returns 200", verdict: "verified" },
          ],
        }),
        sampleTask({ id: "t2", wave: 2, depends_on: ["t1"], status: "pending" }),
      ],
      2,
    );
    assert.equal(ready.length, 1);
    assert.equal(ready[0]?.id, "t2");

    assert.equal(areAllTasksVerified([sampleTask({ status: "verified" })]), false);
    assert.equal(
      areAllTasksVerified([
        sampleTask({
          status: "verified",
          acceptance_criteria: [
            { id: "ac1", given: "g", when: "w", then: "t", verdict: "verified" },
          ],
        }),
      ]),
      true,
    );
  });

  await it("caps handoff.md and task briefings strictly at 8 KB UTF-8 and redacts secrets", () => {
    const hugeSummary = `Token ghp_1234567890abcdefghij1234567890 ${"detail ".repeat(3000)}`;
    const handoff = renderHandoffMarkdown(
      sampleRecord(),
      {
        schema_version: "1.0",
        summary: hugeSummary,
        tasks: Array.from({ length: 30 }, (_, idx) =>
          sampleTask({
            id: `t${String(idx + 1)}`,
            title: `Completed step ${String(idx + 1)} with verbose detail`,
            wave: idx < 25 ? 1 : 2,
            status: idx < 25 ? "verified" : "pending",
          }),
        ),
        updated_at: "2027-01-02T00:00:00Z",
      },
      [
        {
          seq: 1,
          timestamp: "2027-01-02T00:01:00Z",
          state: "EXECUTING",
          actor_harness: "claude",
          summary: "Wave 1 verified and ready for Wave 2",
        },
      ],
    );
    assert.ok(Buffer.byteLength(handoff, "utf8") <= MAX_BRIEFING_BYTES);
    assert.ok(!handoff.includes("ghp_1234567890"));
    assert.ok(handoff.includes("[REDACTED:TOKEN]"));
    // Reserved tail sections (checkpoints + exact resume instructions) must never be truncated away
    assert.ok(handoff.includes("## Recent Checkpoints"));
    assert.ok(handoff.includes("Wave 1 verified and ready for Wave 2"));
    assert.ok(handoff.includes("## Resume Instructions"));
    assert.ok(handoff.includes("--project-id proj-1234567890ab"));
    assert.ok(handoff.includes("--session-id sess-0001-abcdefgh"));

    const taskBrief = renderTaskBriefingMarkdown(
      sampleRecord(),
      sampleTask({ title: `Task ${"x".repeat(12000)}` }),
      ["/skills/l1/SKILL.md"],
    );
    assert.ok(Buffer.byteLength(taskBrief, "utf8") <= MAX_BRIEFING_BYTES);
  });

  await it("renders handoff defensively when a malformed plan omits summary or tasks", () => {
    const malformedPlan = {
      schema_version: "1.0",
      updated_at: "2027-01-02T00:00:00Z",
    } as unknown as Parameters<typeof renderHandoffMarkdown>[1];

    const handoff = renderHandoffMarkdown(sampleRecord(), malformedPlan, []);
    assert.ok(handoff.includes("# Amora Session Handoff"));
    assert.ok(handoff.includes("## Approved Plan Summary"));
  });
});
