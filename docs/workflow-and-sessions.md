# Chapter 3 — Workflow, Worktrees, Selective Test Tiers & Cross-AI Sessions

> **Where we are in the story**: Once a project is initialized, every feature, fix, task, or stack update moves through Amora's Three-Act delivery engine — executing safely inside an isolated Git worktree, verifying changes proportionally with selective test tiers, and letting you pause or switch AI assistants at any moment without losing state.

---

## 1. The Three-Act Delivery Lifecycle

Every code-changing delivery (`/amora-project` `new`, `/amora-work`, `/amora-backlog` `Execute`, and `/amora-update`) follows **Plan Big, Execute Small** across three structured acts:

```text
Act 1 (Plan Big)               Execute Small + Verify           Act 2 (Optional)    Act 3 (Deliver)
────────────────               ──────────────────────           ────────────────    ───────────────
Preflight & Context     ──▶    Isolated Git Worktree     ──▶    [UI_REVIEW]   ──▶   L3 Domain Sync
Proportional Wave DAG          Per-Wave `fast` Gates            (snapshots or       Conflict-Safe Rebase
Single Plan Approval           Independent Verifier             live_preview)       Git Finish Policy
+ UI Review Choice             (`affected` + Security)                              Zero-Debris Cleanup
```

### Act 1 — Plan Big

1. **Silent Preflight**: `amora-core preflight` checks CLI integrity, resolves OS locale (`detected_os_locale`), reconciles all 9 AI adapters, runs the cached daily release check, and counts open sessions.
2. **Selective Context Resolution**: `amora-core context resolve` loads ONLY the Level 1 disciplines matching the project's active surface(s), the project's curated Level 2 guides, and relevant Level 3 business domain documents via local SQLite3 FTS5 search — keeping the AI's context window clean and focused.
3. **Proportional Wave Plan**: Amora drafts a plan proportional to the task (concise for a focused fix; wave-ordered task DAG for larger features) with explicit `scope_files`, cross-wave `depends_on`, `verification_command`, and testable **`Given / When / Then`** acceptance criteria persisted via `amora-core session plan`.
4. **Profile-Adapted Visual Planning Brief**: Presents the plan in chat using the user's preferred language and profile (`non_developer` or `developer`), focused strictly on the user's product with zero leaked internal engine jargon.
5. **One-Time Proactive Visual Review Choice (Graphical Surfaces Only)**: For `web`, `mobile-native`, or `desktop` deliveries that create, alter, remove, or fix visible UI (`/amora-work` or `/amora-backlog` `Execute` — omitted on empty greenfield scaffolds), Amora presents a single unified approval menu that proactively recommends inspecting the UI before committing:
   - `live_preview` *(recommended default)* — pause at `UI_REVIEW` with a running local preview and exact navigation instructions before committing
   - `snapshots` — pause at `UI_REVIEW` with captured visual snapshots/screenshots before committing
   - `none` — opt out of visual review and run straight through verification to commit and delivery
   - If you reply with a plain approval without explicitly opting out (`none`), Amora defaults safely to `live_preview` (or `snapshots`) instead of silently skipping `UI_REVIEW`.
6. **Hard Approval Gate**: Zero project files are modified until you explicitly approve the plan (`PLAN_APPROVED`).

### Execute Small (Isolated Autonomous Waves)

- **Isolated Git Worktree**: Work runs inside `~/.amora/worktrees/<project-id>/<session-id>/` on a dedicated branch so your main working tree stays untouched and multiple sessions can run concurrently on the same repository (even across different AI tools).
- **Disjoint Wave Parallelism**: Independent tasks inside the same wave with disjoint `scope_files` can execute in parallel subagents (when supported by the active AI harness), each receiving a secret-sanitized briefing capped at **8 KB UTF-8** (`amora-core session briefing`).
- **Per-Wave `fast` Gate & Checkpoints**: After every wave, Amora executes the **`fast`** verification tier (`strict_zero` or brownfield `no_new_warnings` + build/typecheck + unit tests) and persists sanitized progress to `~/.amora/sessions/<project-id>/<session-id>/`.
- **On-Demand Curation & Silent Cleanup**:
  - If a delivery introduces a new library or technology (even discovered mid-plan or mid-execution), Amora triggers the Level 2 approval gate first — never silently adding unapproved guides or running unrelated general dependency bumps.
  - If changing or removing a feature completely removes a library/technology from the repository, Amora removes its obsolete Level 2 guide silently (`amora-core project remove-l2`).

### Independent Verification (`VERIFYING`)

Before touching `UI_REVIEW` or delivery, a clean-context **Independent Verifier** runs:
1. **Selective `affected` / `full` tests** via `amora-core test-tiers plan --tier affected` (including the critical `smoke` set and automatic fallback to `full` whenever shared/infrastructure triggers are touched).
2. **Diff-scoped on-demand security scanners** (`amora-core security run --mode diff`) covering secrets, CVEs, SAST, containers/IaC, and CI workflows where applicable.
3. **Full `git diff` & Acceptance Audit**: Validates every `Given / When / Then` criterion, secret hygiene, `<repo>/.amora/` purity (`amora-core project validate-purity`), and — for graphical surfaces — an explicit **Anti-AI-Slop, WCAG 2.2 AA & Fluid Motion Audit**.
4. **Programmatic Gate Enforcement**: `amora-core session transition` refuses to exit `VERIFYING` until every planned task and acceptance criterion is marked `verified` via `amora-core session task-update`.

### Act 2 — Optional UI Review (`UI_REVIEW`)

Entered **only** when `ui_review_mode` is `snapshots` or `live_preview`. All changes remain **uncommitted** inside the isolated worktree throughout `UI_REVIEW` and any requested visual or behavioral tweak loop (`UI_REVIEW -> EXECUTING -> VERIFYING -> UI_REVIEW`) — Amora creates a single clean commit only after you explicitly approve the final result.

### Level 3 Sync, Conflict-Safe Rebase & Immediate Cleanup (`L3_SYNC -> COMPLETED`)

1. Updates living Markdown documentation under `<repo>/.amora/skills/level-3/business-domain/` (`SKILL.md`, `references/features/<id>-<slug>.md`, `references/decisions/<id>-<slug>.md`) and rebuilds the disposable local FTS5 index.
2. Deletes the corresponding backlog file under `.amora/backlog/{features,tasks,fixes}/` if the delivery completed a tracked backlog item.
3. Creates **one single clean Conventional Commit** (`en-US`) of the approved changes, rebases cleanly onto the base branch via `amora-core worktree sync` (aborting cleanly with an exact conflict list if conflicts exist), re-verifies, and finishes according to `git_finish_policy` (`feature_branch` or `merge_to_base` × `push_on_finish` true/false, offering guided GitHub/GitLab setup if pushing fails).
4. **Immediate Ephemeral Cleanup**: Deletes the session directory (`~/.amora/sessions/<project-id>/<session-id>/`) and Git worktree (`~/.amora/worktrees/<project-id>/<session-id>/`) immediately upon completion — zero session debris left globally or inside your repository.

### Act 3 — Visual Delivery Brief

Delivers a concise, profile-adapted summary in chat covering what changed, verification results, living documentation updated, and the resulting Git branch/commit state.

---

## 2. Selective Test Tiers (`fast`, `affected`, `full`) & Cross-OS Expansion

Large repositories become painfully slow if every wave runs multi-minute E2E or cross-OS matrices, yet skipping checks blindly causes regressions. Amora solves this with a deterministic, language- and forge-agnostic **selective test-tier planner** (`amora-core test-tiers <plan|validate>`) backed by an optional `<repo>/.amora/test-tiers.json`:

| Tier | When It Runs | What Executes |
| :--- | :--- | :--- |
| **`fast`** | After every wave (inner loop) | Static checks (`0` warnings / `no_new_warnings`), build/typecheck, and fast unit tests |
| **`affected`** | Independent Verifier & PR CI | Maps changed Git files (`git diff`) to affected test areas + mandatory critical **`smoke`** set; skips heavy suites on pure docs-only changes; **fails closed** to `full` on `shared_triggers`, unmapped source files, or unresolvable Git refs |
| **`full`** | Releases, tags, shared/infra refactors | 100% of every test layer, E2E suite, content check, and target OS platform |

### Key Guarantees
- **Dynamic Timeouts**: Computes safe timeouts automatically from `measured_minutes * safety_multiplier + ci_overhead_minutes` instead of arbitrary hardcoded caps.
- **Linux-First Cross-OS Expansion**: Multi-platform repositories can declare `platforms` (`default_platform: "linux"`, `all_platforms`, `cross_os_triggers`). OS-independent edits (docs, Markdown prompts, copy) run only on Linux in `affected` mode, automatically expanding to macOS and Windows runners whenever OS-sensitive files, `shared_triggers`, or `full` runs trigger.
- **Pure Planning (Zero Arbitrary Execution)**: `amora-core test-tiers` strictly validates schema and outputs a deterministic JSON plan — it never invokes arbitrary shell commands from untrusted config files.

---

## 3. Formal Session State Machine

Every active session follows a validated finite state machine enforced by `amora-core session transition`:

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
- Exiting `VERIFYING` requires `areAllTasksVerified === true` in `plan.json`.

---

## 4. Cross-AI Session Resume (`claim-once`)

Every open session stores four compact, sanitized files outside your repository under `~/.amora/sessions/<project-id>/<session-id>/`:

| File | Purpose |
| :--- | :--- |
| `session.json` | Current state, worktree/branch metadata, and `claim` lock (`owner_harness`, `claim_token`, `status: "active" \| "released"`) |
| `plan.json` | Validated wave task DAG and `Given / When / Then` verification verdicts |
| `checkpoints.jsonl` | Append-only, secret-sanitized progress log |
| `handoff.md` | Deterministically regenerated, secret-sanitized resume briefing strictly capped at **8,192 bytes UTF-8** |

### Safe Takeover Across AI Assistants

When you switch from one assistant to another (for example, hitting a quota limit in **Claude Code** and opening **OpenAI Codex** or **Google Antigravity**) and run `/amora-session`:

1. Amora lists up to 5 active sessions without leaking raw session IDs (`sess-...`), letting you choose **Resume** or **Delete**.
2. **Clean release (`status: "released"`)**: If the previous assistant paused cleanly, the new assistant claims ownership immediately and continues from the exact next pending task using `handoff.md`.
3. **Abrupt stop / lock conflict (`status: "active"`)**: If the previous window crashed, hit a rate limit mid-turn, or is still open in another editor, `amora-core session claim` refuses silent concurrent takeover from **any** assistant (including a second window of the same AI) until you explicitly confirm `--force`.

---

**Previous: [← Chapter 2 — Adaptive Experience, Brand Craft & Project Lifecycle](audience-and-experience.md) · Next: [Chapter 4 — Three-Tier Private Skill Architecture →](skills-architecture.md)**
