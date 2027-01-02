---
name: style-typescript
description: >-
  Enforces strict TypeScript typing, readability, idiomatic generics, and
  zero-warning ESLint flat configuration with typescript-eslint typed linting
  rules.
---

# Style TypeScript

Code style, readability, strict compiler configuration, and zero-warning typed linting skill for Amora's TypeScript codebase.

## Prerequisites

- **Runtimes**: `node` (Active LTS, v26+)
- **System CLIs**: `npm`
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current task. Do not load every file in `references/` at once.

| Task Intent | Load Module |
| :--- | :--- |
| Enabling strict TypeScript checks or fixing strict diagnostics without weakening types | [ms-typescript-strict](references/bundled/ms-typescript-strict/GUIDE.md) |
| Designing idiomatic generics, eliminating `any`, narrowing unions, or writing type guards | [mcollina-typescript-magician](references/bundled/mcollina-typescript-magician/GUIDE.md) |
| Configuring strict `tsconfig.json` flags (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, etc.) | [compiler-strict-options](references/compiler-strict-options.md) |
| Setting up `typescript-eslint` typed linting presets (`strictTypeChecked`, `stylisticTypeChecked`) | [typed-linting-rules](references/typed-linting-rules.md) |
| Authoring ESLint flat config (`eslint.config.mjs`) and enforcing `--max-warnings=0` | [flat-config-and-warnings-policy](references/flat-config-and-warnings-policy.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
