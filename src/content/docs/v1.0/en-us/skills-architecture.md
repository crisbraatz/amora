---
title: Three-Tier Private Skill Architecture
description: All 17 built-in Level 1 domains, Level 2 4-Criterion official curation and 30-day mirror catalog, and Level 3 Markdown business domain with zero-LLM SQLite3 FTS5.
version: v1.0
locale: en-us
docSlug: skills-architecture
chapter: 4
order: 4
---

> **Where we are in the story**: Instead of asking users to hunt for prompt packs or gamble on unvetted marketplaces, Amora organizes engineering knowledge into three private, selectively loaded tiers — keeping AI context lean, verifiable, and grounded in authoritative sources.

## 1. Zero Exposed Internal Skills

Amora **never** registers internal skills (`Level 1`, `Level 2`, `Level 3`, `brand-identity`, or `skill-architect`) as user-invokable commands. Only the **8 canonical `/amora*` commands** appear in your AI assistant's menu, and `amora-core context resolve` loads strictly the minimal modules needed for the active surface and task.

## 2. Level 1 — 17 Built-In Technology-Agnostic Engineering Domains

Level 1 skills ship globally inside `~/.amora/skills/level-1/` and never enter project repositories:

### Core Engineering (12 Domains — All Surfaces)

| Domain | Engineering Discipline Enforced |
| :--- | :--- |
| `requirements-engineering` | Discovery, edge-case analysis, and testable `Given / When / Then` acceptance criteria |
| `software-architecture` | Proportional architecture, clean module boundaries, dependency inversion, and ADRs |
| `security-engineering` | Threat modeling, least privilege, input validation, secret hygiene, and supply-chain safety |
| `software-testing` | Test pyramid, deterministic fixtures, selective tiers (`fast`/`affected`/`full`), negative coverage |
| `code-quality-and-review` | Idiomatic readability, low complexity, dead-code removal, strict zero-warning discipline |
| `debugging-and-recovery` | Hypothesis-driven root-cause analysis, minimal reproducers, and regression tests |
| `observability-reliability` | Structured logging, actionable errors, timeouts, retries, and graceful degradation |
| `performance-efficiency` | Measurement before optimization, algorithmic & I/O efficiency, clean caching invariants |
| `data-persistence-modeling` | Schema evolution, atomic writes, migrations, concurrency locks, and integrity constraints |
| `git-engineering` | Atomic Conventional Commits (`en-US`), conflict-safe rebasing, and isolated worktrees |
| `technical-documentation` | Concise, versioned living documentation and clear onboarding guides |
| `release-delivery-engineering` | Stable SemVer LTS/STS, deterministic builds, checksums, and safe release promotion |

### Surface-Gated Domains (5 Domains)

| Domain | Active Surfaces | Discipline |
| :--- | :--- | :--- |
| `api-interface-contracts` | `api`, `web`, `mobile-native`, `desktop`, `library`, `cli` | Stable contracts, schema validation, and explicit error contracts |
| `ux-accessibility-ergonomics` | `web`, `mobile-native`, `desktop`, `cli`, `script` | WCAG 2.2 AA contrast/keyboard/focus on UI; `NO_COLOR` and exit codes on CLIs |
| `ui-craft-anti-slop` | `web`, `mobile-native`, `desktop` | Editorial visual hierarchy, cohesive design tokens, and zero template clichés |
| `motion-interaction-design` | `web`, `mobile-native`, `desktop` | GPU-only (`transform`, `opacity`) motion and `prefers-reduced-motion` fidelity |
| `brand-identity` | `web`, `mobile-native`, `desktop` (opt-in) | Naming, voice, palette, typography, logo, mascots, icons, and brand token export |

## 3. Level 2 — Curated Stack & Readability Guides (`skill-architect`)

Level 2 grounds your AI in the exact stable versions of your repository's technologies, committed under `<repo>/.amora/skills/level-2/<skill-name>/`.

### The 4-Criterion Authority Policy (Skills First · Zero Leaderboards)

Popularity leaderboards and unvetted skill marketplaces are strictly banned. Every source must satisfy one of four verifiable criteria:

1. **C1 · Official Maintainer**: Published directly by the official maintainer organization of the technology.
2. **C2 · Verified Reference Company**: Published by a recognized reference engineering company with verifiable evidence.
3. **C3 · Distinguished Expert with Proof**: Authored by a verifiable domain authority with affiliation and distinction proof.
4. **C4 · Canonical Official Documentation**: Official vendor documentation synthesized only for gaps not covered by C1–C3 skills.

### Approval Gate, Static Security & 30-Day Mirror Catalog

- **3 Authorized Approval Points**: `/amora-project`, `/amora-work` / `/amora-backlog` `Execute` when introducing a new technology, and `/amora-update` only if coverage drops. Obsolete stack guides are removed silently when a dependency is completely eliminated.
- **Zero-Execution Static Security**: Every staged source passes local policy gates plus pinned **NVIDIA SkillSpector `v2.14.0` (`--no-llm`)** before a single byte is persisted.
- **30-Day Full-Mirror Catalog**: Validated guides are mirrored completely (`SKILL.md`, `manifest.json`, `references/`, `upstream/`, `tests/`) under `~/.amora/catalog/level-2/` with a fixed 30-day TTL and SHA-256 verification.

## 4. Level 3 — Living Business Domain & Zero-LLM SQLite3 FTS5 Index

- **Committed Source of Truth (`en-US` Markdown)**: `<repo>/.amora/skills/level-3/business-domain/SKILL.md` plus modular `references/features/<id>-<slug>.md` and `references/decisions/<id>-<slug>.md`.
- **Disposable Local Search (`l3_index.py`)**: Builds a zero-LLM SQLite3 FTS5 (`porter unicode61`, BM25) index outside the repository at `~/.amora/cache/<project-id>/l3-index-<hash>.sqlite`, keyed per worktree hash and rebuilt atomically only when the Markdown SHA-256 fingerprint changes.
