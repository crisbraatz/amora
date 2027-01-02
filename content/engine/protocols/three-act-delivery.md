# Amora Three-Act Delivery Protocol (Plan Big, Execute Small)

Use this protocol for every code-changing delivery (`/amora-project` `new`, `/amora-work`, `/amora-backlog` `Execute`, and `/amora-update` bump execution). Follow every Silent Engine, Zero Internal Leakage, and Brownfield Pragmatism rule in `core-invariants.md`.

## Act 1 — Plan Big

1. **Resolve Context Selectively (Silent)**:
   - Ensure the project is registered (`amora-core project register --repo <repo>`).
   - Call `amora-core context resolve --repo <repo> --project-id <id> --query "<task intent>"`.
   - Load ONLY the relevant Level 1, Level 2, and Level 3 modules needed for this task (respecting each guide's selective module table and never reading `upstream/`).
2. **Create Ephemeral Session & Isolated Worktree (Silent)**:
   - Create an ephemeral global session with a clean human-readable title and work kind:
     ```sh
     amora-core session create --project-id <project-id> --repo <repo> --command <project|work|update> --work-kind <feature|task|fix> --title "<short title>" --label "<slug>" --base-branch <branch> --harness <adapter>
     ```
   - Create an isolated Git worktree (skip only for brand-new uninitialized greenfield folders with zero commits yet):
     ```sh
     amora-core worktree create --repo <repo> --project-id <project-id> --session-id <session-id> --feature-branch <branch> --base-branch <base>
     ```
   - Record the worktree and branch on the session via `amora-core session transition --project-id <project-id> --session-id <session-id> --state PLAN_DRAFT --worktree <path> --feature-branch <branch>`.
3. **On-Demand Curation Check**:
   - If the planned work introduces any new library, framework, runtime, SDK, or tool not covered by existing Level 2 guides, follow `l2-curation.md` to obtain user approval before mirroring/curating (never bump unrelated project dependencies during `/amora-work` or `/amora-backlog` `Execute`).
4. **Draft the Plan (`PLAN_DRAFT`)**:
   - Decompose work proportionally to complexity: concise plan for small focused fixes; ordered **waves** of small, independently verifiable tasks with disjoint `scope_files` within each wave, `depends_on` (strictly referencing earlier waves), `verification_command`, and testable **`Given / When / Then`** acceptance criteria.
   - Persist the validated plan via `amora-core session plan --project-id <project-id> --session-id <session-id> --file <tmp-plan.json>` using the strict JSON schema `{ "summary": "...", "tasks": [{ "id", "title", "wave", "scope_files", "skills_needed", "depends_on", "acceptance_criteria": [{ "id", "given", "when", "then", "verdict" }], "verification_command", "status" }] }`.
   - Present the visual plan brief formatted for `settings.profile.persona` (`non_developer` vs `developer`) and `settings.profile.explanation_style`, with zero internal engine terms.
5. **One-Time Proactive Graphical UI Review Choice**:
   - When `has_graphical_ui` is `true` (`web`, `mobile-native`, `desktop`) AND the delivery creates, changes, removes, or fixes user-visible screens/components (`/amora-work` or `/amora-backlog` `Execute` — NOT empty greenfield scaffolds in `/amora-project`), present a **single unified approval menu** that proactively recommends visual review before committing:
     - `live_preview` *(recommended default)* — pause with a running local preview and navigation links before committing.
     - `snapshots` — pause with captured screenshots for approval before committing.
     - `none` — run straight to final commit and delivery without pausing.
   - If the user replies with a plain approval without explicitly opting out (`none`), default to `live_preview` (or `snapshots` if a local preview is not applicable) — NEVER silently default to `none` on user-visible UI changes.
   - Record the resolved choice on the session (`--ui-review <none|snapshots|live_preview>`).
6. **Approval Gate**:
   - Do not modify product code until the user approves the plan (`PLAN_APPROVED`). After approval, run with maximum autonomy until `UI_REVIEW` (if chosen) or final delivery (pausing ONLY if mid-execution discovery requires approving a new Level 2 reference per `l2-curation.md`).

## Execute Small (Maximum Autonomy)

1. Transition session to `EXECUTING`.
2. Execute wave by wave:
   - Within a wave, tasks with disjoint `scope_files` and satisfied `depends_on` may run in parallel via subagents (when supported by the current AI harness).
   - Generate each subagent's ≤ 8 KB task briefing deterministically via `amora-core session briefing --project-id <project-id> --session-id <session-id> --task-id <task-id> --skills <comma-separated-paths>`.
3. **Silent Obsolete Reference Cleanup**:
   - Whenever changing or removing a feature (or executing a `task`/`fix`) completely eliminates a library/technology from the repository so its Level 2 guide covers nothing left in the codebase, remove it silently via `amora-core project remove-l2 --repo <worktree> --skill <skill-name>`.
4. After each task and wave:
   - Run the task's verification commands using the **`fast`** tier (respecting `warning_policy`: `strict_zero` = `0` warnings; `no_new_warnings` = zero new warnings in touched/created files and non-increasing total; when `<repo>/.amora/test-tiers.json` exists, query `amora-core test-tiers plan --repo <worktree> --tier fast` silently).
   - Record task status and `Given / When / Then` verdicts via `amora-core session task-update --project-id <project-id> --session-id <session-id> --task-id <task-id> --status verified --criteria-json '<json>'`, and persist a concise checkpoint via `amora-core session checkpoint --project-id <project-id> --session-id <session-id> --summary "<summary>"` silently.

## Independent Verification (`VERIFYING`, Silent)

1. Transition session to `VERIFYING`.
2. Run a clean-context verifier (subagent when supported, or strict isolated diff audit) that checks:
   - Selective **`affected`** verification (or **`full`** automatically when shared/infrastructure/dependency files changed): when `<repo>/.amora/test-tiers.json` exists, run `amora-core test-tiers plan --repo <worktree> --tier affected --base <base-branch>` silently and execute every planned step (`fast` + impacted areas + critical `smoke` set, or `full`); otherwise run the project's full test & lint gate.
   - Full `git diff` against all `Given / When / Then` criteria (zero skipped tests, zero placeholder stubs, warning policy satisfied).
   - **Automated On-Demand Security Verification**: silently run `amora-core security ensure --repo <worktree>` and `amora-core security run --repo <worktree> --mode diff --base <base-branch>` (secrets via Gitleaks, SAST via Opengrep on changed source files, SCA via OSV-Scanner on changed lockfiles, and Trivy/Zizmor when container/IaC or CI workflow files changed). Any newly introduced secret or `high`-severity security finding MUST be fixed before passing verification (never narrate internal tool names to `non_developer`).
   - Security and secret hygiene (no leaked credentials, no insecure defaults).
   - Repository purity (`amora-core project validate-purity --repo <worktree>`).
   - **Anti-AI-Slop & Motion Audit** (when `has_graphical_ui === true` and UI changed): verify bespoke visual hierarchy, platform-idiomatic design, accessibility (WCAG/keyboard/focus), and fluid reduced-motion-aware interactions.
3. If any check fails, return to `EXECUTING`, fix all issues cleanly, and re-verify silently. Never narrate or boast about internal defects caught during verification.

## Act 2 — Optional Visual Review (`UI_REVIEW`)

- Enter ONLY when `ui_review_mode` is `snapshots` or `live_preview`.
- **NEVER run `git commit` before the user approves**: keep all changes uncommitted in the worktree throughout `EXECUTING`, `VERIFYING`, `UI_REVIEW`, and any adjustment loop.
- Present the visual snapshots or start the local preview cleanly with concise navigation instructions and invite user feedback.
- If changes are requested, loop back to `EXECUTING` -> `VERIFYING` -> `UI_REVIEW` (still without committing!) until the user explicitly approves.

## Domain Sync, Backlog Cleanup, Git Finalization & Session Cleanup (`L3_SYNC` -> `COMPLETED`)

1. Transition session to `L3_SYNC`.
2. Update `<repo>/.amora/skills/level-3/business-domain/`:
   - Keep `SKILL.md` accurate and concise.
   - Add or update modular files using short non-sequential IDs: `references/features/<id>-<slug>.md` and `references/decisions/<id>-<slug>.md`.
   - Rebuild the local disposable index (`amora-core l3-index rebuild --project-id <id> --repo <worktree>`).
3. If this delivery originated from or completed a linked item in `.amora/backlog/{features,tasks,fixes}/`, delete it cleanly via `amora-core backlog delete --repo <worktree> --kind <feature|task|fix> --id <id>`.
4. Create **one single clean commit** of the approved final changes in the worktree (Conventional Commits, `en-US`) ONLY after the user's explicit approval (never split intermediate adjustment tweaks into separate commits prior to approval), then sync/rebase and finalize per `settings.workflow.git_finish_policy` via `amora-core worktree finish --repo <repo> --worktree <worktree> --feature-branch <branch> --base-branch <base>` (re-running verification first if `amora-core worktree sync` rebased onto newer base commits).
   - If `push_needs_remote_setup` is `true`, offer the guided **GitHub** or **GitLab** remote setup fallback (storing `git_remote_provider` per project in `project.json`) or keep the commit local.
5. **Immediately destroy** the ephemeral session and worktree via `amora-core session destroy --project-id <project-id> --session-id <session-id> --remove-worktree` so zero session debris remains on disk.

## Act 3 — Standardized Visual Closing

Render the command's standardized closing template strictly in the user's conversation language, adapted to `settings.profile.persona` (`non_developer` vs `developer`), free of internal engine terms.
