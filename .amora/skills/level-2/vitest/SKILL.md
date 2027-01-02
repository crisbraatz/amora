---
name: vitest
description: >-
  Configure and write fast unit tests with Vitest 5 in Vite and Astro TypeScript repositories.
---

# Vitest

Write fast, isolated TypeScript unit tests with Vitest 5 using `vitest run` for deterministic non-watch execution in CI and local verification.

## Selective Module Loading

Read **only** the reference module(s) relevant to the current task:

| Task / Intent | Module |
| :--- | :--- |
| Writing Vitest unit tests, assertions, mocks, and CLI invocations | [references/vitest-guide.md](references/vitest-guide.md) |
| Configuring `vitest.config.ts` test globs, environments, and coverage | [references/vitest-config.md](references/vitest-config.md) |

## Execution Boundary

- **Never read or load files under `upstream/` during normal skill execution.**
  The `upstream/` directory stores verbatim offline snapshots solely for `skill-architect` update diffs.
