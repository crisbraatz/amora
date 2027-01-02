---
name: eslint-astro-typescript
description: >-
  Configure ESLint 10 flat config with typescript-eslint and eslint-plugin-astro enforcing zero warnings.
---

# ESLint + Astro + TypeScript

Enforce strict zero-warning static analysis (`eslint . --max-warnings 0`) across `.ts`, `.mjs`, and `.astro` files using ESLint 10 flat configuration.

## Selective Module Loading

Read **only** the reference module(s) relevant to the current task:

| Task / Intent | Module |
| :--- | :--- |
| Configuring `eslint.config.mjs` flat config arrays, ignores, and globals | [references/eslint-flat-config.md](references/eslint-flat-config.md) |
| Linting `.astro` templates and frontmatter with `eslint-plugin-astro` | [references/eslint-astro.md](references/eslint-astro.md) |
| Configuring `typescript-eslint` strict rules for TypeScript modules | [references/typescript-eslint.md](references/typescript-eslint.md) |

## Execution Boundary

- **Never read or load files under `upstream/` during normal skill execution.**
  The `upstream/` directory stores verbatim offline snapshots solely for `skill-architect` update diffs.
