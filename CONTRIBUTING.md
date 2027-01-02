# Contributing to Amora

Thank you for your interest in contributing to **Amora** (*A Developer's best friend*)!

## Prerequisites

- **Git** (latest stable)
- **Node.js** Active LTS (`>= 26.0.0`)
- **Python 3** (`>= 3.9` with `sqlite3` FTS5)
- **`uv`** and pinned **NVIDIA SkillSpector (`v2.14.0`)**
- Optional for installer linting: `shellcheck` and `pwsh`

## Engineering Non-Negotiables

1. **English Only On Disk**: All source code, comments, CLI messages, docs, skills, schemas, tests, and commit messages must be in `en-US`.
2. **Treat Warnings as Errors**: Every change must pass `npm run verify` (`tsc --noEmit`, `eslint . --max-warnings=0`, `build`, and all automated tests) and `npm run verify:content`.
3. **Stable LTS / STS Only**: Never introduce `alpha`, `beta`, `rc`, `canary`, or `nightly` dependencies, runtimes, or CI/CD workflow actions — always keep runtimes, packages, and workflow steps on their latest stable LTS/STS major versions.
4. **Strict Agnosticism**: Keep `src/` and `content/` free of hardcoded language/framework/forge/model assumptions (repository CI workflows under `.github/` apply exclusively to developing Amora itself).
5. **Conventional Commits**: Format commit messages per [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) (e.g., `feat(core): add atomic lockdir recovery`, `fix(cli): filter Windows Store python stub`).
6. **Development Skills**: Refer to `dev-skills/` when editing TypeScript, Node.js, or shell/PowerShell installer code (note that `dev-skills/` is excluded from release bundles).

## Local Verification & Selective Test Tiers

Amora uses three deterministic test tiers (`fast`, `affected`, `full`) controlled by `scripts/test-tiers.config.json` and `scripts/test-tiers.mjs`:

```bash
npm ci
npm run test:fast       # Typecheck, ESLint (--max-warnings=0), build, pure unit tests (~10s)
npm run test:affected   # Fast + smoke set + only impacted areas/skills from Git diff (Linux-first on CI)
npm run test:full       # 100% unit, integration, E2E, all 22 skills verify:content, Python test suites
npm run test:plan       # Preview the deterministic plan JSON for the current diff
```

- **PRs & pushes to `main`**: CI runs `affected` (defaulting to Linux `ubuntu-latest` for OS-independent edits like docs, commands, protocols, or Markdown skills, and expanding automatically to `macos-latest` + `windows-latest` whenever `src/**`, `installers/**`, scripts, or shared triggers change).
- **Release RC tags (`vX.Y.Z-rc.N`) & manual `workflow_dispatch`**: Always run **`full`** across all three operating systems, and `validate-rc` verifies `HEAD` is an ancestor of `origin/main` so tags can never be cut from unmerged feature branches.

### Multi-Provider AI Command Behavior Tests (Optional Local Suite)

To test all 8 `/amora*` commands end-to-end against realistic non-committed sandbox projects (using an isolated temporary `AMORA_HOME` that never touches `~/.amora/`), run:

```bash
npm run test:commands:ai
```

Requires at least one of the three supported AI CLIs authenticated locally using its cheapest/fastest tier (zero hardcoded model versions):
- **Claude Code** (`claude` — cheap alias `haiku`)
- **OpenAI Codex** (`codex` — dynamically selects cheapest fast model from local cache, e.g. `terra` / `luna` / `mini`)
- **Google Antigravity** (`agy` — dynamically selects cheapest low-effort model, e.g. `hydrogen` / `helium` low, and reads live remaining quota via `agy usage`)

The runner automatically detects installed CLIs, picks the provider with the highest available quota/headroom, and fails over automatically on rate-limit errors. You can override with `AMORA_AI_TEST_PROVIDER=claude|codex|agy` and `AMORA_AI_TEST_MODEL=<model>`.

## Release Policy (RC Validation -> Automated Stable Promotion)

Amora **never publishes pre-release builds to end users**. To prevent broken final tags if CI fails:

1. **Pull Requests**: Contributors record user-facing changes under `## [Unreleased]` in `CHANGELOG.md`.
2. **Release Preparation**: Maintainers bump `package.json` to stable `X.Y.Z`, move `[Unreleased]` entries to `## [X.Y.Z] - YYYY-MM-DD` in `CHANGELOG.md`, and merge to `main`.
3. **Internal RC Validation Tag**: Maintainers push an internal release-candidate tag `vX.Y.Z-rc.N` (e.g., `v1.0.0-rc.1`).
   - RC tags **never** create a GitHub Release and remain permanently rejected by `install.sh`, `install.ps1`, and `amora --update`.
   - The release workflow validates `package.json`, `CHANGELOG.md`, and runs the full multi-OS verification matrix (`ubuntu-latest`, `macos-latest`, `windows-latest`), installer lints, E2E tests, and `verify:content`.
4. **Automatic Final Promotion**: Only when 100% of RC checks succeed does the workflow automatically create and push the immutable stable tag `vX.Y.Z` on the exact verified commit and atomically publish the GitHub Release (draft -> `Latest`).
5. **Failure & Immutability Rule**: If an RC fails, no final tag or release is created — fix forward on `main` and push `vX.Y.Z-rc.(N+1)`. Published stable tags (`vX.Y.Z`) are never moved or deleted; post-release fixes ship as `vX.Y.(Z+1)`.
