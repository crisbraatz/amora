---
name: ui-craft-anti-slop
description: >-
  Prevents AI-slop and generic UI across Web, Native Mobile (iOS/Android), and
  Desktop surfaces with framework-agnostic craft, modern Web Baseline guidance,
  and UI stress-testing.
---

# UI Craft & Anti-AI-Slop

Framework-agnostic interface craft skill for Web, Native Mobile, and Desktop surfaces. Never assume a specific CSS or UI framework; pair this with project-specific Level 2 stack skills. Amora's engine controls all user reviews and approval gates.

## Prerequisites

- **Runtimes**: None
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Load **only** the surface module(s) matching the active project (`web`, `mobile-native`, or `desktop`).

| Surface / Task Intent | Load Module |
| :--- | :--- |
| Web — Modern CSS, layout, responsive design, and design tokens | [css](references/bundled/chrome-modern-web-guides/guides/css/css.md), [css-layout](references/bundled/chrome-modern-web-guides/guides/css/css-layout.md), [responsive-design](references/bundled/chrome-modern-web-guides/guides/css/responsive-design.md) |
| Web — Modern HTML, forms, JS platform APIs, and UX noise reduction | [html](references/bundled/chrome-modern-web-guides/guides/html/html.md), [brand-consistent-forms](references/bundled/chrome-modern-web-guides/guides/forms/brand-consistent-forms.md), [js](references/bundled/chrome-modern-web-guides/guides/js/js.md), [content-first-noise-reduction](references/bundled/chrome-modern-web-guides/guides/user-experience/content-first-noise-reduction.md) |
| Web — Intentional color, contrast, and form-factor adaptation | [color](references/bundled/chrome-modern-web-guides/guides/visual-design/color.md), [contrast-color](references/bundled/chrome-modern-web-guides/guides/visual-design/contrast-color.md), [form-factor-adaptation](references/bundled/chrome-modern-web-guides/guides/user-experience/form-factor-adaptation.md) |
| Any UI — Stress-testing layouts, overflow, empty/error states, and anti-AI-slop audit | [break-ui-catalog](references/bundled/emil-break-ui-catalog/CATALOG.md) |
| Mobile Native (iOS & Android) — Touch ergonomics, safe areas, navigation, and adaptive screens | [mobile-native-craft](references/mobile-native-craft.md) |
| Desktop (macOS & Windows) — Productive density, windowing, menus, and keyboard-first flows | [desktop-interface-craft](references/desktop-interface-craft.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
