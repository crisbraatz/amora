---
name: style-tui-ux
description: >-
  Guides accessible, human-first Terminal User Interface (TUI) design covering
  keyboard navigation, alternate screen lifecycle, NO_COLOR compliance, WCAG
  contrast, and safe destructive confirmations.
---

# Accessible & Human-First TUI UX Style Guide

Guides clear, accessible, full-screen Terminal User Interface (TUI) design across macOS, Linux, and Windows terminals.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Load **only** the module(s) relevant to the current TUI UX decision:

| Design Concern | Load Module |
| :--- | :--- |
| Alternate screen buffer, resize adaptation, non-TTY fallback, and signal cleanup | [alternate-screen-and-tty](references/alternate-screen-and-tty.md) |
| Terminal contrast, dark/light legibility, non-color status badges, and `NO_COLOR` | [contrast-and-no-color](references/contrast-and-no-color.md) |
| Layout restraint, predictable keyboard shortcuts, and safe destructive confirmations | [ergonomics-and-safe-confirmations](references/ergonomics-and-safe-confirmations.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
