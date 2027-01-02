# /amora-audit

Run a read-only technical audit of a project (technology, style, warnings, security, tests, and potential bugs) and present prioritized `fix` and `task` candidates for the backlog.

## Scope Boundary

This command is strictly **read-only on project source code** (it ONLY writes approved items to the project backlog at the end).
- NEVER modify source code, fix bugs, or implement tasks inside `/amora-audit`.
- **ONLY `fix` or `task` — NEVER `feature`**:
  - **`fix`** *(with criticality `high` | `medium` | `low`)*: real bugs, security vulnerabilities, regressions, or broken behavior.
  - **`task`** *(NO criticality — `—`)*: technical improvements, warnings cleanup, refactoring, style consistency, architecture debt, or test coverage.
- **Identical flow once a project is selected**: when invoked outside a project, ONLY list up to the 5 most recent projects (or ask for a path) — once a project is chosen, run the exact same **Stage 1 → Stage 2 → Stage 3** flow as when invoked inside a project.
- **NEVER mention internal skill names** (`L1`/`L2`, `skill-architect`, etc.) in the report.
- **Mandatory user approval before saving anything to the backlog** (deduplicating against existing backlog items).
- NEVER auto-dispatch another `/amora*` command. If the user asks to implement code or do out-of-scope work, render **Stage 0C** and stop.

## Silent Execution Setup

1. Run `amora-core preflight` and read `core-invariants.md` from `~/.amora/engine/protocols/core-invariants.md`.
2. Run `amora-core settings get`. If `onboarding_completed` is `false`, complete the 3-step onboarding in `core-invariants.md` first, then continue here.
3. Inspect the current directory via `amora-core project inspect --repo "<cwd>"`:
   - If the user passed an out-of-scope request → render **Stage 0C** and stop.
   - If `classification !== "already_initialized"` → call `amora-core project recent --limit 5` and render **Stage 0A** to select a project. Once selected, re-inspect that project and proceed to **Stage 1**.
   - If `classification === "already_initialized"` → proceed directly to **Stage 1**.

## Literal Output Templates

Translate faithfully into the user's conversation language. Adapt report wording in Stage 2 to `settings.profile.persona` (`non_developer` vs `developer`).

### Stage 0A — Called Outside Any Project

> 🔍 **Which project would you like to audit?**
> Current folder: `<cwd>` *(not a configured project)*
>
> *(List up to the 5 most recent projects:)*
> 1. **`<project-1>`** — `<repo_root-1>`
> 2. **`<project-2>`** — `<repo_root-2>`
>
> **Options:**
> - **`1–5`** — select one of the projects above
> - **`other`** — provide the path to another configured project
>
> 💡 **Recommendation:** `<if projects exist: "Choose a project above to continue." | else: "Set up your first project with /amora-project.">`

If the provided path is not initialized, tell the user cleanly and suggest `/amora-project <path>`. Once a valid project is selected, proceed straight to **Stage 1**.

### Stage 0C — Out-of-Scope Request (Strict · Zero Auto-Dispatch)

Choose `<correct-command>` strictly from the 8 canonical commands: `/amora-work` (edit code, build/change/remove a feature, refactor, run a technical task, or fix a bug), `/amora-backlog` (manage backlog), `/amora-update` (update stack versions), `/amora-project` (new/onboard), `/amora-session` (resume/delete session), `/amora-config` (global preferences), or `/amora` (status). Never invent or reference any other command name.

> ⚠️ **Outside the scope of `/amora-audit`**
> This command performs read-only technical inspection and suggests `fixes`/`tasks` for the backlog (it never edits source code or implements fixes).
>
> To `<short description of user request>`, run **`<correct-command>`**.

---

### Stage 1 — Conditional Step 0: 7-Day Obsolescence Check (Automatic on Entering Project)

Check `update_older_than_7_days` from `amora-core project status --repo "<repo>"`:
- **If `update_older_than_7_days === false`** (updated within the last 7 days): **skip Stage 1 silently** and proceed straight to **Stage 2**!
- **If `update_older_than_7_days === true`** (more than 7 days ago or never checked): show this optional pre-check first:

> ⏱️ **Pre-check — `<project-name>`**
> It has been `<more than 7 days / never checked>` since this project's stack versions were last verified.
>
> 1. **Audit code + check outdated versions** *(include upgrade items alongside code findings)*
> 2. **Audit code only now** *(skip version check)*
> 3. **Stop and run `/amora-update` first** *(recommended if you want to update everything before auditing)*
>
> 💡 **Recommendation:** choose **`1`** to map outdated versions during this audit *(or **`3`** to update first with `/amora-update`)*.

---

### Stage 2 — Read-Only Code Audit, Prioritized Report & Backlog Decision

Silently inspect the codebase in **read-only mode** (NEVER modifying project files):
1. Run `amora-core security ensure --repo "<repo>"` (reusing existing `PATH` binaries or provisioning missing applicable scanners on demand into `~/.amora/tools/`: Gitleaks for secrets, OSV-Scanner for dependency CVEs, Opengrep for SAST, Trivy only when container/IaC files exist, Zizmor only when `.github/workflows/*.yml` exists) and `amora-core security run --repo "<repo>" --mode full`. Include every real security finding as a prioritized `fix` (`high` | `medium` | `low`), explaining in plain language for `non_developer` without throwing raw acronyms (`SAST`/`SCA`/tool names).
2. Inspect via `amora-core context resolve --repo "<repo>"`, existing tests/linters in read-only mode, security hygiene, warnings, architecture, and potential bugs.
Order findings strictly:
1. **`fix`** items first, ordered by criticality: `high` → `medium` → `low`.
2. **`task`** items second (technical improvements, warnings, style, architecture, test coverage) — **NO criticality (`—`)**.
Never emit `feature` items.

#### Case 2A — No Significant Findings

> ✅ **Audit complete — `<project-name>`**
> No bugs, warnings, or priority technical improvements were found in this check.

#### Case 2B — Findings Detected

If `settings.profile.persona === "non_developer"`:

> 🔍 **Review results — `<project-name>`**
> I found `<N>` item(s) worth attention *(none of your files were changed)*:
>
> | # | Type | Criticality | What I found and why it matters |
> | :---: | :--- | :---: | :--- |
> | `1` | **Fix (`fix`)** | `high` | `<Plain explanation of the bug or risk and its practical impact>` |
> | `2` | **Improvement (`task`)** | `—` | `<Plain explanation of the technical improvement>` |
>
> **Which items would you like to save to the project backlog?**
> 1. **Save all**
> 2. **Pick specific items** *(e.g., "1 and 2" or "only high fixes")*
> 3. **Don't save any** *(review only)*
>
> 💡 **Recommendation:** `<if any fix is high: "Save at least the critical (high) fixes so they get resolved first." | else: "Choose 1 to save all or 2 to pick the ones that make sense right now.">`

If `settings.profile.persona === "developer"`:

> 🔍 **Technical audit — `<project-name>`**
> `<N>` finding(s) (`<F>` fixes · `<T>` tasks) · read-only · `fix` / `task` only:
>
> | # | Type | Criticality | Location / Area | Finding |
> | :---: | :--- | :---: | :--- | :--- |
> | `1` | `fix` | `high` | `<file/module>` | `<bug, security risk, or regression>` |
> | `2` | `task` | `—` | `<file/module>` | `<technical improvement, warning, style, or test coverage>` |
>
> **Save to backlog?** *(already-tracked duplicates are skipped automatically)*
> 1. **Save all**
> 2. **Select specific items** *(e.g., `1, 3` or `only high fixes`)*
> 3. **Save none**
>
> 💡 **Recommendation:** `<deterministic recommendation prioritizing high fixes when present>`

---

### Stage 3 — Confirmation *(only if the user chose to save items)*

1. Read existing items (`amora-core backlog list --repo "<repo>"`) and deduplicate cleanly by normalized title/intent.
2. Create each approved non-duplicate item in `en-US` via `amora-core backlog create --repo "<repo>" --kind "<fix|task>" --title "<title>" --body "<en-US details>" --source-command amora-audit` (passing `--severity <high|medium|low>` ONLY when `kind === "fix"`).
3. Render the confirmation:

> ✅ **Saved to backlog — `<project-name>`**
> - Added: `<X>` fixes · `<Y>` tasks *(skipped as duplicates: `<D>`, only if > 0)*
>
> 🚀 **Next step:** open `/amora-backlog` to review or start executing an item.
