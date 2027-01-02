---
name: tailwindcss
description: >-
  Style Astro applications using Tailwind CSS v4 Vite integration, CSS @theme design tokens, and class/attribute dark mode.
---

# Tailwind CSS v4

Use Tailwind CSS v4 CSS-first configuration via `@tailwindcss/vite` integrated with project brand CSS custom properties.

## Selective Module Loading

Read **only** the reference module(s) relevant to the current task:

| Task / Intent | Module |
| :--- | :--- |
| Integrating `@tailwindcss/vite` in Astro and global stylesheet setup | [references/astro-vite-setup.md](references/astro-vite-setup.md) |
| Mapping CSS custom properties and brand tokens with `@theme` | [references/theme-tokens.md](references/theme-tokens.md) |
| Configuring light/dark themes with `@custom-variant dark` and `data-theme` | [references/dark-mode.md](references/dark-mode.md) |

## Execution Boundary

- **Never read or load files under `upstream/` during normal skill execution.**
  The `upstream/` directory stores verbatim offline snapshots solely for `skill-architect` update diffs.
