# Chapter 4 — Three-Tier Private Skill Architecture

> **Where we are in the story**: Instead of asking users to hunt for prompt packs or gamble on unvetted marketplace skills, Amora organizes engineering knowledge into three private, selectively loaded tiers — keeping AI context lean, verifiable, and grounded in authoritative sources.

---

## 1. Zero Exposed Internal Skills

Amora **never** registers internal skills (`Level 1`, `Level 2`, `Level 3`, `brand-identity`, or `skill-architect`) as user-invokable commands or global assistant skills.

- Only the **8 canonical `/amora*` commands** appear in your AI assistant's menu.
- `amora-core context resolve` computes the exact minimal set of skill files needed for the current project's surface(s) and task intent, preventing context bloat and keeping internal engine mechanics invisible to end users.

---

## 2. Level 1 — 17 Built-In Technology-Agnostic Engineering Domains

Level 1 skills ship globally inside `~/.amora/skills/level-1/` and **never** enter your project repository. They contain zero framework, cloud vendor, container orchestrator, or Git-forge assumptions and activate selectively by project surface (`web`, `mobile-native`, `desktop`, `cli`, `script`, `api`, `library`):

### Core Engineering (12 Domains — Active on All Surfaces)

| Domain Skill | Engineering Discipline Enforced |
| :--- | :--- |
| `requirements-engineering` | Domain-agnostic discovery, scope clarity, edge-case identification, and testable `Given / When / Then` acceptance criteria |
| `software-architecture` | Proportional architecture (avoiding both spaghetti and over-engineering), clear module boundaries, dependency inversion, and ADRs |
| `security-engineering` | Threat-aware design, input validation, least privilege, secret hygiene, authentication/authorization invariants, and supply-chain safety |
| `software-testing` | Test pyramid, deterministic fixtures, selective test tiers (`fast` / `affected` / `full`), negative/edge-case coverage, and zero-flakiness discipline |
| `code-quality-and-review` | Idiomatic readability, low cyclomatic complexity, dead-code elimination, and strict zero-warning / `no_new_warnings` discipline |
| `debugging-and-recovery` | Hypothesis-driven root-cause analysis, minimal reproducers, regression tests before fixing, and safe rollback strategies |
| `observability-reliability` | Structured logging, actionable error semantics, timeouts, retries with backoff, graceful degradation, and health checks |
| `performance-efficiency` | Measurement before optimization, algorithmic complexity, I/O & memory efficiency, caching invariants, and avoiding premature complexity |
| `data-persistence-modeling` | Schema normalization/evolution, atomic writes, migrations, concurrency locks, and integrity constraints |
| `git-engineering` | Atomic commits, clean Conventional Commits (`en-US`), conflict-safe rebasing, isolated worktrees, and branch hygiene |
| `technical-documentation` | Concise, accurate, versioned technical docs, living domain references, and clear onboarding guides |
| `release-delivery-engineering` | Semantic Versioning (stable LTS/STS only), deterministic builds, checksums, changelogs, and safe promotion pipelines |

### Contracts & Ergonomics (2 Domains — Surface-Gated)

| Domain Skill | Surface Activation | Engineering Discipline Enforced |
| :--- | :--- | :--- |
| `api-interface-contracts` | `api`, `web`, `mobile-native`, `desktop`, `library`, `cli` | Stable request/response contracts, backwards compatibility, schema validation, and explicit error contracts |
| `ux-accessibility-ergonomics` | `web`, `mobile-native`, `desktop`, `cli`, `script` | WCAG 2.2 AA contrast/focus/keyboard/semantics on graphical apps; `NO_COLOR`, clean exit codes, TTY safety, and clear ergonomics on CLIs/scripts |

### Visual Craft & Brand (3 Domains — Graphical Surfaces Only)

| Domain Skill | Surface Activation | Engineering Discipline Enforced |
| :--- | :--- | :--- |
| `ui-craft-anti-slop` | `web`, `mobile-native`, `desktop` | Intentional editorial hierarchy, cohesive design tokens, high-craft layouts, and rejection of generic AI-generated template clichés |
| `motion-interaction-design` | `web`, `mobile-native`, `desktop` | GPU-only (`transform`, `opacity`) micro-interactions, crisp timing curves, and mandatory `prefers-reduced-motion` compliance |
| `brand-identity` | `web`, `mobile-native`, `desktop` (opt-in via `/amora-project`) | Authorial digital brand discovery, naming, voice, palette, typography, logos, mascots, icons, and design token exports — usable from scratch or to complement partial assets |

---

## 3. Level 2 — Curated Stack & Readability Skills (`skill-architect`)

While Level 1 covers universal engineering craft, **Level 2** grounds your AI in the exact stable versions of **your project's technologies** (`tech-*` for frameworks/runtimes/libraries and `style-*` for language idioms, linters, and zero-warning configs), committed under `<repo>/.amora/skills/level-2/<skill-name>/`.

Amora embeds its private **`skill-architect`** engine (`~/.amora/engine/skill-architect/SKILL.md`), invoked via `amora-core skill-architect` under a strict **AS IS** protocol pointer (`content/engine/protocols/l2-curation.md`).

### The 4-Criterion Authority Policy (Skills First · Zero Leaderboards)

Every external source must satisfy one of four verifiable authority criteria — **popularity leaderboards and unvetted skill marketplaces are strictly banned**:

1. **C1 · Official Maintainer**: Skill published directly by the official repository or organization maintaining the technology.
2. **C2 · Verified Reference Company**: Skill published by a recognized engineering company with verifiable production stewardship.
3. **C3 · Distinguished Expert with Proof**: Skill published by a documented, verifiable domain authority.
4. **C4 · Canonical Official Documentation**: Official vendor documentation synthesized only for gaps not already covered by vetted C1–C3 skills.

**Skills First**: Pass 1 always searches for authoritative C1 → C2 → C3 skills (bundled verbatim AS IS when approved) before Pass 2 fills remaining coverage gaps with official C4 documentation.

### Restricted Visibility & Mandatory Approval Gate

Technical references never clutter routine status commands (`/amora`, `/amora-config`, `/amora-session`, `/amora-audit`, `/amora-backlog`). Level 2 approval appears **exclusively** in three moments:
1. **`/amora-project`** (`new` or `onboard`) — curating the project's initial stack & readability guides.
2. **`/amora-work` / `/amora-backlog` `Execute`** — only when introducing a new technology not yet covered (including mid-plan or mid-execution discoveries).
3. **`/amora-update`** — after version bumps, quietly diffing upstream sources and prompting only if coverage drops and new sources require approval.

Before reusing a cached mirror or fetching any external source, Amora presents the proposal adapted to your profile (`non_developer`: plain summary; `developer`: `Category · Area · Official source · Status` table) and waits for explicit approval. Conversely, when a feature removal or refactor eliminates a technology completely from the repository, Amora removes its obsolete Level 2 guide silently via `amora-core project remove-l2`.

### Security, Validation & 30-Day Full-Mirror Catalog (Option A)

- **Zero-Execution Static Security**: Every fetched file passes local symlink/binary/URL checks plus pinned **NVIDIA SkillSpector `v2.14.0` (`--require-skillspector --no-llm`)** before a single byte is copied.
- **Mandatory Two-Stage Validation**: A Level 2 skill cannot be finalized unless **both** its Python `unittest` suite (`PYTHONDONTWRITEBYTECODE=1`) **and** `validate_skill.py` pass with 0 errors.
- **Option A Full-Mirror Reuse Cache**: Validated Level 2 skills are mirrored completely (`SKILL.md`, `manifest.json`, `references/`, `upstream/`, `tests/`) into `~/.amora/catalog/level-2/` (keyed optionally by `<skill-name>@<version-line>`) with a **fixed, non-configurable 30-day TTL** and SHA-256 tree verification so future Update Mode diffs always have complete upstream snapshots.

---

## 4. Level 3 — Living Business Domain & Zero-LLM SQLite3 FTS5 Index

Every project evolves business rules, feature contracts, and architectural decisions that generic models cannot infer from code alone.

- **Committed Source of Truth (`en-US` Markdown)**:
  - `<repo>/.amora/skills/level-3/business-domain/SKILL.md` — concise domain overview and navigation map
  - `<repo>/.amora/skills/level-3/business-domain/references/features/<id>-<slug>.md` — living feature behavior and acceptance contracts
  - `<repo>/.amora/skills/level-3/business-domain/references/decisions/<id>-<slug>.md` — Architecture Decision Records (ADRs)
- **Disposable Local SQLite3 FTS5 Search (`l3_index.py`)**:
  - Builds a zero-LLM deterministic index (`porter unicode61` tokenizer, BM25 ranking) outside the repository at `~/.amora/cache/<project-id>/l3-index-<worktree-hash>.sqlite`.
  - Keyed per worktree hash so concurrent parallel sessions never corrupt each other's search index.
  - Compares a SHA-256 corpus fingerprint of all Level 3 Markdown files against SQLite metadata and rebuilds atomically only when dirty. Deleting the SQLite cache is always 100% lossless.

---

**Previous: [← Chapter 3 — Workflow, Worktrees, Selective Test Tiers & Cross-AI Sessions](workflow-and-sessions.md) · Next: [Chapter 5 — Security & Engineering Invariants →](security-and-invariants.md)**
