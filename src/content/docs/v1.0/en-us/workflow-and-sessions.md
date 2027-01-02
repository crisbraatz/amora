---
title: Workflow, Worktrees, Selective Test Tiers & Cross-AI Sessions
description: Three-Act delivery lifecycle, isolated Git worktrees, wave execution, fast/affected/full test tiers, formal state machine, and claim-once cross-AI resume.
version: v1.0
locale: en-us
docSlug: workflow-and-sessions
chapter: 3
order: 3
---

> **Where we are in the story**: Once a project is initialized, every feature, fix, task, or stack update moves through Amora's Three-Act delivery engine — executing safely inside an isolated Git worktree, verifying proportionally with selective test tiers, and letting you switch AI assistants at any moment without losing state.

## 1. The Three-Act Delivery Lifecycle

Every code-changing delivery follows **Plan Big, Execute Small** across three structured acts:

```text
Act 1 (Plan Big)               Execute Small + Verify           Act 2 (Optional)    Act 3 (Deliver)
────────────────               ──────────────────────           ────────────────    ───────────────
Preflight & Context     ──▶    Isolated Git Worktree     ──▶    [UI_REVIEW]   ──▶   L3 Domain Sync
Proportional Wave DAG          Per-Wave `fast` Gates            (snapshots or       Conflict-Safe Rebase
Single Plan Approval           Independent Verifier             live_preview)       Git Finish Policy
+ UI Review Choice             (`affected` + Security)                              Zero-Debris Cleanup
```

### Act 1 — Plan Big

1. **Silent Preflight & Selective Context**: Checks CLI integrity, reconciles all 9 AI adapters, and loads only the domain, stack, and business-domain guides matching the active project surface and intent.
2. **Proportional Wave Plan**: Drafts a wave-ordered task DAG with disjoint `scope_files`, cross-wave `depends_on`, `verification_command`, and testable **`Given / When / Then`** acceptance criteria.
3. **One-Time Visual Review Choice (Graphical Surfaces Only)**: Ask once during planning whether to inspect visual output via `none`, `snapshots`, or `live_preview`.
4. **Hard Approval Gate**: Zero project files are modified until you explicitly approve the plan (`PLAN_APPROVED`).

### Execute Small & Independent Verification

- **Isolated Git Worktree**: Runs inside `~/.amora/worktrees/<project-id>/<session-id>/` on a dedicated branch so your main checkout stays clean and parallel sessions never collide.
- **Per-Wave `fast` Gates & Checkpoints**: Executes fast static/unit verification after each wave and persists secret-sanitized checkpoints.
- **Independent Verifier (`VERIFYING`)**: Audits the full `git diff`, runs selective `affected` or `full` tests, runs diff-scoped security scanners, verifies repository purity, and performs Anti-AI-Slop/WCAG/motion audits when UI changed.
- **Immediate Cleanup (`L3_SYNC -> COMPLETED`)**: Updates living business-domain docs, removes any completed backlog item, syncs/rebases cleanly onto the base branch, applies your Git finish policy, and deletes the ephemeral session folder and Git worktree immediately.

## 2. Selective Test Tiers (`fast`, `affected`, `full`) & Cross-OS Expansion

Backed by an optional `<repo>/.amora/test-tiers.json`, `amora-core test-tiers` computes proportional test plans without executing untrusted shell commands:

| Tier | When It Runs | What Executes |
| :--- | :--- | :--- |
| **`fast`** | After every wave (inner loop) | Static checks (`strict_zero` or `no_new_warnings`), build/typecheck, and fast unit tests |
| **`affected`** | Independent Verifier & PR CI | Diff-mapped affected test areas + critical **`smoke`** set; skips heavy suites on pure docs-only changes; fails closed to `full` on `shared_triggers` or unmapped source files |
| **`full`** | Releases, tags, shared/infra refactors | 100% of every test layer, E2E suite, and target OS platform |

Multi-platform repositories can declare Linux-first cross-OS expansion so OS-independent edits run quickly on Linux and automatically fan out to macOS and Windows when OS-sensitive paths change.

## 3. Formal Session State Machine

Every active session follows a deterministic state machine enforced by `amora-core session transition`:

```text
INIT ──▶ INTERVIEW ──▶ STACK_CURATION ──▶ PLAN_DRAFT ──▶ PLAN_APPROVED
                                                               │
                                                               ▼
COMPLETED ◀── L3_SYNC ◀── [UI_REVIEW] ◀── VERIFYING ◀──── EXECUTING
                              │               ▲
                              └───────────────┘ (feedback loop)

Any active state ◀──▶ PAUSED
Any non-terminal state ──▶ CANCELLED
```

- `UI_REVIEW` is programmatically blocked when `ui_review_mode === "none"`.
- Exiting `VERIFYING` requires every planned task and acceptance criterion to be marked `verified`.

## 4. Cross-AI Session Resume (`claim-once`)

Active sessions live outside your repository under `~/.amora/sessions/<project-id>/<session-id>/` using four compact files: `session.json` (lock & state), `plan.json` (task DAG & verdicts), `checkpoints.jsonl` (sanitized log), and `handoff.md` (deterministically regenerated resume briefing capped at **8,192 bytes UTF-8**).

When you switch assistants (for instance, from **Claude Code** to **OpenAI Codex** or **Google Antigravity**) and run `/amora-session`:

1. **Clean release (`status: "released"`)**: The new assistant claims ownership immediately and resumes from the exact next pending task.
2. **Active lock conflict (`status: "active"`)**: If the previous window hit a quota limit mid-turn or crashed, `amora-core session claim` refuses silent takeover until you explicitly confirm `--force`.
