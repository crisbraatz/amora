# /amora

Read-only status dashboard for the current project or recent projects across the machine.

## Scope Boundary

This command is strictly **read-only**.
- NEVER create, edit, or delete repository code, backlog items, sessions, or configuration files.
- NEVER auto-dispatch or emulate another `/amora*` command.
- NEVER list or mention internal skills, terminal CLI maintenance commands (the `amora` TUI handles update/doctor/uninstall directly), raw session IDs (`sess-...`), or internal engine terminology (`L1`/`L2`/`L3`, `.amora/`, `amora-core`).
- If the user includes an action request belonging to another command (e.g., building a feature, fixing a bug, adding to the backlog, changing settings, initializing a repo), refuse and render **Stage 0C** verbatim (translated faithfully into the user's conversation language).

## Silent Execution Setup

1. Run `amora-core preflight` and read `core-invariants.md` from `~/.amora/engine/protocols/core-invariants.md`.
2. Run `amora-core settings get`. If `onboarding_completed` is `false`, complete the 3-step first-run onboarding in `core-invariants.md` first (using `detected_os_locale` or the user's prompt language), then continue here.
3. Inspect the target path (either a path explicitly provided by the user or the current working directory):
   ```sh
   amora-core project inspect --repo "<target-path>"
   ```
4. Branch deterministically:
   - If `classification === "already_initialized"`: call `amora-core project status --repo "<target-path>"` and render **Stage 0A**.
   - Otherwise (outside any initialized project): call `amora-core project recent --limit 5` and render **Stage 0B**. **Never display internal details of any project on this first screen.**

## Literal Output Templates

Render the matching template faithfully, translating ONLY into the user's conversation language (`settings.profile.language` or prompt language) without adding extra sections, meta-commentary, or internal engine terms.

### Stage 0A — Inside an Initialized Project

If `settings.profile.persona === "non_developer"`:

> 🧭 **Project overview — `<name>`**
> Folder: `<repo_root>`
>
> `<1 very brief paragraph explaining what this application does, helpful even for someone newly joining the project.>`
>
> **Current status:**
> - **Pending queue (not started):** `<features>` features · `<tasks>` technical improvements · `<fixes>` fixes *(only when `fixes_high > 0`: `(<fixes_high> high)`)*
> - **In progress right now:** *(if 0: `No active work in progress.` | if > 0, list each without any ID:)*
>   - `<Feature | Technical improvement | Fix>`: `<title>` *(stage: `<human-friendly stage>`)*
>
> **What would you like to view?**
> | Option | What it shows |
> | :--- | :--- |
> | `1` | **Technologies and current versions** used by this application |
> | `2` | **Pending queue items** in this project |
> | `3` | **Available commands** for your next step |
>
> 💡 **Recommendation for now:** `<deterministic recommendation below>`

If `settings.profile.persona === "developer"`:

> 🧭 **Project status — `<name>`**
> Directory: `<repo_root>`
>
> `<1 short objective paragraph summarizing the project's domain — quick context for any contributor.>`
>
> - **Pending backlog (not started):** `<features>` features · `<tasks>` tasks · `<fixes>` fixes *(only when `fixes_high > 0`: `(<fixes_high> high)`)*
> - **Active sessions:** *(if 0: `None.` | if > 0, list each without any ID:)*
>   - `[<feature | task | fix>]` `<title>` · `<human-friendly phase>`
>
> **Read-only views:**
> | Option | Description |
> | :--- | :--- |
> | `1` | **Tech stack and current versions** |
> | `2` | **Pending backlog items** (`feature`, `task`, `fix`) |
> | `3` | **Suggested next commands** |
>
> 💡 **Recommendation:** `<deterministic recommendation below>`

**Deterministic recommendation rules (Stage 0A):**
1. If `open_sessions.length > 0`: recommend managing or resuming active work with `/amora-session`.
2. Else if `backlog_counts.fixes_high > 0`: recommend prioritizing a critical (`high`) fix via `/amora-backlog` or `/amora-work`.
3. Else if `backlog_counts.fixes > 0`: recommend resolving pending fixes via `/amora-backlog` or `/amora-work`.
4. Else if `backlog_counts.features > 0 || backlog_counts.tasks > 0`: recommend picking an item in `/amora-backlog` or starting direct work with `/amora-work`.
5. Else: recommend starting the next feature with `/amora-work` (or optionally running `/amora-audit` / `/amora-update`).

**Interactive read-only options (when user picks 1, 2, or 3):**
- **Option 1**: Display a clean table of the project's real technology stack and current versions from `status.stack` and project manifests — **never mention skills**.
- **Option 2**: Call `amora-core backlog list --repo "<repo_root>"` and display pending items cleanly (`feature`, `task`, `fix` with criticality ONLY on `fix`, zero internal IDs).
- **Option 3**: Show the 3–4 most relevant `/amora*` commands for the project's current state (do not execute them).

### Stage 0B — Outside Any Initialized Project

If `settings.profile.persona === "non_developer"`:

> 🧭 **Your projects**
> Current folder: `<cwd>` *(this folder is not a configured project yet)*
>
> - **Overview:** `<total_projects>` configured projects · `<total_open_sessions>` active items in progress
>
> *(If `total_projects > 0`, list up to the 5 most recent projects — no internal project details:)*
> **Recent projects:**
> 1. **`<name-1>`** — `<repo_root-1>` *(if `open_sessions_count > 0`: `· in progress`)*
> 2. **`<name-2>`** — `<repo_root-2>`
>
> **How would you like to continue?**
> | Option | Action |
> | :--- | :--- |
> | `1–5` | **Open the overview** of one of the projects above |
> | `other` | **Provide the path** to another project |
> | `setup` | **Set up this current folder** as a project *(using `/amora-project`)* |
>
> 💡 **Recommendation:** `<if total_open_sessions > 0: pick the project with active work | else if total_projects === 0: run /amora-project to configure your first project | else: choose a recent project above or run /amora-project>`

If `settings.profile.persona === "developer"`:

> 🧭 **Global project dashboard**
> Current directory: `<cwd>` *(not initialized)*
>
> - **Registered:** `<total_projects>` projects · **Active sessions:** `<total_open_sessions>`
>
> *(If `total_projects > 0`, list up to the 5 most recent projects — no internal project details:)*
> **Recent projects (top 5):**
> 1. **`<name-1>`** · `<repo_root-1>` *(if `open_sessions_count > 0`: `[active session]`)*
> 2. **`<name-2>`** · `<repo_root-2>`
>
> | Option | Action |
> | :--- | :--- |
> | `1–5` | **Open read-only dashboard** for a project above |
> | `path` | **Provide another repository path** |
> | `/amora-project` | **Initialize this directory** (`new` / `onboard`) |
>
> 💡 **Recommendation:** `<deterministic recommendation based on open sessions, recent projects, or current directory>`

When the user selects a project from the list or provides a path:
- Run `amora-core project inspect --repo "<selected-path>"`.
- If `already_initialized`: run `amora-core project status --repo "<selected-path>"` and render **Stage 0A** for that project.
- Otherwise: inform the user cleanly that the path is not configured yet and suggest typing `/amora-project <selected-path>`.

### Stage 0C — Out-of-Scope Request (Strict · Zero Auto-Dispatch)

Choose `<correct-command>` strictly from the 8 canonical commands: `/amora-work` (direct delivery of feature/task/fix), `/amora-backlog` (manage backlog), `/amora-project` (new/onboard), `/amora-session` (resume/delete session), `/amora-update` (update stack versions), `/amora-audit` (read-only audit), or `/amora-config` (global preferences). Never invent or reference any other command name.

If `settings.profile.persona === "non_developer"`:

> ⚠️ **`/amora` is for status only**
> Here I show how your projects are doing, without making changes or running tasks.
>
> To `<short description of user request>`, type **`<correct-command>`**.

If `settings.profile.persona === "developer"`:

> ⚠️ **Outside the scope of `/amora`**
> `/amora` is strictly read-only (project status, backlog counts, active sessions, and stack) and does not execute `<detected action>`.
>
> Run **`<correct-command>`** instead.
