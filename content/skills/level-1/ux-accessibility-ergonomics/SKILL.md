---
name: ux-accessibility-ergonomics
description: >-
  Enforces WCAG 2.2 accessibility across Web, Mobile, and Desktop interfaces
  alongside POSIX/CLI developer ergonomics and script UX.
---

# UX, Accessibility & CLI Ergonomics

Accessibility and ergonomics skill covering both graphical interfaces (Web, Mobile, Desktop) and terminal interfaces (CLIs and scripts). Amora's engine handles orchestration.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Load **only** the modules matching the target project's surface.

| Surface / Task Intent | Load Module |
| :--- | :--- |
| Web / UI — Accessibility patterns, ARIA hygiene, and audit checks | [A11Y-PATTERNS](references/bundled/addy-web-a11y/references/A11Y-PATTERNS.md), [WCAG](references/bundled/addy-web-a11y/references/WCAG.md) |
| Web — Native browser accessibility guides (error announcements, OS text scale) | [chrome-a11y](references/bundled/chrome-modern-web-a11y/guides/accessibility/accessibility.md) |
| Web / Mobile / Desktop — W3C WCAG 2.2 AA normative criteria | [wcag-normative-standard](references/wcag-normative-standard.md) |
| CLI / Scripts — Human-first and machine-composable CLI ergonomics | [cli-ergonomics-and-dx](references/cli-ergonomics-and-dx.md), [agent-cli-patterns](references/bundled/openai-agent-cli-patterns/references/agent-cli-patterns.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
