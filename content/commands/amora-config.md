# /amora-config

View or update global user preferences across all projects and AI assistants on this machine.

## Scope Boundary

This command manages **global preferences only** (never project code, backlog, sessions, or per-project settings).
- Always state explicitly in the header that these settings are **global** for all projects and AI assistants on this machine.
- NEVER expose internal JSON keys (such as `profile.persona`, `workflow.git_finish_policy`, `feature_branch`, `merge_to_base`) or AI model selection (removed by design).
- NEVER auto-dispatch another `/amora*` command. If the user asks for project work, render **Stage 0C** verbatim (translated faithfully into the user's conversation language).

## Silent Execution Setup

1. Run `amora-core preflight` and read `core-invariants.md` from `~/.amora/engine/protocols/core-invariants.md`.
2. Run `amora-core settings get`.
3. Inspect user arguments:
   - If the user asks for something outside global preferences → render **Stage 0C** and stop.
   - If the user passed a clear valid preference change inline (e.g., `/amora-config questions one by one`, `/amora-config profile developer`, `/amora-config reset`) → apply immediately via `amora-core settings set --json '<patch>'` (or `amora-core settings reset --keep-onboarding` after simple confirmation for reset) and render **Stage 0B**.
   - Otherwise → render **Stage 0A** using a single unified layout (varying ONLY row `6` for `non_developer` vs `developer`).

## The 6 Global Preferences

1. **Experience profile**: `non_developer` (Non-developer) · `developer` (Developer)
2. **Conversation language**: `auto` or specific language *(code, docs, and commits are always in English)*
3. **Explanation style**: `concise` (Direct) · `balanced` (Balanced) · `teaching` (Step by step)
4. **Question style**: `grouped` (All at once) · `one_by_one` (One at a time)
5. **Autonomy level**: `guided` (Guided) · `balanced` (Balanced) · `autonomous` (Autonomous)
6. **Git finish policy (4 combinations)**:
   - Separate branch + no automatic push (`branch_strategy: "feature_branch"`, `push_on_finish: false`)
   - Separate branch + automatic push (`branch_strategy: "feature_branch"`, `push_on_finish: true`)
   - Main/current branch + no automatic push (`branch_strategy: "merge_to_base"`, `push_on_finish: false`)
   - Main/current branch + automatic push (`branch_strategy: "merge_to_base"`, `push_on_finish: true`)

## Literal Output Templates

Translate faithfully into the user's conversation language without adding extra meta-commentary or leaking internal keys.

### Stage 0A — Current Global Preferences & Options

> ⚙️ **Global preferences**
> These settings are **global** — they apply to **all your projects and all connected AI assistants** on this machine *(not specific to a single project)*.
>
> | # | Preference | Current value | Available options |
> | :---: | :--- | :--- | :--- |
> | `1` | **Experience profile** | `<Non-developer / Developer>` | Non-developer · Developer |
> | `2` | **Conversation language** | `<Auto / Language>` | Auto or specific language *(code and docs are always in English)* |
> | `3` | **Explanation style** | `<Direct / Balanced / Step by step>` | Direct · Balanced · Step by step |
> | `4` | **Question style** | `<All at once / One at a time>` | All at once · One at a time |
> | `5` | **Autonomy level** | `<Guided / Balanced / Autonomous>` | Guided · Balanced · Autonomous |
> | `6` | *(if `non_developer`:)* **How to save changes** / *(if `developer`:)* **Git policy** | `<adapted current combination>` | *(if `non_developer`:)* `Separate version (local only)` · `Separate version + upload to cloud` · `Current version (local only)` · `Current version + upload to cloud` / *(if `developer`:)* `Separate branch (no push)` · `Separate branch (with push)` · `Main/current branch (no push)` · `Main/current branch (with push)` |
>
> **What would you like to do?**
> 1. **Change one or more items** *(e.g., "4 one at a time" or "1 developer, 3 direct")*
> 2. **Review all preferences step by step**
> 3. **Restore recommended defaults**
>
> 💡 **Recommendation:** `<if onboarding_completed is false: "Choose option 2 to set up your initial preferences." | else: "Type the item number to update or describe the change directly.">`

When the user chooses:
- **Option 1**: apply the requested change(s) via `amora-core settings set --json '<patch>'` and render **Stage 0B**.
- **Option 2**: walk through the 6 preferences in order (using the user's `question_style`, isolating language/profile changes immediately), persist via `amora-core settings set --json '<patch>'`, and render **Stage 0B**.
- **Option 3**: ask brief confirmation, then run `amora-core settings reset --keep-onboarding` and render **Stage 0B**.

### Stage 0B — Update Confirmation

> ✅ **Global preference updated**
> Active now across all your projects and AI assistants on this machine:
>
> - **`<Preference name>`:** `<previous value>` → **`<new value>`**

### Stage 0C — Out-of-Scope Request (Strict · Zero Auto-Dispatch)

Choose `<correct-command>` strictly from the 8 canonical commands: `/amora-work` (direct delivery of feature/task/fix), `/amora-backlog` (manage backlog), `/amora-project` (new/onboard), `/amora-session` (resume/delete session), `/amora-update` (update stack versions), `/amora-audit` (read-only audit), or `/amora` (status). Never invent or reference any other command name.

> ⚠️ **Outside the scope of `/amora-config`**
> This command only manages your **global preferences** (it never changes code or project-specific files).
>
> To `<short description of user request>`, run **`<correct-command>`**.
