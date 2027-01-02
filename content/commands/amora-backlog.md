# /amora-backlog

List, add, edit, remove, or start execution of planned backlog items (`feature`, `task`, `fix`).

## Scope Boundary

This command manages the **project backlog** (`feature`, `task`, `fix`).
- **The ONLY authorized execution bridge**: when the user selects an existing backlog item and chooses **`Execute`**, transition directly into the full delivery workflow (`three-act-delivery.md`, same execution engine as `/amora-work`, including on-demand curation, silent obsolete reference removal, and automatic removal of the backlog item upon completion).
- **Strict scope on ad-hoc work**: if the user passes an ad-hoc execution request directly (e.g., `/amora-backlog fix the 500 error right now` without referencing a backlog item or asking to add one), refuse and render **Stage 0C** pointing to `/amora-work`.
- **Criticality ONLY on `fix`**: `fix` items require `high` | `medium` | `low`; `feature` and `task` items NEVER have criticality (`—`).
- **NEVER display internal item IDs** (`a7k2-...`) to the user — identify items by `#`, type, criticality (`—` for `feature`/`task`), title, and relative modification time.
- **No general dependency bumps**: when executing an item started from `/amora-backlog`, follow the exact same dependency boundary as `/amora-work` (never bump unrelated project dependencies; only install new libraries at latest stable LTS/STS and the minimum compatibility bump strictly required by that new library).

## Silent Execution Setup

1. Run `amora-core preflight` and read `core-invariants.md`, `l2-curation.md`, and `three-act-delivery.md` from `~/.amora/engine/protocols/`.
2. Run `amora-core settings get`. If `onboarding_completed` is `false`, complete the 3-step onboarding in `core-invariants.md` first, then continue here.
3. Inspect the current directory via `amora-core project inspect --repo "<cwd>"`:
   - If the user passed an out-of-scope request → render **Stage 0C** and stop.
   - If `classification !== "already_initialized"` → call `amora-core backlog recent --limit 5` globally and render **Stage 0A**.
   - If `classification === "already_initialized"` → call `amora-core backlog counts --repo "<cwd>"` and `amora-core backlog recent --repo "<cwd>" --limit 5` (plus total count) and render **Stage 0B** (or jump straight to **Stage 2** if the user wrote `/amora-backlog add ...`, or straight to **Stage 1** if they unambiguously named an existing item).

## Literal Output Templates

Translate faithfully into the user's conversation language. Keep listings and management actions unified and clean; adapt interview vocabulary gently when `settings.profile.persona === "non_developer"`.

### Stage 0A — Called Outside Any Project (Global Recent View)

#### Case 0A.1 — Backlog items exist across registered projects

> 📋 **Recent backlog**
> Choose an item to open in its project, or specify another project path:
>
> | # | Project | Type | Item | Criticality | Updated |
> | :---: | :--- | :--- | :--- | :---: | :--- |
> | `1` | `<project-1>` | `fix` | `<title>` | `high` | `<relative time>` |
> | `2` | `<project-2>` | `feature` | `<title>` | `—` | `<relative time>` |
> *(Up to 5 most recently modified across projects)*
>
> **Options:**
> 1. **Select an item (`1–5`)** — opens actions for that item in its project
> 2. **Specify a project** — provide a project name or path to manage its backlog
>
> 💡 **Recommendation:** `<if any fix has criticality high: "Select the critical (high) fix above to review or execute." | else: "Select an item above or provide the project whose backlog you want to manage.">`

#### Case 0A.2 — No backlog items in any project

> 📋 **No backlog items yet**
> There are no pending items in any registered project.
>
> **Options:**
> 1. **Provide a project path** to add its first backlog item
> 2. **Initialize a project** with `/amora-project` *(if you don't have one yet)*

### Stage 0B — Called Inside a Project (or Project Selected in 0A)

> 📋 **Backlog — `<project-name>`**
> Pending: `<features>` features · `<tasks>` tasks · `<fixes>` fixes *(only when `fixes_high > 0`: `(<fixes_high> high)`)*
>
> *(If items exist, show up to the 5 most recently modified:)*
> | # | Type | Item | Criticality | Updated |
> | :---: | :--- | :--- | :---: | :--- |
> | `1` | `fix` | `<title>` | `high` | `<relative time>` |
> | `2` | `task` | `<title>` | `—` | `<relative time>` |
> *(If total > 5: `Showing the 5 most recently modified of <total>.`)*
>
> **What would you like to do?**
> - **`1–5`** — select an item above *(to edit, remove, or execute)*
> - **`other`** — search or specify another backlog item *(when total > 5)*
> - **`add`** — record a new `feature`, `task`, or `fix` in the backlog *(without implementing now)*
>
> 💡 **Recommendation:** `<if empty: "Choose add to record your first idea, technical improvement, or fix." | else if fixes_high > 0: "Select the critical (high) fix to review or execute." | else: "Select an item above or choose add to record something new.">`

### Stage 0C — Out-of-Scope Request (Strict · Zero Auto-Dispatch)

Choose `<correct-command>` strictly from the 8 canonical commands: `/amora-work` (direct delivery of feature/task/fix), `/amora-project` (new/onboard), `/amora-session` (resume/delete session), `/amora-update` (update stack versions), `/amora-audit` (read-only audit), `/amora-config` (global preferences), or `/amora` (status). Never invent or reference any other command name.

> ⚠️ **Outside the scope of `/amora-backlog`**
> This command manages backlog items (list, add, edit, remove, or start work on an existing item).
>
> To `<short description of user request>`, run **`<correct-command>`**.

### Stage 1 — Actions on Selected Item (3 Options + Recommendation)

> 📌 **`<title>`** *(Project: `<project-name>`)*
> Type: `<feature | task | fix>` *(only if `fix`: `· Criticality: <high | medium | low>`)* · Updated `<relative time>`
>
> `<Brief 2–4 line summary of the item's current description>`
>
> 1. **Edit** — update title, description, type *(or criticality if `fix`)*.
> 2. **Remove** — delete this item from the backlog without executing it.
> 3. **Execute** — start implementing this item now *(full verified delivery workflow)*.
>
> 💡 **Recommendation:** `<if fix high: "Execute (3) — marked as critical (high)." | else if description is sparse: "Edit (1) to refine details before executing." | else: "Execute (3) to start now, or Edit (1) to refine scope.">`

- **If `1. Edit`**: ask what to change (respecting `question_style`; offer criticality ONLY for `fix`), persist silently via `amora-core backlog update --repo "<repo>" --kind "<kind>" --id "<id>" ...`, and confirm: `✅ **Backlog item updated** — <title>`.
- **If `2. Remove`**: ask brief confirmation (`🗑️ **Remove "<title>" from the backlog?** (Yes / No)`), run `amora-core backlog delete --repo "<repo>" --kind "<kind>" --id "<id>"`, and confirm: `✅ **Backlog item removed** — <title>`.
- **If `3. Execute`**: launch the full delivery workflow (`three-act-delivery.md` / `/amora-work` Stages 1 → 5) pre-populated with this backlog item's details (linking `--backlog-item-id "<id>"`, honoring on-demand curation AND silent removal of obsolete references, zero unrelated dependency bumps, and automatic deletion of this backlog item upon completion).

### Stage 2 — Add a New Backlog Item (Without Implementing Now)

#### Step 2.1 — Choose Item Type *(skipped if already explicit in initial prompt)*

> ➕ **New backlog item — `<project-name>`**
> What type of item is this?
>
> 1. **Feature** — new product functionality or user-facing change.
> 2. **Task** — technical improvement, architecture work, refactoring, or maintenance.
> 3. **Fix** — known bug, regression, or failure to resolve later.
>
> 💡 **Recommendation:** `<inferred type from prompt, or "Choose 1 for a feature, 2 for a technical task, or 3 for a fix.">`

#### Step 2.2 — Short Registration Interview *(respects `settings.profile.question_style`: `grouped` vs `one_by_one`)*

Adapt wording gently for `non_developer` to avoid unnecessary technical jargon:
- **If `feature`:**
  1. **What should this feature do?** *(Goal and who will use it)*
  2. **Any important rules or visual/behavioral details worth noting now?** *(Optional)*
- **If `task`:**
  1. **What technical improvement or maintenance is needed?** *(And why it matters)*
  2. **Any constraints or areas that must remain untouched?** *(Optional)*
- **If `fix`:**
  1. **What is happening vs what should happen?** *(Include reproduction steps or error details if known)*
  2. **What is the criticality of this fix?** (`high` · `medium` · `low`)

Save silently via `amora-core backlog create --repo "<repo>" --kind "<kind>" --title "<title>" --body "<en-US body>" --source-command amora-backlog` (passing `--severity <high|medium|low>` ONLY when `kind === "fix"`).

#### Step 2.3 — Registration Confirmation

> ✅ **Added to backlog — `<project-name>`**
> - **Type:** `<feature | task | fix>` *(only if `fix`: `· Criticality: <high | medium | low>`)*
> - **Title:** `<title>`
> - **Summary:** `<1–2 lines>`
>
> 🚀 **Next step:** when you're ready to build it, open `/amora-backlog` and choose **Execute** on this item *(or run `/amora-work` directly)*.
