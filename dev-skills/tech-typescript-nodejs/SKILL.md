---
name: tech-typescript-nodejs
description: >-
  Guides TypeScript and Node.js Active LTS development for Amora, covering
  project setup, native ESM modules, node:test testing, safe child_process
  execution, error handling, and modern Node.js runtime patterns.
---

# Tech TypeScript & Node.js

Core engineering skill for building Amora's deterministic CLI and core engine on Node.js Active LTS (v26+) and modern TypeScript.

## Prerequisites

- **Runtimes**: `node` (Active LTS, v26+)
- **System CLIs**: `npm`
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current engineering task. Do not load every file in `references/` at once.

| Task Intent | Load Module |
| :--- | :--- |
| Setting up or configuring a new TypeScript project | [ms-typescript-project-setup](references/bundled/ms-typescript-project-setup/GUIDE.md) |
| Node.js runtime patterns, type stripping, graceful shutdown, error handling, streams, or flaky test prevention | [mcollina-node](references/bundled/mcollina-node/GUIDE.md) |
| Native ECMAScript Modules (`type: "module"`), `node:` specifiers, `exports`, or ESM resolution | [esm-modules](references/esm-modules.md) |
| Writing deterministic unit/integration tests with `node:test` and `node:assert/strict` | [native-testing](references/native-testing.md) |
| Spawning Git, Python, or external CLIs safely with `node:child_process` (`execFile` / `spawn`) | [safe-process-execution](references/safe-process-execution.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
