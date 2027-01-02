# Amora Level 2 Curation Pointer (Embedded `skill-architect` AS IS)

Use this protocol **exclusively** in the 3 authorized curation moments:
1. **Project setup (`/amora-project`)**: initial `new` or `onboard` proposal (for legacy brownfield repos, target the repository's actual version line via `--version-line` without forcing upgrades).
2. **Deliveries introducing a new technology (`/amora-work` or `/amora-backlog` `Execute`)**: whenever introducing a new library, framework, runtime, SDK, or tool not yet covered by `<repo>/.amora/skills/level-2/` — whether detected during alignment, during planning, or mid-execution. *(Conversely, whenever changing/removing code completely eliminates a technology from the repository, remove its obsolete skill silently via `amora-core project remove-l2 --repo <repo> --skill <name>` with zero user interruption.)*
3. **Project updates (`/amora-update`)**: mandatory post-bump check via Update Mode (`diff_sources.py`). If existing sources refresh incrementally, apply silently; if coverage drops (source removed/unreachable, major upgrade, or uncovered area), request approval for the replacement sources before curating the gap.

## 1. Delegate AS IS to Embedded `skill-architect`

**Do NOT invent or shortcut curation rules.** Read and execute `~/.amora/engine/skill-architect/SKILL.md` **AS IS** (along with its selective references: `references/curation-policy.md`, `references/create-workflow.md`, `references/generated-skill-architecture.md`, `references/update-workflow.md`, and `references/reporting-rules.md`), obeying every invariant verbatim:

- **Two mandatory discovery passes — Skills First**: Pass 1 hunts for existing authoritative skills (Criteria 1 → 2 → 3); Pass 2 uses Criterion 4 official documentation only to complement formal specs or cover areas where Pass 1 found no qualifying skill. Never use skill leaderboards or popularity-ranked aggregators.
- **AS IS bundling for curated skills & synthesis for docs only**: Copy approved curated skills verbatim into `references/bundled/<source-id>/` (`SKILL.md` → frontmatter-free `GUIDE.md`); synthesize only official documentation into `references/<area>.md`. Never rewrite or alter bundled upstream skill files.
- **All-or-nothing zero-execution static security**: Never execute candidate scripts; if any staged skill fails static security scanning, condemn and discard the entire skill.
- **Mandatory tests, strict separation, and reporting**: Include passing `tests/test_*.py`, enforce latest stable **LTS/STS** versions (or the repository's pinned legacy version line during brownfield `onboard`) and the project's warning policy in synthesized modules, never link to or load `upstream/` during normal execution, and keep all on-disk output in `en-US`.

## 2. Amora Integration Pointer (The Only Adaptations Over Standalone `skill-architect`)

1. **Internal Only**: Never instruct the user to invoke `skill-architect` manually and keep internal engine telemetry silent in chat (per `core-invariants.md`).
2. **Read-Only Catalog Check Before Approval (NEVER Mirror Before Approval)**:
   - During discovery, inspect the global Level 2 catalog **read-only** via `amora-core catalog get --skill <skill-name> [--version-line <ver>]` and read `<skill_dir>/manifest.json` to verify whether a fresh cached guide already covers the exact proposed sources.
   - **NEVER** run `amora-core catalog mirror`, `fetch`, `snapshot`, `bundle`, or write into `<repo>/.amora/skills/level-2/` before explicit user approval — a catalog match MUST NEVER bypass the approval gate.
3. **Profile-Adapted Presentation of the Mandatory Approval Gate**:
   - Complete `skill-architect`'s Pass 1 (Skills) + Pass 2 (Official Docs) discovery **before** presenting the proposal so every row names a concrete vetted guide or official documentation URL (never present placeholder rows such as "Discovery pass to identify the source").
   - Present the source proposal in the user's conversation language before mirroring or downloading, referring to them naturally as **official technical references / guides** (NEVER leak `L1`/`L2`/`L3`, `Level 2`, `catalog`, `skill-architect`, `purity`, scanner names, hashes, TTL, or `upstream/`), adapted cleanly to `settings.profile.persona`:
     - **`non_developer`**: 2–3 plain-language sentences summarizing that official quality and security guides for the chosen tools will be prepared + confirmation.
     - **`developer`**: Concise table (`Category` · `Area` · `Official source` · `Status`: `Cached` / `New`) with real vetted URLs/sources + confirmation.
   - As required by `skill-architect`, if **any** proposed source requires an external account, API key, subscription, or integration, explicitly offer after the proposal to search for account-free/integration-free alternatives.
4. **Deterministic Execution via `amora-core` Pointer (Only After Approval)**:
   - **Reuse from catalog** (only if a fresh `amora-core catalog get` entry matches the exact approved sources and the user did not alter them):
     ```sh
     amora-core catalog mirror --skill <skill-name> --repo <repo> [--version-line <ver>]
     ```
   - **Otherwise run `skill-architect` through `amora-core skill-architect`**:
     - `amora-core skill-architect fetch --kind <skill|official_documentation> --url <url> --out-dir <stage-dir>` (capture returned `source_ref` and `snapshot_format` into `--metadata`)
     - `amora-core skill-architect scan --path <stage-dir>`
     - `amora-core skill-architect scaffold --parent <repo>/.amora/skills/level-2 --name <skill-name> --description "<desc>" [--areas-json <file>]`
     - `amora-core skill-architect snapshot --skill-dir <dir> --source-dir <stage-dir> --metadata <meta.json>`
     - `amora-core skill-architect bundle --skill-dir <dir> --source-id <id> --mode <full_as_is|partial_as_is> [--include path1,path2]` (comma-separated `--include`)
     - `amora-core skill-architect diff --skill-dir <dir> --capture-before <before.json>` / `--staging-root <stage> [--removed-sources a,b] [--unreachable-sources c] [--dropped-area-sources d]`
     - `amora-core skill-architect remove-source --skill-dir <dir> --source-id <id>`
     - `amora-core skill-architect finalize-l2 --skill-name <name> --skill-dir <repo>/.amora/skills/level-2/<name> --tags <t1,t2> [--source-version "<ver>"]` (runs mandatory `unittest` + `validate_skill.py` and mirrors to the global catalog)
5. **Keep `project.json` in Sync**: Ensure every added Level 2 skill name is recorded in `<repo>/.amora/project.json` (`level2_skills`), and remove obsolete skills silently via `amora-core project remove-l2 --repo <repo> --skill <name>`.
