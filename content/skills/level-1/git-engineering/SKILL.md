---
name: git-engineering
description: >-
  Forge-agnostic pure Git engineering covering worktree isolation, atomic
  commits, Conventional Commits 1.0.0, and cross-platform line-ending hygiene
  via .gitattributes.
---

# Git Engineering

100% pure, forge-agnostic Git engineering skill (zero coupling to external hosting providers or forges). Amora's core engine manages worktree directories and session lifecycle.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: `git`
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current Git task.

| Task Intent | Load Module |
| :--- | :--- |
| Isolating parallel work safely with `git worktree` and pruning stale trees | [worktree-isolation](references/worktree-isolation.md) |
| Crafting clean, atomic commits and maintaining linear history hygiene | [atomic-history-hygiene](references/atomic-history-hygiene.md) |
| Normalizing cross-platform line endings (`LF`/`CRLF`) and binaries via `.gitattributes` | [line-endings-and-gitattributes](references/line-endings-and-gitattributes.md) |
| Formatting semantic commit messages per Conventional Commits 1.0.0 | [conventional-commits](references/conventional-commits.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
