# Changelog

All notable changes to **Amora** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) (stable releases only; no pre-release channels).

## [Unreleased]

## [1.0.1] - 2027-01-02

### Fixed

- **OpenAI Codex canonical skill discovery (`~/.codex/skills/<cmd>/SKILL.md`)**: Switched the `codex` adapter from deprecated `~/.codex/prompts/<cmd>.md` (removed in Codex CLI `>= 0.117.0`) to `skill_entrypoint_md` under `~/.codex/skills/<cmd>/SKILL.md` so all 8 canonical `/amora*` commands appear natively in Codex (`$` / `/skills`). Reconciling an existing `1.0.0` installation automatically migrates the 8 entrypoints and cleans up legacy Amora files (and empty `prompts/`) without touching user-owned files.
- **Backlog-aware Feature Sub-Menu in `/amora-work`**: Updated Stage 0B and the Feature Sub-Menu recommendations so projects with planned backlog features direct users to `/amora-backlog` instead of recommending `Create (1)` solely because zero features are documented yet.
- **Proactive UI Review & Zero Premature Commits (`amora-work` & `three-act-delivery.md`)**: Replaced the competing numbered lists in Stage 2 with a single unified approval + visual review menu recommending local preview/snapshots for graphical UI changes, prevented silent fallback to `none` on plain approvals, and enforced zero `git commit` calls until the user explicitly approves the visual review and any adjustment rounds.

## [1.0.0] - 2027-01-02

### Added

- **Deterministic Core Engine (`amora-core`, strict TypeScript on Node.js Active LTS >= 26, zero runtime npm dependencies)**:
  - Atomic filesystem persistence with cross-platform `lockdir` concurrency control, path traversal containment, SHA-256 verification, and pre-persistence secret sanitization (`sanitizer.ts`).
  - Deterministic OS locale detection (`src/core/locale.ts`) and 3-step adaptive first-run onboarding (`non_developer` and `developer` profiles, conversation language, explanation style, question style, autonomy, and all 4 Git finish combinations) stored globally in `~/.amora/settings.json`.
  - Deterministic directory inspection (`amora-core project inspect`) with closed greenfield allowlist, `home_directory` / global `~/.amora` guard, brownfield detection, remote provider detection, and 7-day update staleness tracking.
  - Ephemeral session state machine (`INIT -> ... -> COMPLETED`), isolated Git worktree management (`~/.amora/worktrees/`), `claim-once` cross-AI ownership locks, 8 KB UTF-8 capped secret-sanitized `handoff.md` and task briefings, conflict-safe rebasing, and immediate zero-residue cleanup.
  - Lightweight 3-kind versioned backlog (`feature`, `task`, and criticality-ranked `fix` with non-sequential 4-character IDs).
  - Selective test-tier planner (`amora-core test-tiers <plan|validate>`) supporting `fast`, `affected`, and `full` tiers, fail-closed Git diff handling, dynamic timeouts, and Linux-first cross-OS expansion.
  - On-demand multi-layer security scanners (`amora-core security <detect|ensure|run>`) supporting **Gitleaks**, **OSV-Scanner**, **Opengrep**, **Trivy** (Docker/IaC), and **Zizmor** (GitHub Actions) with `PATH`-first reuse, SHA-256 provisioning into `~/.amora/tools/`, secret redaction, and normalized `fix` output.
- **8 Canonical Single-Scope `/amora*` Commands & 9 Tier-1 AI Adapters**:
  - Single-scope commands (`/amora`, `/amora-config`, `/amora-project`, `/amora-backlog`, `/amora-work`, `/amora-session`, `/amora-update`, `/amora-audit`) with zero auto-dispatch and zero leaked internal engine terminology.
  - Automatic dual-signal detection and SHA-256 reconciliation across **Claude Code**, **OpenAI Codex**, **Google Antigravity**, **Cursor**, **Windsurf**, **OpenCode**, **GitHub Copilot**, **Roo Code**, and **Cline**, with complete AI model selection freedom.
- **Three-Tier Private Skill Architecture**:
  - **Level 1**: 17 built-in, surface-gated, technology-agnostic engineering domains (including `ui-craft-anti-slop`, `motion-interaction-design`, `ux-accessibility-ergonomics`, and opt-in `brand-identity`).
  - **Level 2**: Embedded private `skill-architect` curation engine enforcing the 4-Criterion Official Authority Policy (Skills First, leaderboard ban), zero-execution static security scanning via pinned **NVIDIA SkillSpector `v2.14.0`** (`--no-llm`), two-stage validation (`unittest` + `validate_skill.py`), and a 30-day fixed-TTL full-mirror reuse catalog (`~/.amora/catalog/level-2/`).
  - **Level 3**: Committed `en-US` Markdown business-domain specifications and ADRs indexed locally via disposable per-worktree zero-LLM Python `sqlite3` FTS5 (`l3_index.py`).
- **Flagless Full-Screen Interactive Terminal App (`amora`)**:
  - Ink 8 + React 19 full-screen alternate-buffer TUI bundled via `esbuild` into a self-contained ESM entrypoint (`dist/src/cli/index.js`, zero `node_modules/` in release archives).
  - 4 tabs (**Overview · Doctor · Update · Uninstall**) with keyboard-only navigation, aligned `[OK]`/`[FAIL]` indicators, `NO_COLOR` compliance, automatic localization (`en-US`, `pt-BR`, `es`), open-session update guard with atomic rollback, safe `Cancel`-default global-only uninstallation, and clean non-TTY degradation.
- **Cross-Platform Installers, Technical Storytelling Documentation & Supply-Chain Security**:
  - Strict POSIX `installers/install.sh` (`shellcheck -s sh`) and Windows `installers/install.ps1` (PS 5.1+/7+ with WindowsApps Python stub filtering) with SHA-256 archive verification.
  - Complete 8-chapter technical storytelling documentation under `docs/` and dual-audience `README.md`.
  - Automated CI across Linux, macOS, and Windows with selective test tiers, dedicated `Security` gate (`Gitleaks`, `OSV-Scanner`, `Opengrep`, `Zizmor`), live multi-provider AI command tests (including Cross-AI Resume), main-branch RC tag enforcement, and **SLSA Build Provenance Attestation** (`actions/attest-build-provenance@v4`).
