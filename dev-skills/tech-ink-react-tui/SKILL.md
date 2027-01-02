---
name: tech-ink-react-tui
description: >-
  Guides Ink 8, React 19, ink-testing-library, and esbuild ESM single-file
  bundling for building and testing full-screen Node.js/TypeScript Terminal
  User Interfaces.
---

# Ink 8, React 19 & esbuild TUI Engineering

Guides full-screen Terminal User Interface (TUI) implementation and headless verification in Node.js 26 Active LTS and TypeScript using Ink 8, React 19, `ink-testing-library`, and `esbuild`.

## Prerequisites

- **Runtimes**: Node.js 26 Active LTS (`node`), npm
- **System CLIs**: None
- **Accounts / Integrations**: None

## Selective Module Loading

Load **only** the module(s) relevant to the current TUI engineering task:

| Task Intent | Load Module |
| :--- | :--- |
| Ink 8 Flexbox layout (`Box`, `Text`), keyboard input (`useInput`), focus, and terminal sizing (`useStdout`) | [ink-layout-and-keyboard](references/ink-layout-and-keyboard.md) |
| React 19 hooks/state patterns and headless TUI testing with `ink-testing-library` | [react-19-and-testing](references/react-19-and-testing.md) |
| Single-file ESM Node.js CLI bundling with `esbuild` | [esbuild-node-bundling](references/esbuild-node-bundling.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
