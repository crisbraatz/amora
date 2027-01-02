<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/readme/banner-readme-en-us-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/readme/banner-readme-en-us-light.png">
    <img alt="Amora — A developer's best friend." src="assets/brand/readme/banner-readme-en-us-light.png" width="760">
  </picture>
</p>

<p align="center">
  <strong>Serious software engineering for everyone building with AI.</strong><br>
  Personalize how your AI communicates, switch assistants mid-task without losing progress, enforce real security and testing automatically, and keep every repository spotless.
</p>

<p align="center">
  <a href="https://github.com/crisbraatz/amora/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/crisbraatz/amora/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/crisbraatz/amora/releases/latest"><img alt="Latest Release" src="https://img.shields.io/github/v/release/crisbraatz/amora?color=AD1757&label=release"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-35142F.svg"></a>
  <a href="docs/README.md"><img alt="Documentation" src="https://img.shields.io/badge/docs-technical%20guide-35142F.svg"></a>
</p>

---

## Why Amora Exists

Building software with AI feels effortless for the first ten minutes — and unpredictable after the first hour:

- **You hit a usage limit mid-feature** and switching to another AI assistant forces you to re-explain the entire codebase, architecture, and half-finished changes from scratch.
- **You inherit generic "AI-slop" screens, outdated APIs, or silent security gaps** because raw models rely on stale training data or unvetted prompt packs copied from random marketplaces.
- **Your repository fills up with temporary plans, scratch prompts, and half-finished branches** instead of clean, maintainable code and living technical documentation.
- **First-time builders get buried in Git and terminal jargon**, while senior engineers waste time fighting verbose hand-holding instead of reviewing blast radius, contracts, and test evidence.

**Amora** solves all four at once by separating **deterministic engineering state** (an atomic local engine, isolated Git worktrees, sanitized checkpoints, static security gates, and selective test tiers) from **AI reasoning** — turning any supported AI coding assistant into a calm, structured engineering partner.

---

## Built for Both Audiences — One Uncompromising Quality Bar

Amora lets every person choose how the AI communicates — language, depth, question rhythm, autonomy, and Git workflow — while enforcing the **exact same production-grade engineering rigor** underneath.

| Dimension | `Non-developer` Profile | `Developer` Profile |
| :--- | :--- | :--- |
| **Voice in Chat** | Plain everyday language, zero Git/terminal/infra jargon | Direct, high-signal engineering precision with rationale & blast radius |
| **Same Decision Example** | *"Who should be able to invite people to this app? Restricting invites to admins prevents unauthorized access, and I'll test that rule automatically."* | *"Enforcing admin-only RBAC on `POST /invitations`, recording the contract in the domain ADR, and adding unit + negative `403` integration tests under the `affected` tier."* |
| **Visual Confidence** | Guided visual plans + optional snapshots or live local preview before finishing | Wave-ordered DAG with `scope_files`, `Given / When / Then` criteria, and optional `UI_REVIEW` |
| **Under the Hood** | **Identical**: latest stable LTS/STS stack, `0` warnings, curated official skills, 5 on-demand security scanners, isolated worktrees, and clean `en-US` repository code | **Identical**: latest stable LTS/STS stack, `0` warnings, curated official skills, 5 on-demand security scanners, isolated worktrees, and clean `en-US` repository code |

---

## What You Get Out of the Box

- **Seamless Cross-AI Continuity**: Start in **Claude Code**, hit a quota limit, and pick up from the exact next task in **OpenAI Codex**, **Google Antigravity**, **Cursor**, **GitHub Copilot**, or any other supported assistant via `claim-once` locks and secret-sanitized 8 KB handoffs.
- **Curated Engineering Skills You Never Have to Hunt For**: Ships **17 built-in, technology-agnostic Level 1 disciplines** (architecture, security, testing, WCAG 2.2 accessibility, anti-AI-slop craft, fluid motion, brand identity, performance, observability, Git) plus an embedded **4-Criterion Official Curation Engine** (`C1` Official Maintainer → `C2` Verified Reference Company → `C3` Distinguished Expert with Proof → `C4` Official Docs) that strictly bans popularity leaderboards and scans every external source statically with pinned **NVIDIA SkillSpector (`--no-llm`)** before saving a single byte.
- **Multi-Layer Security Without Bloating Your Machine**: Provisions up to **5 industry security scanners on demand** proportional to your repo (**Gitleaks**, **OSV-Scanner**, **Opengrep**, **Trivy**, **Zizmor**), redacts secrets before persisting checkpoints, enforces stable LTS/STS releases only, and ships SLSA Build Provenance-attested release archives.
- **Fast Selective Test Tiers (`fast`, `affected`, `full`)**: Runs fast unit/static gates per wave, diff-mapped `affected` suites + critical smoke tests during independent verification, and Linux-first cross-OS expansion for multi-platform repos — scaling cleanly as your codebase grows.
- **Living Project Memory & Zero Repository Clutter**: Temporary worktrees, session checkpoints, and disposable local SQLite3 FTS5 search indexes live outside your repo under `~/.amora/` and are deleted immediately on delivery. Your repository keeps only finished code, versioned Markdown domain docs (`level-3`), curated stack guides (`level-2`), and a lightweight 3-kind backlog.
- **Any Language in Chat, Standardized `en-US` on Disk**: Converse naturally in English, Português, Español, or any other language while code, commits, schemas, tests, and domain docs stay clean and consistent in `en-US`.

---

## Install in One Command

### macOS & Linux

```sh
curl -fsSL https://raw.githubusercontent.com/crisbraatz/amora/main/installers/install.sh | sh
```

### Windows (PowerShell)

```powershell
irm https://raw.githubusercontent.com/crisbraatz/amora/main/installers/install.ps1 | iex
```

Open a new terminal and run **`amora`** (no flags to remember) to launch the interactive full-screen terminal app, verify your dependencies, and see which AI assistants were connected automatically.

> Need prerequisite details (`Git`, `Node.js Active LTS >= 26`, `Python 3 + FTS5`, `uv`, pinned `SkillSpector`) or environment overrides? See [Chapter 1 — Getting Started & Installation](docs/getting-started.md).

---

## How Every Delivery Works

```text
  Intent & Alignment   ──▶   Act 1: Visual Plan   ──▶   Isolated Wave Build   ──▶   Independent Verify   ──▶   Clean Delivery
  (profile-adapted)          (single approval)          (git worktree + fast)       (security + affected       (L3 docs + Git +
                                                                                     + optional UI preview)     zero debris)
```

1. **Align briefly** — Answer concise questions tailored to your profile (`grouped` or `one_by_one`), skipping everything already clear from your prompt or existing codebase.
2. **Approve one clear visual plan** — Review scope, architecture rationale, `Given / When / Then` acceptance criteria, and (for UI work) confirm via a single unified menu recommending `live_preview` or `snapshots` before committing (or opt out with `none`). Zero project files are modified before approval.
3. **Execute autonomously in isolation** — Amora works wave by wave inside an isolated Git worktree, running `fast` static and unit gates after each wave and writing secret-sanitized checkpoints so you can pause or switch AIs anytime.
4. **Verify independently & review visually** — A clean-context verifier audits the full diff, runs selective `affected`/`full` tests and diff-scoped security scanners, checks repository purity, and pauses at `UI_REVIEW` (keeping changes uncommitted across any adjustment rounds until you approve).
5. **Deliver spotless results** — Updates living domain docs and ADRs, creates one clean commit after approval, finishes Git per your policy, deletes the temporary session and worktree immediately, and presents a crisp summary.

---

## 8 Canonical Commands (Inside Your AI Assistant)

Amora registers **exclusively 8 single-scope slash commands** across your AI assistants — never exposing internal skills or cluttering your command menu:

| Command | Single Responsibility |
| :--- | :--- |
| `/amora` | Read-only dashboard: project summary, backlog counts (highlighting `high` fixes), active sessions, stack + versions, or top 5 recent projects |
| `/amora-project` | Start a greenfield project (`new`) with latest stable LTS/STS stack & optional brand identity, or onboard an existing repository (`onboard`) 100% read-only |
| `/amora-work` | Build, change, or remove a feature, run a technical task, or diagnose and fix a bug end to end |
| `/amora-backlog` | List, add, edit, remove, or launch (`Execute`) planned `feature`, `task`, and prioritized `fix` items |
| `/amora-session` | Inspect, resume (`claim-once`), or discard an unfinished session — even across different AI assistants |
| `/amora-audit` | Run a read-only security, architecture, and quality audit to surface prioritized `fix` and `task` findings |
| `/amora-update` | Review project stack versions, apply stable LTS/STS upgrades (auto-provisioning local SDKs), and refresh official stack guides |
| `/amora-config` | View or update global language, profile, explanation style, question style, autonomy, and Git finish preferences |

---

## Connected AI Assistants & Interactive Terminal App

Amora automatically detects, links, and SHA-256-reconciles **9 Tier-1 AI assistants** (with complete freedom to choose any model inside your assistant):

**Claude Code** · **OpenAI Codex** · **Google Antigravity** · **Cursor** · **Windsurf** · **OpenCode** · **GitHub Copilot** · **Roo Code** · **Cline**

For environment diagnostics, atomic self-updates (with open-session protection and rollback), and safe global-only uninstallation, open any terminal and type:

```sh
amora
```

Navigate **1 Overview · 2 Doctor · 3 Update · 4 Uninstall** with `Tab` / `←` `→`, confirm with `Enter`, and exit with `q` (localized automatically to `en-US`, `pt-BR`, and `es`, with full `NO_COLOR` support).

---

## Technical Documentation (Logical Reading Sequence)

All documentation under [`docs/`](docs/README.md) is written as a structured, versioned technical narrative covering every part of Amora from first install to supply-chain verification:

| Chapter | Guide | What You Will Learn |
| :--- | :--- | :--- |
| **Overview** | [Documentation Home](docs/README.md) | System philosophy, deterministic core vs. AI reasoning, and global vs. repository topology |
| **Chapter 1** | [Getting Started & Installation](docs/getting-started.md) | Prerequisites, POSIX/Windows installers, env overrides, 3-step onboarding, and the `amora` TUI |
| **Chapter 2** | [Adaptive Experience, Brand Craft & Project Lifecycle](docs/audience-and-experience.md) | Dual profiles, greenfield vs. brownfield inspection, built-in brand identity, Anti-AI-Slop craft, and the 3-kind backlog |
| **Chapter 3** | [Workflow, Worktrees, Selective Test Tiers & Cross-AI Sessions](docs/workflow-and-sessions.md) | Three-Act delivery, isolated worktrees, `fast`/`affected`/`full` + cross-OS tiers, formal state machine, and `claim-once` resume |
| **Chapter 4** | [Three-Tier Private Skill Architecture](docs/skills-architecture.md) | All 17 built-in Level 1 domains, 4-Criterion Level 2 curation & 30-day mirror catalog, and Level 3 Markdown + zero-LLM SQLite FTS5 |
| **Chapter 5** | [Security & Engineering Invariants](docs/security-and-invariants.md) | Zero-warning & LTS/STS invariants, SkillSpector zero-execution scanning, 5 on-demand security scanners, purity checks, and SLSA releases |
| **Chapter 6** | [Commands, TUI, Engine CLI & Configuration Reference](docs/commands-reference.md) | Complete specification of all 8 `/amora*` commands, `amora` TUI tabs, `amora-core` JSON CLI, and `settings.json` |
| **Chapter 7** | [AI Adapters & Model Freedom](docs/adapters-and-models.md) | All 9 AI assistant paths, dual-signal detection, SHA-256 reconciliation, model freedom, and multi-provider testing |
| **Chapter 8** | [Architecture Decision Records (ADRs)](docs/architecture/) | Immutable records documenting Amora's core architectural choices |

---

## Community & License

- [Contributing](CONTRIBUTING.md) · [Code of Conduct](CODE_OF_CONDUCT.md) · [Support](SUPPORT.md) · [Security Policy](SECURITY.md) · [Changelog](CHANGELOG.md)
- Released under the [MIT License](LICENSE).
