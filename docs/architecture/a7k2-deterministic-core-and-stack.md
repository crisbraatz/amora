# ADR a7k2: Deterministic Core in TypeScript (Node LTS) + Embedded Python 3 Tooling

- **Status**: Accepted
- **Date**: 2027-01-02

## Context

Amora orchestrates software engineering workflows across arbitrary AI coding assistants. Relying solely on LLM instructions for state management, worktree isolation, concurrency locks, daily update checks, adapter synchronization, and security scanning leads to drift, non-deterministic failures, and broken cross-AI handoffs.

## Decision

- Implement Amora's public CLI (`amora`) and internal deterministic runtime (`amora-core`) in **strict TypeScript targeting Node.js Active LTS (native ESM, zero runtime npm dependencies)**.
- Embed the stateless **`skill-architect`** curation engine (Python 3 stdlib + pinned NVIDIA SkillSpector `v2.14.0`) and the zero-LLM **Level 3 SQLite3 FTS5 indexer** (`python3` stdlib `sqlite3`) under `content/engine/`.
- Invoke all external executables (`git`, `python`, `uv`) via `execFile` with `shell: false` and explicit argument arrays.

## Consequences

- Deterministic JSON contracts power every `/amora*` command with minimal token overhead.
- Zero third-party runtime npm supply-chain surface.
- Cross-platform stability across macOS, Linux, and Windows (avoiding Node experimental SQLite warnings by delegating FTS5 to stable Python 3 `sqlite3`).
