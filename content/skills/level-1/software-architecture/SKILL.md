---
name: software-architecture
description: >-
  Guides proportional software architecture, modularity, design patterns,
  refactoring, architectural decision records (ADRs), configuration boundaries,
  and safe deprecation/migration.
---

# Software Architecture

Technology-agnostic architectural design, refactoring, ADR, and migration skill. Right-size structure to the actual problem complexity — never over-engineer simple tools and never under-structure growing domains.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current architectural decision.

| Task Intent | Load Module |
| :--- | :--- |
| Choosing architecture style, module boundaries, and avoiding over-engineering | [proportional-architecture-and-boundaries](references/proportional-architecture-and-boundaries.md) |
| Applying design patterns, diagnosing code smells, and safe refactoring | [design-patterns-and-refactoring](references/design-patterns-and-refactoring.md) |
| Recording final accepted architectural decisions (ADRs) | [architecture-decision-records](references/architecture-decision-records.md) |
| Separating code, config, state, and runtime boundaries (Twelve-Factor) | [config-and-runtime-boundaries](references/config-and-runtime-boundaries.md) |
| Planning backward-compatible deprecations and incremental migrations | [addy-deprecation-migration](references/bundled/addy-deprecation-migration/GUIDE.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
