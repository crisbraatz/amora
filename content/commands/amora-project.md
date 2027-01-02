# /amora-project

Initialize a new software project from scratch (`new`) or safely adapt an existing repository (`onboard`).

## Scope Boundary

This command covers **project initialization only** (`new` or `onboard`).
- NEVER build full product features inside `new` (scaffold only).
- NEVER judge, criticize, or modify existing source code inside `onboard` (unless the user explicitly opts into creating/complementing brand assets in Stage B2.5).
- NEVER force the user to change their terminal/editor working directory — if the chosen mode conflicts with the inspected folder, ask for the target directory path and operate directly there.
- NEVER auto-dispatch another `/amora*` command. If the user asks for feature work, bug fixing, auditing, backlog management, session resume, or global settings, refuse and render **Stage 0C**.
- NEVER leak internal terms (`L1`/`L2`/`L3`, `.amora/`, `amora-core`, `skill-architect`, `brand-identity`, `born-green`, `allowlist`, `worktree`) in user-facing messages for ANY profile.

## Silent Execution Setup

1. Run `amora-core preflight` and read `core-invariants.md`, `l2-curation.md`, and `three-act-delivery.md` from `~/.amora/engine/protocols/`.
2. Run `amora-core settings get`. If `onboarding_completed` is `false`, complete the 3-step onboarding in `core-invariants.md` first (using prompt language or `detected_os_locale`), then continue here.
3. Determine target path (explicit path in prompt if present, else current working directory) and run deterministically:
   ```sh
   amora-core project inspect --repo "<target-path>"
   ```
4. Route deterministically:
   - If the user's text is clearly outside `/amora-project` scope → render **Stage 0C** and stop.
   - If the user gave clear compatible intent (e.g., new project idea on `not_exists`/`greenfield`, or onboard request on `brownfield`) → skip **Stage 0A** and jump directly to **Path A (Stage A1)** or **Path B (Stage B1)**, skipping any questions already answered in their prompt.
   - If the user's intent conflicts with `classification` → render **Stage 0B** to collect a compatible target directory and re-run `amora-core project inspect --repo "<new-path>"`.
   - Otherwise (no text or ambiguous text) → render **Stage 0A** showing BOTH options and the deterministic recommendation at the bottom.

## Literal Output Templates

Translate faithfully into the user's conversation language. Adapt every step to `settings.profile.persona` (`non_developer` vs `developer`) and respect `settings.profile.question_style` (`grouped` vs `one_by_one`).

### Stage 0A — Entry & Mode Selection

If `settings.profile.persona === "non_developer"`:

> 🧭 **Let's set up your project**
> Current folder: `<target_path>`
>
> 1. **Start a project from scratch** — we align on your idea and set up a ready-to-build foundation.
> 2. **Use an existing project** — I learn the files already here so we can work together without changing or deleting anything.
>
> 💡 **Recommendation for this folder:** `<deterministic variation>`

Deterministic variations (`non_developer`):
- `not_exists` / `greenfield`: `Start a project from scratch — no existing application detected in this folder.` *(if `preserved_neutral_files.length > 0`: `Existing files (<short list>) will stay intact.`)*
- `brownfield`: `Use an existing project — application files were detected in this folder.`
- `already_initialized`: `This project (<project_name>) is already set up here. Use /amora to continue working on it — or choose an option above to set up another folder.`
- `home_directory`: `You're in your personal home folder — choose 1 or 2 above and share the folder path for your project (for example, ~/Projects/my-app).`

If `settings.profile.persona === "developer"`:

> 🧭 **Set up project**
> Current directory: `<target_path>`
>
> 1. **New project (`new`)** — define proportional architecture, latest stable stack (LTS/STS), and generate an initial scaffold with build, lint, and tests passing.
> 2. **Adapt existing project (`onboard`)** — map the repository's stack, structure, and technical references read-only without judging or altering existing code.
>
> 💡 **Recommendation for this folder:** `<deterministic variation>`

Deterministic variations (`developer`):
- `not_exists` / `greenfield`: `New project (new) — clean directory (no source code detected).` *(if `preserved_neutral_files.length > 0`: `Preserved: <short list>.`)*
- `brownfield`: `Adapt existing project (onboard) — existing code or project configuration detected.`
- `already_initialized`: `Project already initialized (<project_name>). Use /amora here, or choose an option above for another directory.`
- `home_directory`: `Home or system root directory detected (not a project folder) — choose 1 or 2 and provide the target project path (e.g., ~/Git/my-project).`

### Stage 0B — Target Directory Redirect (when chosen mode conflicts with inspected path)

If `settings.profile.persona === "non_developer"`:

> 📁 **Which folder should we use for this project?**
> `<"This folder already contains an application." | "This folder is empty, so there is no existing project here to bring in." | "This folder is already configured." | "This is your personal home folder, so we should keep projects inside a dedicated subfolder.">`
>
> Share the folder path where you want to `<create the new project (I can create the folder if it doesn't exist yet) | open the existing project>`.

If `settings.profile.persona === "developer"`:

> 📁 **Choose target directory**
> `<"The current directory already contains code." | "The current directory has no code to adapt." | "The current directory is already initialized." | "The current directory is your home/root folder — projects should live in a dedicated directory.">`
>
> Provide the target path for `<new project (I will create it if it does not exist) | existing project (uninitialized repository)>`.

Re-run `amora-core project inspect --repo "<chosen-path>"` and advance only when valid (`not_exists`/`greenfield` for `new`; `brownfield` for `onboard`).

### Stage 0C — Out-of-Scope Request (Strict · Zero Auto-Dispatch)

Choose `<correct-command>` strictly from the 8 canonical commands: `/amora` (status), `/amora-config` (global preferences), `/amora-backlog` (save/manage backlog without executing), `/amora-work` (build/change/remove a feature, run a technical task, or fix a bug), `/amora-session` (resume/delete active work), `/amora-update` (update stack versions & technical references), or `/amora-audit` (read-only audit). Never invent or reference any other command name.

If `settings.profile.persona === "non_developer"`:

> ⚠️ **That request belongs in another command**
> `/amora-project` is only for starting a project from scratch or bringing in an existing project.
>
> To `<short description of user request>`, type **`<correct-command>`**.

If `settings.profile.persona === "developer"`:

> ⚠️ **Outside the scope of `/amora-project`**
> `/amora-project` handles initialization (`new` / `onboard`) only and does not execute `<detected action>`.
>
> Run **`<correct-command>`** to continue.

---

## Path A — New Project (`new`)

### Stage A1 — Product & Scale Interview

Respect `settings.profile.question_style`:
- `grouped`: show all unanswered questions below in one turn.
- `one_by_one`: ask one unanswered question per turn in exact order `1 → 4`.
Skip any question already explicitly answered in the user's prompt.

If `settings.profile.persona === "non_developer"`:

> ✨ **Tell me a bit about your idea**
> Destination: `<target_path>`
>
> 1. **What do you want to create and who is it for?** *(Explain in your own words — no need to list every screen right now.)*
> 2. **Where will people use it?** *(E.g., website in a browser, mobile app, desktop application, or automation.)*
> 3. **How many people do you expect using it?** *(E.g., just you/testing, a small group, or many people at the same time.)*
> 4. **Do you have any technology preferences or important constraints?** *(You can answer "choose the best option".)*

If `settings.profile.persona === "developer"`:

> ✨ **Initial alignment for the new project**
> Destination: `<target_path>`
>
> 1. **What are you building and for whom?** *(High-level product scope — no need to detail features yet.)*
> 2. **Target surfaces:** *(Web, Mobile native, Desktop, API/Backend, CLI, Library, or combination.)*
> 3. **Expected scale and criticality:** *(Personal/prototype, MVP, or multi-user production/high availability.)*
> 4. **Technical preferences or constraints:** *(Stack, hosting, integrations, or "no preference".)*

### Stage A1.5 — Optional Brand Identity & Naming (before architecture & scaffold)

Help establish the official product/solution/package name and optional visual identity before architecture & scaffold generation.

If `settings.profile.persona === "non_developer"`:

> 🎨 **Visual identity and project name** *(optional)*
> Defining the brand now helps pick the right project name and optionally prepare colors, fonts, or a logo before building the foundation.
>
> 1. **Create or complete brand identity now** — build from scratch *(name, colors, fonts, logo)* or complete materials you already have.
> 2. **I already have the name and materials ready** — use only what is already in the folder or what I provide.
> 3. **Skip for now** — pick a simple project name and move straight to the project foundation.
>
> 💡 **Recommendation:** `<if has_brand_assets: highlight detected assets and suggest 1 or 2 | else if graphical surface: suggest 1 or 3 | else: suggest 3>`

If `settings.profile.persona === "developer"`:

> 🎨 **Brand identity & naming** *(optional · before scaffold)*
> Useful for locking in the official product name *(solution, packages, namespaces)* and optional tokens/assets before scaffolding.
>
> 1. **Create or extend brand identity now** — from scratch or partial refinement *(naming, color tokens, typography, logo, brand guide)*.
> 2. **Use existing brand/assets** — reuse what is already in the directory or specified, without creating new brand artifacts.
> 3. **Skip this step** — confirm the project name only and proceed to architecture and scaffold.
>
> 💡 **Recommendation:** `<if has_brand_assets: suggest 1 or 2 | else if graphical surface: suggest 1 or 3 | else: suggest 3>`

- If the user picks **`1`**: load the internal `brand-identity` guide via `amora-core context resolve --repo "<target_path>" --include-brand-identity` and follow `~/.amora/skills/level-1/brand-identity/SKILL.md` **AS IS** (reusing Stage A1 answers without repeating questions). Never mention the internal skill name. When done, advance immediately to **Stage A2** with the confirmed project name and assets.
- If the user picks **`2`** or **`3`**: confirm the project name (if not yet provided) and advance to **Stage A2**.

### Stage A2 — Unified Proposal (Architecture + Stack + Official Technical References)

Follow `l2-curation.md` to discover real official skills/docs (read-only catalog inspection via `amora-core catalog get`, NEVER mirroring before approval). Present ONE approval pause:

If `settings.profile.persona === "non_developer"`:

> 📐 **Initial plan for `<project-name>`**
> Here is how I propose setting up your project's foundation before we begin:
>
> **How the foundation will be organized:**
> `<2–3 plain lines explaining the organization proportional to scale, free of heavy technical jargon.>`
>
> **What is built now:** the verified initial structure ready for your first features in the next step.
>
> **Chosen tools:**
> `<2–3 plain lines explaining the stack choice and that latest stable versions plus official quality and security guides will be used.>`
>
> **Can I build this initial foundation now?**
> 1. **Yes, build it**
> 2. **I want to change something first** *(tell me what to adjust)*

If `settings.profile.persona === "developer"`:

> 📐 **Scaffold proposal — `<project-name>`**
> Review the architecture, latest stable stack (LTS/STS), and official technical sources before generation:
>
> **Topology & Architecture:** `<concise summary of layers/packages, selective test tiers, and initial foundation with build, lint, and tests passing (pure scaffold, zero features).>`
>
> **Recommended stack (Latest Stable LTS/STS):**
> | Layer | Choice | Rationale |
> | :--- | :--- | :--- |
> | `<Layer>` | `<Tech + verified latest stable version>` | `<Direct rationale>` |
>
> **Official technical references:**
> | Category | Area | Official source | Status |
> | :--- | :--- | :--- | :--- |
> | `tech` / `style` | `<Area>` | `<Official guide / Official docs>` | `Cached` / `New` |
>
> **Approve this proposal?**
> 1. **Approve and generate scaffold**
> 2. **Adjust something first** *(specify changes to architecture, stack, or references)*

### Stage A3 — Autonomous Scaffold Execution (Silent)

1. If the target directory does not exist yet, create it.
2. **Automatic local SDK/runtime provisioning**: if the required latest stable SDK/runtime is not installed locally, install/provision it automatically so build, tests, and local execution work out of the box (pause only if OS requires interactive privilege/password).
3. Complete approved Level 2 curation/mirroring per `l2-curation.md` (with `amora-core skill-architect` / `amora-core catalog mirror`).
4. Build strictly a **pure scaffold** (zero unsolicited product features):
   - Latest stable LTS/STS versions everywhere (including YAML/CI steps).
   - Strict `warnings as errors` (`warning_policy: "strict_zero"`, `warnings_as_errors: true`, `lts_sts_only: true`).
   - Initial runnable unit/smoke test + `.amora/test-tiers.json` validated via `amora-core test-tiers validate --repo "<target_path>"`.
   - Initial `.amora/project.json` (with `summary`, `stack`, `warning_policy: "strict_zero"`, `last_dependency_update_at: <now>`, `git_remote_provider: "none"` or detected) and initial `.amora/skills/level-3/business-domain/SKILL.md`.
   - Preserve any neutral files/brand assets already in the folder.
5. **Deterministic local Git check**: if `has_git` was `false`, run `git init` automatically and note that local version control was initialized because none existed.
6. **On-Demand Security Scanners (Silent)**: run `amora-core security ensure --repo "<target_path>"` to provision only the scanners applicable to this repository (reusing existing `PATH` tools or installing verified binaries under `~/.amora/tools/`) and run `amora-core security run --repo "<target_path>" --mode full` to confirm the initial scaffold passes with zero secret leaks or vulnerabilities.
7. Register the project (`amora-core project register --repo "<target_path>"`), rebuild local L3 index (`amora-core l3-index rebuild`), verify purity (`amora-core project validate-purity --repo "<target_path>"`), and verify build + lint (`0` warnings) + tests pass.

### Stage A4 — Standardized Closing (`new`)

If `settings.profile.persona === "non_developer"`:

> ✅ **Foundation ready — `<project-name>`**
> Everything verified and working in `<target_path>`.
>
> - **Status:** the application compiles and passed all initial checks with zero errors.
>
> **To test on your computer:**
> ```text
> <1–2 simple commands>
> ```
>
> *(Conditional — ONLY if the user spontaneously mentioned future feature ideas in Stage A1:)*
> **Ideas you mentioned:**
> - `<Idea 1>`
> Would you like me to save these ideas to the project backlog for later? *(Yes / No)*
>
> **Save version:** `<if git init was run: "Because this folder didn't have version history yet, I initialized local version control automatically to protect your project." + action per Git finish policy>`
> *(Optional — ONLY if no remote `origin` is configured:)*
> ☁️ **Want to keep a safe backup in the cloud?** *(Optional)*
> I can guide you step by step to connect this project to **GitHub** or **GitLab** (creating an account if needed, setting up the repository, CLI, and linking it here).
> 1. **Set up with GitHub** · 2. **Set up with GitLab** · 3. **Not now, keep local only**
>
> 🚀 **Next step:** when you're ready to build your first feature, type `/amora-work` *(or jot ideas down first in `/amora-backlog`)*.

If `settings.profile.persona === "developer"`:

> ✅ **Scaffold complete — `<project-name>`**
> Initial repository verified in `<target_path>`.
>
> - **Topology:** `<summary>`
> - **Stack:** `<list with versions>`
> - **Verification:** build · lint (`0` warnings) · initial tests · selective test tiers OK.
>
> ```text
> <dev / verify / test commands>
> ```
>
> *(Conditional — ONLY if the user spontaneously mentioned future feature ideas in Stage A1:)*
> **Mentioned ideas:** `<short list>`. Save these to the feature backlog? *(Yes / No)*
>
> **Git:** `<if git init was run: "Initialized local Git repository automatically (no .git found)." + action per Git finish policy>`
> *(Optional — ONLY if no remote `origin` is configured:)*
> ☁️ **Cloud remote (optional):** link this project to **GitHub** or **GitLab** now *(guided repo + CLI + per-project provider saved)*?
> 1. **GitHub** · 2. **GitLab** · 3. **Skip (keep local only)**
>
> 🚀 **Next step:** `/amora-work` for the first feature *(or `/amora-backlog` to plan items first)*.

If the user opts into GitHub or GitLab setup: guide account/CLI (`gh` or `glab`), create/link `origin`, persist `git_remote_provider: "github" | "gitlab"` in `project.json`, and re-register via `amora-core project register --repo "<target_path>"`.

---

## Path B — Adapt Existing Project (`onboard`)

**Strictly non-judgmental and brownfield-safe:**
- NEVER criticize existing code, never create unsolicited audit tasks, and never force dependency upgrades or warning fixes.
- **Respect legacy versions**: preserve the repository's actual runtime/dependency versions, automatically install/activate the matching local SDK/runtime if missing, and curate official technical references matching that version line (`--version-line`).
- **Brownfield warning policy**: if the repository already has pre-existing warnings, set `warning_policy: "no_new_warnings"`, `warnings_as_errors: false` (and `legacy_versions: true`, `lts_sts_only: false` if on older versions) so future work enforces **zero new warnings** without forcing unrelated legacy cleanup.
- **Read-only security scanner mapping**: run `amora-core security detect --repo "<target_path>"` silently to map applicable scanners without judging or scanning legacy findings during `onboard` (recommend `/amora-audit` at the end if the user wants a full security and quality review).

### Stage B1 — Silent Inspection & Confirmation Portrait

Respect `settings.profile.question_style` (`grouped` vs `one_by_one`) for the 2 questions below.

If `settings.profile.persona === "non_developer"`:

> 🔎 **I've reviewed your project**
> Folder analyzed: `<target_path>` *(none of your files were changed)*.
>
> - **What I found:** `<plain description of the application type — e.g., "a web app built with X and Y", no giant dependency list>`
> - **How it's organized:** `<human summary of the main parts>`
>
> 1. **Does this match what you expected for this project?** *(Feel free to correct or clarify anything.)*
> 2. **What is this application for, and is there any important rule I should know before we work on it?** *(You can answer "nothing to add".)*

If `settings.profile.persona === "developer"`:

> 🔎 **Repository reading — `<folder-name>`**
> Directory analyzed: `<target_path>` *(read-only, zero code modifications)*.
>
> - **Detected stack:** `<languages, frameworks, runtime, tooling>`
> - **Topology:** `<main modules/directories>`
> - **Existing checks:** `<build/lint/test scripts or "none configured">`
>
> 1. **Is this mapping accurate?** *(Point out anything important that was missed.)*
> 2. **Any business context or critical constraints not obvious from the code?** *(Or "nothing to add".)*

### Stage B2 — Official Technical References Proposal (1 Approval Pause)

Discover official skills/docs matching the repository's actual stack and version lines (read-only catalog check first; NEVER mirror before approval):

If `settings.profile.persona === "non_developer"`:

> 📐 **Technical guides for `<project-name>`**
> None of your project files will be modified — I will only prepare official guides for the tools already used here.
>
> Based on what this application uses (`<plain summary>`), I'll prepare the official references so we can work safely and reliably.
>
> **Ready to continue?**
> 1. **Yes, continue**
> 2. **Adjust something first**

If `settings.profile.persona === "developer"`:

> 📐 **Official technical references — `<project-name>`**
> Review the official sources before completing onboarding *(zero modifications to your repository code)*:
>
> | Category | Area | Official source | Status |
> | :--- | :--- | :--- | :--- |
> | `tech` / `style` | `<Area>` | `<Official guide / Official docs>` | `Cached` / `New` |
>
> **Confirm?**
> 1. **Approve and continue**
> 2. **Adjust references**

### Stage B2.5 — Optional Brand Identity (before Stage B3)

If `settings.profile.persona === "non_developer"`:

> 🎨 **Project visual identity** *(optional)*
> Before finishing setup, would you like to create or complete this application's brand identity *(colors, fonts, logo, or visual guide)*?
>
> 1. **Create or complete brand identity now** — build from scratch or extend materials already in the project.
> 2. **Already ready** — just recognize the visual materials already in the project.
> 3. **Not needed now** — finish setup without touching brand assets.
>
> 💡 **Recommendation:** `<if has_brand_assets: suggest 2 or 1 | else: suggest 3 or 1>`

If `settings.profile.persona === "developer"`:

> 🎨 **Brand identity & assets** *(optional · before finalizing)*
> Would you like to create or extend this project's visual identity/tokens now?
>
> 1. **Create or extend now** — from scratch or partial refinement of existing brand artifacts.
> 2. **Use existing brand/assets** — map existing repository assets only *(zero changes)*.
> 3. **Skip** — complete onboarding leaving repository files 100% untouched.
>
> 💡 **Recommendation:** `<if has_brand_assets: suggest 2 or 1 | else: suggest 3 or 1>`

- If **`1`**: load `brand-identity` via `amora-core context resolve --repo "<target_path>" --include-brand-identity` and follow it **AS IS** (never naming the internal skill), then proceed to **Stage B3**.
- If **`2`** or **`3`**: proceed directly to **Stage B3** without touching repository files.

### Stage B3 — Safe Adaptation (Silent)

1. Provision the matching local SDK/runtime automatically if absent on this machine.
2. Complete approved Level 2 curation/mirroring (using `--version-line` when targeting a legacy version line).
3. Write `.amora/project.json` (with `summary`, `stack`, `warning_policy`, `legacy_versions`, `last_dependency_update_at: null`, `git_remote_provider`) and initial `.amora/skills/level-3/business-domain/SKILL.md`.
4. If `has_git` was `false`, run `git init` automatically.
5. Register project (`amora-core project register --repo "<target_path>"`), rebuild local L3 index (`amora-core l3-index rebuild`), and validate purity (`amora-core project validate-purity --repo "<target_path>"`).

### Stage B4 — Standardized Closing (`onboard`)

If `settings.profile.persona === "non_developer"`:

> ✅ **All set — `<project-name>` is ready**
> Your files remain 100% intact in `<target_path>`.
>
> - **Project memory ready:** I now understand how this application works to help you going forward.
>
> **Save version:** `<if git init was run: brief explanation + action per Git finish policy>`
> *(Optional — ONLY if no remote `origin` is configured:)*
> ☁️ **Want to keep a safe backup in the cloud?** *(Optional — GitHub or GitLab)*
> 1. **Set up with GitHub** · 2. **Set up with GitLab** · 3. **Not now, keep local only**
>
> 🚀 **What you can do next:**
> - Want a general review suggesting improvements or fixes? Type `/amora-audit` *(optional)*.
> - Want to check and update project technology versions? Type `/amora-update`.
> - Want to build something new or fix an issue? Type `/amora-work` *(or organize your queue in `/amora-backlog`)*.

If `settings.profile.persona === "developer"`:

> ✅ **Onboarding complete — `<project-name>`**
> Existing code 100% intact in `<target_path>`.
>
> - **Context ready:** initial project documentation and technical references are ready across all your AI assistants.
>
> **Git:** `<if git init was run: brief note + action per Git finish policy>`
> *(Optional — ONLY if no remote `origin` is configured:)*
> ☁️ **Cloud remote (optional):** link to **GitHub** or **GitLab** now? `1. GitHub` · `2. GitLab` · `3. Skip`
>
> 🚀 **Next steps:** `/amora-audit` *(optional)* · `/amora-update` · `/amora-work` · `/amora-backlog`.
