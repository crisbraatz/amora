# /amora-session

List, resume, or delete active work sessions in the current project or across all projects.

## Scope Boundary

This command operates **exclusively on existing active sessions** (`resume` or `delete`).
- NEVER start new features, tasks, or fixes from scratch, and NEVER edit backlog items here.
- NEVER display raw session IDs (`sess-...`) to ANY profile — identify every session strictly by its work type (`feature` / `task` / `fix`), short title, human-readable stage, relative update time, and (globally) project name.
- Use a **single clean, unified layout** for both profiles.
- NEVER auto-dispatch another `/amora*` command. If the user asks for something outside managing active sessions, render **Stage 0C** and stop.

## Silent Execution Setup

1. Run `amora-core preflight` and read `core-invariants.md` and `three-act-delivery.md` from `~/.amora/engine/protocols/`.
2. Run `amora-core settings get`. If `onboarding_completed` is `false`, complete the 3-step onboarding in `core-invariants.md` first, then continue here.
3. Inspect the current directory via `amora-core project inspect --repo "<cwd>"`:
   - If `already_initialized`: resolve `project_id` (`amora-core project register --repo "<cwd>"`) and run `amora-core session list --project-id "<id>" --limit 5` (plus a full count without `--limit` to know total).
   - Otherwise: run `amora-core session list --limit 5` globally (plus full count).
4. Route deterministically:
   - If the user passed an out-of-scope request → render **Stage 0C** and stop.
   - If the user unambiguously named a session AND an action (`resume` or `delete`) → jump straight to **Stage 2A** or **Stage 2B**.
   - If the user unambiguously named a session without an action → jump straight to **Stage 1**.
   - Otherwise → render **Stage 0A** (inside project) or **Stage 0B** (outside project).

## Literal Output Templates

Translate faithfully into the user's conversation language. Never expose `sess-...`, internal state enums (`PLAN_DRAFT`), or `claim-once` jargon.

### Stage 0A — Called Inside an Initialized Project

#### Case 0A.1 — Active sessions exist in this project

> ⏯️ **Active sessions — `<project-name>`**
> Choose a session to continue or delete:
>
> | # | Type | Activity | Current stage | Updated |
> | :---: | :--- | :--- | :--- | :--- |
> | `1` | `<feature / task / fix>` | `<title>` | `<human-readable stage>` | `<relative time>` |
> | `2` | `<feature / task / fix>` | `<title>` | `<human-readable stage>` | `<relative time>` |
> *(Up to 5 most recent; if total > 5: `Showing the 5 most recent of <total>. You can also type the title of another session in this project.`)*
>
> 💡 **Recommendation:** choose **`1`** (`<title>`) — the most recently updated session in this project.

#### Case 0A.2 — No active sessions in this project

> ⏯️ **No active sessions in `<project-name>`**
> There is no paused or in-progress work in this project right now.
> *(Check global open sessions; if > 0: `You have <M> active session(s) in other projects. Would you like to view the global list? (Yes / No)`)*
>
> 🚀 **Next step:** use `/amora` to review project status and backlog.

### Stage 0B — Called Outside Any Initialized Project

#### Case 0B.1 — Active sessions exist on this machine

> ⏯️ **Active sessions**
> Choose a recent session or enter the name/path of another project:
>
> | # | Project | Type | Activity | Current stage | Updated |
> | :---: | :--- | :--- | :--- | :--- | :--- |
> | `1` | `<project-1>` | `<feature / task / fix>` | `<title>` | `<human-readable stage>` | `<relative time>` |
> | `2` | `<project-2>` | `<feature / task / fix>` | `<title>` | `<human-readable stage>` | `<relative time>` |
> *(Up to 5 most recent globally; if total > 5: `Showing the 5 most recent of <total>. You can also provide another title or project path.`)*
>
> 💡 **Recommendation:** choose **`1`** (`<title>` in `<project-1>`) — the most recently updated session.

#### Case 0B.2 — No active sessions anywhere

> ⏯️ **No active sessions**
> There is no paused or in-progress work in any configured project.
>
> 🚀 **Next step:** run `/amora` to view your recent projects or `/amora-project` to set up a folder.

### Stage 0C — Out-of-Scope Request (Strict · Zero Auto-Dispatch)

Choose `<correct-command>` strictly from the 8 canonical commands: `/amora-work` (direct delivery of feature/task/fix), `/amora-backlog` (manage backlog), `/amora-project` (new/onboard), `/amora-update` (update stack versions), `/amora-audit` (read-only audit), `/amora-config` (global preferences), or `/amora` (status). Never invent or reference any other command name.

> ⚠️ **Outside the scope of `/amora-session`**
> This command only resumes or deletes sessions that are already in progress.
>
> To `<short description of user request>`, run **`<correct-command>`**.

### Stage 1 — Action on Selected Session (EXACTLY 2 Options + Recommendation)

> 📌 **`<title>`** *(Project: `<project-name>`)*
> Type: `<feature | task | fix>` · Stage: `<human-readable stage>` · Updated `<relative time>`
>
> 1. **Resume** — continue right from where you left off *(even if started in another AI assistant)*.
> 2. **Delete** — discard this in-progress session and clean up its temporary files *(already saved project code stays intact)*.
>
> 💡 **Recommendation:** `<if healthy and recent: "Resume (1) to continue from where you stopped." | if inactive > 7 days or broken: "Check whether it still makes sense to continue — if obsolete, choose Delete (2).">`

### Stage 2A — Resume Session

1. Silently call `amora-core session claim --project-id "<project_id>" --session-id "<session_id>" --harness <adapter>`.
2. If `ok === false` (active claim conflict), ask cleanly before passing `--force`:
   > ⚠️ **This session appears to be open in another AI assistant right now — `<title>`**
   > Do you want to take it over here anyway? *(Yes, take over / No, leave as is)*
3. Read the handoff (`amora-core session handoff --project-id "<project_id>" --session-id "<session_id>"`) and plan (`amora-core session plan-get --project-id "<project_id>" --session-id "<session_id>"`), render the concise resume block, and continue seamlessly from the exact saved checkpoint:

> ▶️ **Resuming — `<title>`**
> `<1–2 lines summarizing the last completed milestone and immediate next step>`

### Stage 2B — Delete Session (Mandatory Confirmation)

1. Always ask for explicit confirmation first:

> 🗑️ **Confirm deleting `<title>`?**
> Any unfinished changes in this session will be permanently discarded. Already saved code in your project will not be affected.
>
> 1. **Yes, delete session**
> 2. **Cancel and keep open**

2. Once confirmed, run silently:
   ```sh
   amora-core session destroy --project-id "<project_id>" --session-id "<session_id>" --remove-worktree --delete-branch
   ```
3. Render the closing confirmation:

> ✅ **Session removed — `<title>`**
> Cleaned up; main code in `<project-name>` remains untouched.
