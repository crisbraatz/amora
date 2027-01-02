# /amora-update

Review the project's tech stack and current versions, apply necessary latest stable (LTS/STS) updates, and always verify and refresh the project's official technical references afterward.

## Scope Boundary

This command handles **project stack/version updates and technical reference refreshes ONLY**.
- NEVER mix in feature work, bug fixing, code audits, backlog management, or terminal CLI self-updates (handled by the `amora` terminal TUI).
- **Mandatory technical reference refresh**: after checking/applying version bumps (even if zero dependency bumps were needed), ALWAYS run the technical reference refresh step — it is never optional and stays quiet unless coverage drops and requires approving new sources.
- **Automatic local SDK/runtime provisioning**: when approved bumps upgrade the project's runtime/SDK (e.g., Node, .NET, Python, Go, Java), automatically install/update that SDK/runtime on the local machine too before building and testing so local execution works with zero friction.
- **Record freshness timestamp**: always call `amora-core project record-update --repo "<repo>"` upon completion so `/amora-audit` knows when versions were last checked.
- NEVER auto-dispatch another `/amora*` command. If the user asks for something outside updating project versions/references, render **Stage 0C** and stop.

## Silent Execution Setup

1. Run `amora-core preflight` and read `core-invariants.md`, `l2-curation.md`, and `three-act-delivery.md` from `~/.amora/engine/protocols/`.
2. Run `amora-core settings get`. If `onboarding_completed` is `false`, complete the 3-step onboarding in `core-invariants.md` first, then continue here.
3. Inspect the current directory via `amora-core project inspect --repo "<cwd>"`:
   - If the user passed an out-of-scope request → render **Stage 0C** and stop.
   - If `classification !== "already_initialized"` → call `amora-core project recent --limit 5` and render **Stage 0A** to select a project.
   - If `classification === "already_initialized"` → call `amora-core project status --repo "<cwd>"` and render **Stage 0B** (or jump straight to **Stage 1** if the user already confirmed inline).

## Literal Output Templates

Translate faithfully into the user's conversation language. Keep entry/confirmation unified; adapt the closing & Git summary (Stage 2) and any coverage-gap source approval by `settings.profile.persona` (`non_developer` vs `developer`).

### Stage 0A — Called Outside Any Project

> 🔄 **Which project would you like to update?**
> Current folder: `<cwd>` *(not a configured project)*
>
> *(If registered projects exist, list up to the 5 most recent:)*
> 1. **`<project-1>`** — `<repo_root-1>` *(last checked: `<relative time | never>`)*
> 2. **`<project-2>`** — `<repo_root-2>` *(last checked: `<relative time | never>`)*
>
> **Options:**
> - **`1–5`** — select one of the projects above
> - **`other`** — provide the path to another configured project
>
> 💡 **Recommendation:** `<if any project has update_older_than_7_days: "Choose the oldest unchecked project above to review versions." | else if projects exist: "Choose a project above to check versions." | else: "Set up your first project using /amora-project.">`

If the provided path is not initialized, tell the user cleanly and suggest `/amora-project <path>`.

### Stage 0B — Called Inside a Project (or Project Selected in 0A)

> 🔄 **Version update — `<project-name>`**
> Folder: `<repo_root>` · Last checked: `<date / X days ago / never>`
>
> **Current tech stack and versions:**
> | Layer / Tool | Current version |
> | :--- | :--- |
> | `<Runtime / Framework / Library / CI>` | `<current version>` |
> | `<...>` | `<...>` |
>
> Would you like me to check and apply any needed updates to the latest stable versions (LTS/STS)?
> *Right after that check, I will also automatically verify and update the project's technical references.*
>
> 1. **Yes, check and update**
> 2. **Cancel**
>
> 💡 **Recommendation:** `<if update_older_than_7_days: "Yes (1) — it has been over 7 days since the last version check." | else: "Yes (1) to confirm everything is on the latest stable version.">`

### Stage 0C — Out-of-Scope Request (Strict · Zero Auto-Dispatch)

Choose `<correct-command>` strictly from the 8 canonical commands: `/amora-work` (direct delivery of feature/task/fix), `/amora-backlog` (manage backlog), `/amora-project` (new/onboard), `/amora-session` (resume/delete session), `/amora-audit` (read-only audit), `/amora-config` (global preferences), or `/amora` (status). Never invent or reference any other command name.

> ⚠️ **Outside the scope of `/amora-update`**
> This command only checks/updates project stack versions and refreshes technical references.
>
> To `<short description of user request>`, run **`<correct-command>`**.

---

### Stage 1 — Verification, Bump Plan & Mandatory Reference Refresh

1. **Check latest stable LTS/STS versions & known CVEs**: run `amora-core security run --repo "<repo>" --scanners osv-scanner --ensure` silently (when dependency lockfiles exist) to flag packages with known vulnerabilities, and check latest stable LTS/STS versions for runtimes, SDKs, dependencies, build tooling, and workflow/YAML files (never pre-release channels).
2. **If updates are available**:
   - Present a concise table (`Item · Current → Latest stable · Impact`, highlighting any CVE fixes) and confirm before applying (`1. Apply bumps and verify` · `2. Pick specific items` · `3. Cancel`).
   - **Automatic local SDK/runtime provisioning**: if approved bumps upgrade the project's SDK/runtime, automatically install/update that SDK/runtime locally before building and testing.
   - Apply changes in an isolated ephemeral session/worktree (`amora-core session create --command update ...`, `amora-core worktree create`), run build + lint (honoring `warning_policy`) + full test suite (`full` tier when dependencies/runtime change), and re-run `amora-core security run --repo "<worktree>" --scanners osv-scanner` to confirm zero remaining known CVEs.
3. **If already up to date**: note cleanly that all dependencies and runtimes are already on the latest stable versions.
4. **Mandatory technical reference refresh (ALWAYS executed next)**:
   - Run `l2-curation.md` Update Mode (`amora-core skill-architect diff` across the project's Level 2 references).
   - If existing approved sources simply refresh incrementally or have zero changes → apply silently and mirror back into the global catalog (`amora-core catalog put`).
   - **If coverage drops** (source removed/unreachable, major version change, or uncovered area requiring new sources to restore coverage) → present the persona-adapted official-sources approval block (`non_developer` plain summary · `developer` `Category · Area · Official source · Status` table) and wait for approval before curating the gap!
5. **Persist freshness timestamp**: run `amora-core project record-update --repo "<repo>"`, finalize Git per `settings.workflow.git_finish_policy` (with guided GitHub/GitLab fallback if push fails), and destroy any ephemeral session/worktree.

---

### Stage 2 — Standardized Closing (Profile-Adapted Git Closing)

If `settings.profile.persona === "non_developer"`:

> ✅ **Update complete — `<project-name>`**
>
> - **Technologies and versions:** `<X updates applied and verified with no errors | Everything was already on the latest stable version>`
> - **Technical guides:** verified and up to date.
>
> **Save version:** `<per configured Git policy in plain language, with guided GitHub/GitLab fallback if active push failed>`
> 🚀 **Next step:** type `/amora-audit` to review the project or `/amora` to see your overview.

If `settings.profile.persona === "developer"`:

> ✅ **Update complete — `<project-name>`**
>
> - **Stack / Versions:** `<X packages/versions updated · build, lint, and tests OK | Everything already on latest stable>`
> - **Technical references:** verified and up to date.
>
> **Git:** `<outcome per configured policy + confirmation if applicable, with guided GitHub/GitLab fallback if active push failed>`
> 🚀 **Next step:** `/amora-audit` · `/amora`.
