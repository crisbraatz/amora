# /amora-work

Execute a direct delivery (`feature` [add/change/remove], `task`, or `fix`) through planning, isolated execution, independent verification, optional visual review, and clean delivery.

## Scope Boundary

This command executes **direct engineering deliveries** (`feature`, `task`, or `fix`).
- **NEVER creates backlog items**: users invoking `/amora-work` are executing directly (to record items for later without implementing, direct them to `/amora-backlog`). However, when a delivery was started from `/amora-backlog` (`Execute`) or completes a linked backlog item, delete that item automatically upon completion.
- **NEVER performs general dependency bumps**: updating existing project dependencies belongs strictly to `/amora-update`. If this delivery requires a **new library**, install its latest stable LTS/STS version compatible with the project; if that new library requires updating a single existing dependency for compatibility, bump ONLY that minimum dependency.
- **NEVER auto-dispatch another `/amora*` command**: if the user asks to record a backlog idea without executing, resume a paused session, change global settings, initialize a project, audit code, or run general dependency bumps, refuse and render **Stage 0C**.
- **NEVER leak internal terms** (`L1`/`L2`/`L3`, `.amora/`, `amora-core`, `skill-architect`, `born-green`, `worktree`, `Act 1/2/3`, session IDs, verifier bug stories) to ANY profile.

## Silent Execution Setup

1. Run `amora-core preflight` and read `core-invariants.md`, `l2-curation.md`, and `three-act-delivery.md` from `~/.amora/engine/protocols/`.
2. Run `amora-core settings get`. If `onboarding_completed` is `false`, complete the 3-step onboarding in `core-invariants.md` first, then continue here.
3. Inspect the current directory via `amora-core project inspect --repo "<cwd>"`:
   - If the user passed an out-of-scope request → render **Stage 0C** and stop.
   - If `classification !== "already_initialized"` → call `amora-core project recent --limit 5` and render **Stage 0A** to pick a target project.
   - If `classification === "already_initialized"` → resolve project status (`amora-core project status --repo "<cwd>"`):
     - If the user gave clear compatible intent (e.g., `/amora-work add social login`, `/amora-work fix checkout 500 error`, `/amora-work refactor cache layer`, `/amora-work remove legacy report`) → skip **Stage 0B** and jump straight to **Stage 1** for the detected type.
     - Otherwise → render **Stage 0B**.

## Literal Output Templates

Translate faithfully into the user's conversation language. Keep entry menus unified; vary alignment vocabulary, plan depth, technical reference proposals, and closing summary by `settings.profile.persona` (`non_developer` vs `developer`).

### Stage 0A — Called Outside Any Project

> 🛠️ **Which project should we work on?**
> Current folder: `<cwd>` *(not a configured project)*
>
> *(If registered projects exist, list up to the 5 most recent:)*
> 1. **`<project-1>`** — `<repo_root-1>`
> 2. **`<project-2>`** — `<repo_root-2>`
>
> **Options:**
> - **`1–5`** — select one of the projects above
> - **`other`** — provide the path to another configured project
>
> 💡 **Recommendation:** `<if projects exist: "Choose a project above to start working." | else: "Set up your first project using /amora-project.">`

If the provided path is not initialized, tell the user cleanly and suggest `/amora-project <path>`.

### Stage 0B — Called Inside a Project (No Text or Ambiguous Text)

> 🛠️ **What should we work on in `<project-name>`?**
> Choose the type of work to execute now:
>
> 1. **Feature** — create, change, or remove a product capability.
> 2. **Task** — execute a technical improvement, refactoring, architecture work, or maintenance.
> 3. **Fix** — diagnose and resolve a bug, regression, or failure.
>
> 💡 **Recommendation:** `<if fixes_high > 0: "There are <fixes_high> critical (high) fix(es) in the backlog — choose Fix (3) or launch them directly from /amora-backlog." | else if any backlog items exist: "There are <total_backlog> planned item(s) waiting in the backlog — run /amora-backlog to execute one of them, or choose 1, 2, or 3 to start something new now." | else: "Choose Feature (1) to build a new capability.">`

#### Feature Sub-Menu *(only when user picked `1. Feature` without specifying create, change, or remove)*

> 🧩 **Which action for this feature?**
>
> 1. **Create** — build a brand-new capability.
> 2. **Change** — evolve or modify an existing capability.
> 3. **Remove** — retire an existing capability, cleanly removing code, screens, routes, tests, and docs.
>
> 💡 **Recommendation:** `<if backlog_counts.features > 0 and 0 documented features: "There are <backlog_counts.features> planned feature(s) waiting in the backlog — run /amora-backlog to execute one of them, or choose Create (1) to start a different brand-new capability." | else if backlog_counts.features > 0: "There are <backlog_counts.features> planned feature(s) waiting in /amora-backlog — or choose 1 to build something new, 2 to change, or 3 to remove an existing capability." | else if 0 documented features: "Create (1) — no features are documented in this project yet." | else: "Choose 1 to build new, 2 to modify, or 3 to remove an existing capability.">`

When **`2. Change`** or **`3. Remove`** is chosen without naming a feature, list up to the **5 most recent documented features** from the project's domain docs plus an option to type another feature name.

### Stage 0C — Out-of-Scope Request (Strict · Zero Auto-Dispatch)

Choose `<correct-command>` strictly from the 8 canonical commands: `/amora-backlog` (save/edit/remove planned items without implementing now), `/amora-project` (new/onboard), `/amora-session` (resume/delete session), `/amora-update` (update stack versions), `/amora-audit` (read-only audit), `/amora-config` (global preferences), or `/amora` (status). Never invent or reference any other command name.

> ⚠️ **Outside the scope of `/amora-work`**
> This command executes deliveries directly (`feature`, `task`, or `fix`).
>
> To `<short description of user request>`, run **`<correct-command>`**.

---

### Stage 1 — Alignment / Diagnosis *(respects `settings.profile.question_style`: `grouped` vs `one_by_one`)*

Skip any question already answered in the initial prompt or pre-filled from `/amora-backlog`. Adapt vocabulary for `non_developer` (no raw engineering jargon).

- **`Feature — Create`:**
  1. **What should this feature do and who is it for?**
  2. **Which important rules or edge cases must it handle?** *(Validations, permissions, empty/error states.)*
  3. **Any visual, flow, or constraint preferences?** *(Optional)*
- **`Feature — Change`:**
  1. **What exactly should change in this feature?**
  2. **What must keep working unchanged without regression?**
- **`Feature — Remove`:**
  1. **Confirm removing `<feature>` completely (including UI, routes, and tests)?**
  2. **Is there any data, redirect, or replacement behavior that must stay?** *(Or "remove everything".)*
- **`Task`:**
  1. **What is the technical goal and expected outcome?** *(Refactoring, performance, architecture, CI/tests.)*
  2. **Any compatibility constraints or areas that must stay untouched?** *(Optional)*
- **`Fix`** *(proportional to complexity — if the failure/reproduction is already clear from the codebase or user report, diagnose root cause directly without bureaucratic questions!)*:
  1. **What is happening vs what should happen?** *(Include error output or reproduction steps if available.)*
  2. **Any specific constraints or urgency for this fix?** *(Optional)*

---

### Stage 1.5 — On-Demand Technical Reference Curation & Silent Cleanup

Applies identically to `/amora-work` and executions launched via `/amora-backlog`:
- **Addition (approval required)**: whenever the delivery introduces a new library, framework, runtime, SDK, or tool not yet covered by the project's technical references — **whether identified during alignment, during planning, or mid-execution** — pause briefly and follow `l2-curation.md` to present the official-sources approval block formatted for `settings.profile.persona` (`non_developer` plain summary · `developer` `Category · Area · Official source · Status` table) before curating/mirroring.
- **Removal (100% silent, zero user interruption)**: whenever **removing** or **changing** a feature (or executing a `task`/`fix`) completely removes a library/technology from the repository so its technical reference no longer covers anything in the codebase, remove it silently via `amora-core project remove-l2 --repo "<worktree>" --skill "<skill-name>"`.

---

### Stage 2 — Visual Plan for Approval (1 Main Pause)

Prepare the session and validated wave plan silently per `three-act-delivery.md` (`amora-core session create --project-id <id> --repo <repo> --command work --work-kind <feature|task|fix> --title "<title>" ...`, `amora-core worktree create`, `amora-core session plan`). Present the plan adapted to `settings.profile.persona`:

If `settings.profile.persona === "non_developer"`:

> 📐 **Plan before we start — `<title>`**
> Here is what will change in your application:
>
> **What will be done:**
> `<Plain bullet summary of the behavior/screens/flow being created, changed, fixed, or removed.>`
>
> **How we'll make sure everything stays solid:**
> `<1–2 lines explaining automated tests and checks so existing behavior stays intact.>`
>
> *(When any `feature` [create/change/remove], `task`, or `fix` creates, changes, removes, or fixes user-visible graphical UI — unified approval + visual review menu:)*
> **Ready to begin?**
> 1. **Approve and run locally for visual review before finishing** *(Recommended)*
> 2. **Approve and show screenshots before finishing**
> 3. **Approve and finish automatically without pausing**
> 4. **Adjust something in the plan first**
>
> *(When no graphical UI changes:)*
> **Ready to begin?**
> 1. **Approve and start**
> 2. **Adjust something in the plan**

If `settings.profile.persona === "developer"`:

> 📐 **Technical plan — `<title>`**
> `[<feature:add|change|remove | task | fix>]` · `<project-name>`
>
> **Approach:** `<concise solution / root cause / contracts / flow (short diagram if helpful).>`
>
> | Dimension | Detail |
> | :--- | :--- |
> | **Scope / Blast radius** | `<files, modules, routes, or contracts impacted>` |
> | **Planned verification** | `<new tests + selective test tier (fast → affected/full)>` |
> | **Risks / notes** | `<edge cases, migrations, or "low risk">` |
>
> *(When any `feature` [create/change/remove], `task`, or `fix` creates, changes, removes, or fixes user-visible graphical UI — unified approval + proactive visual review menu:)*
> **Confirm & visual review:**
> 1. **Approve and pause with local preview before committing** *(Recommended for UI changes)*
> 2. **Approve and pause with snapshots before committing**
> 3. **Approve and finish directly** *(skip visual review pause)*
> 4. **Adjust plan first**
>
> *(When no graphical UI changes:)*
> **Confirm?**
> 1. **Approve and start execution**
> 2. **Adjust plan first**

- **Safe UI-review default**: When any `feature`, `task`, or `fix` creates, changes, removes, or fixes user-visible graphical UI and the user replies with a plain approval (e.g., *"Approved"* / *"Go ahead"*) without explicitly choosing option `3` (skip visual review), default to `live_preview` (or `snapshots` if a local server/preview is not applicable) — NEVER silently skip visual review.

---

### Stage 3 — Autonomous Execution & Independent Verification (Silent)

Execute per `three-act-delivery.md`:
- Wave-by-wave execution in the isolated worktree with `fast` verification per wave.
- Clean-context independent verification running `affected` (or `full` on shared/infra changes), checking criteria, security, purity (`amora-core project validate-purity`), and anti-AI-slop/accessibility/motion when UI changed.
- Honor the project's `warning_policy` (`strict_zero` = `0` warnings; `no_new_warnings` on brownfield legacy repos = zero new warnings in touched/added files and total warning count never increases).
- **Never** narrate internal logs, worktrees, or verifier defects caught and fixed behind the scenes.

---

### Stage 4 — Optional Visual Review *(only when Snapshots or Local preview was chosen/defaulted in Stage 2)*

- **NEVER commit before user approval**: Keep all changes uncommitted while presenting the visual review and while applying any user-requested adjustments (`UI_REVIEW -> EXECUTING -> VERIFYING -> UI_REVIEW`). Create the single final commit ONLY after the user chooses **`1. Approve and finish delivery`**.

> 👀 **Visual review — `<title>`**
> `<If Snapshots: display screen captures of the main views/states.>`
> `<If Local preview: "Local preview is running at <URL> — check these flows:" + 2–4 concise items.>`
>
> **How does it look?**
> 1. **Approve and finish delivery** *(saves one clean commit)*
> 2. **Request adjustments** *(describe what to tweak — nothing is committed until you approve)*

---

### Stage 5 — Standardized Visual Closing

Sync L3 docs (`amora-core l3-index rebuild`), delete the linked backlog item if any (`amora-core backlog delete`), finalize Git per `settings.workflow.git_finish_policy` (`amora-core worktree finish`), and destroy the ephemeral session (`amora-core session destroy`).

- **Universal push fallback**: if `push_needs_remote_setup` is `true` from `worktree finish` (global push enabled, but remote/auth failed), offer a guided step to configure **GitHub** or **GitLab** for this project (saving `git_remote_provider` in `project.json`) or keep the commit local.

If `settings.profile.persona === "non_developer"`:

> ✅ **Done — `<title>` complete**
> All checks passed with no errors.
>
> **What changed:**
> - `<Plain 2–4 bullet summary of the final outcome>`
>
> *(If started from backlog: `📋 Completed item removed automatically from the backlog.`)*
> **Save version:** `<per configured Git policy, in plain everyday language>`
> 🚀 **Next step:** use `/amora` to view your updated overview or `/amora-work` for the next delivery.

If `settings.profile.persona === "developer"`:

> ✅ **Delivery complete — `<title>`**
> `[<feature | task | fix>]` · `<project-name>` · Build, lint (`<0 warnings | 0 new warnings>`), and tests (`<tier>`) OK.
>
> - **Changes:** `<concise summary / table if helpful>`
> - **Tests:** `<added coverage and verification tier run>`
>
> *(If started from backlog: `📋 Completed item removed automatically from the backlog.`)*
> **Git:** `<outcome per configured policy + confirmation if applicable>`
> 🚀 **Next step:** `/amora` · `/amora-backlog` · `/amora-work`.
