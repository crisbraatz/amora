---
name: code-quality-and-review
description: >-
  Powers independent diff verification, adversarial change auditing, and
  multi-axis quality/security/performance review checklists.
---

# Code Quality & Review

Adversarial diff verification and multi-axis quality auditing skill supporting independent verification, `/amora-project-audit`, and `/amora-project-task`. Amora's engine controls all approval gates and orchestration.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current audit or verification pass.

| Task Intent | Load Module |
| :--- | :--- |
| Running adversarial differential review on a git diff before completion | [tob-differential-review](references/bundled/tob-differential-review/GUIDE.md) |
| Checking security review invariants | [security-checklist](references/bundled/addy-review-checklists/references/shared/security-checklist.md) |
| Checking performance review invariants | [performance-checklist](references/bundled/addy-review-checklists/references/shared/performance-checklist.md) |
| Auditing CLI / agent-friendly tool ergonomics | [agent-first-clis](references/bundled/addy-review-checklists/references/shared/agent-first-clis.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
