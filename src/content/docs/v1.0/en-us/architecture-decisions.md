---
title: Architecture Decision Records (ADRs)
description: Immutable architectural decisions capturing Amora's deterministic core, private three-tier skill model, and ephemeral sessions with isolated worktrees.
version: v1.0
locale: en-us
docSlug: architecture-decisions
chapter: 8
order: 8
---

> **Where we are in the story**: These Architecture Decision Records capture the foundational trade-offs that shape Amora's runtime, skill boundaries, and session isolation.

## ADR `a7k2`: Deterministic Core in TypeScript (Node LTS) + Embedded Python 3 Tooling

- **Status**: Accepted · **Date**: 2027-01-02

### Context

Relying solely on LLM instructions for state management, worktree isolation, concurrency locks, daily update checks, adapter synchronization, and security scanning leads to drift and broken cross-AI handoffs.

### Decision

- Implement Amora's public CLI (`amora`) and deterministic runtime (`amora-core`) in **strict TypeScript targeting Node.js Active LTS (native ESM, zero runtime npm dependencies)**.
- Embed the stateless **`skill-architect`** curation engine (Python 3 stdlib + pinned NVIDIA SkillSpector `v2.14.0`) and the zero-LLM **Level 3 SQLite3 FTS5 indexer** under `content/engine/`.
- Invoke all external executables (`git`, `python`, `uv`) via `execFile` with `shell: false` and explicit argument arrays.

### Consequences

- Deterministic JSON contracts power every `/amora*` command with minimal token overhead.
- Zero third-party runtime npm supply-chain surface.
- Cross-platform stability across macOS, Linux, and Windows.

---

## ADR `c4m9`: Three-Tier Private Skill Architecture with Surface-Selective Resolution

- **Status**: Accepted · **Date**: 2027-01-02

### Context

Exposing dozens of internal engineering skills directly inside AI assistant menus pollutes autocomplete, inflates prompt context, and risks orchestration conflicts.

### Decision

- Keep **all** skills strictly private to Amora's engine: 17 global Level 1 domains (`~/.amora/skills/level-1/`), project-scoped Level 2 curated guides (`.amora/skills/level-2/` + 30-day global mirror cache), and committed Level 3 business-domain Markdown indexed locally via disposable SQLite3 FTS5.
- AI adapters register **exclusively** the 8 canonical `/amora*` command entrypoints — zero internal skills and zero auto-dispatch.
- `amora-core context resolve` selects the exact modules matching the active surface (`web`, `mobile-native`, `desktop`, `cli`, `script`, `api`, `library`) and task.

### Consequences

- Zero skill clutter or accidental activation outside Amora workflows.
- Visual craft and motion disciplines load only for graphical surfaces; CLI ergonomics load only for terminal surfaces.

---

## ADR `f8p3`: Ephemeral Global Sessions, Isolated Worktrees, and Concrete-Only Repositories

- **Status**: Accepted · **Date**: 2027-01-02

### Context

Users run concurrent deliveries across multiple AI assistants and expect clean repositories without leftover planning drafts or merge collisions.

### Decision

- Store active sessions, checkpoints, plans, and 8 KB-capped `handoff.md` exclusively under `~/.amora/sessions/<project-id>/<session-id>/` and isolate worktrees under `~/.amora/worktrees/<project-id>/<session-id>/`.
- Protect cross-AI resumption with atomic `claim-once` locks (requiring explicit `--force` confirmation on active lock conflicts).
- Delete both the session folder and Git worktree immediately upon completion or cancellation, and block Amora CLI self-updates whenever an open session exists.
- Prefix modular repository artifacts with short non-sequential 4-character IDs (`[a-z0-9]{4}`) to eliminate parallel merge conflicts.

### Consequences

- Project repositories contain only concrete, verified final outcomes.
- Parallel sessions operate safely across AI windows without branch or filename collisions.
