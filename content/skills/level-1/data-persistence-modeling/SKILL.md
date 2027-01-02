---
name: data-persistence-modeling
description: >-
  Engine-agnostic guidance for domain data modeling, safe evolutionary schema
  migrations, POSIX atomic file persistence, and privacy-by-design data
  retention.
---

# Data Persistence & Modeling

Strictly database- and engine-agnostic persistence skill covering schema modeling, safe migrations, atomic file writes, and data privacy.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current persistence task.

| Task Intent | Load Module |
| :--- | :--- |
| Designing backward-compatible, reversible schema migrations | [safe-schema-migrations](references/safe-schema-migrations.md) |
| Modeling domain entities, invariants, and repository boundaries | [data-modeling-and-repositories](references/data-modeling-and-repositories.md) |
| Writing crash-safe local state, configs, and files atomically (POSIX `rename`/`fsync`) | [atomic-file-persistence](references/atomic-file-persistence.md) |
| Applying data minimization, retention, deletion, and privacy controls (NIST) | [data-privacy-and-retention](references/data-privacy-and-retention.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
