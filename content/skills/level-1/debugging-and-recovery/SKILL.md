---
name: debugging-and-recovery
description: >-
  Guides systematic root-cause debugging, deterministic bug reproduction,
  surgical patch validation, and error recovery across all software types.
---

# Debugging & Recovery

Systematic defect investigation, deterministic reproduction, and surgical patch verification skill powering bug fixes in `/amora-work` and incident recovery.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current defect investigation.

| Task Intent | Load Module |
| :--- | :--- |
| Isolating root cause systematically and designing resilient error recovery | [addy-debugging-recovery](references/bundled/addy-debugging-recovery/GUIDE.md) |
| Reproducing bugs deterministically, applying minimal patches, and proving the fix | [tob-patching-bugs](references/bundled/tob-patching-bugs/GUIDE.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
