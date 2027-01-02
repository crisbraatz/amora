# Vitest Getting Started & Writing Tests

Use Vitest 5 with TypeScript ESM modules for fast, zero-boilerplate unit testing.

## Authoring Standards

- Import `describe`, `it`, `expect`, and `vi` explicitly from `'vitest'` so TypeScript strict mode works without polluting global types.
- Place unit tests under `tests/unit/*.test.ts` testing pure domain logic (locale resolution, theme state helpers, OS install command detection, base-path normalization).
- Keep every unit test deterministic and independent; avoid shared mutable state and restore mocks in `afterEach` (`vi.restoreAllMocks()`).

## Running Tests

- Run single-pass verification with `npm run test` (`vitest run`) so verification always exits cleanly with a status code.
- Use `npm run test:unit` for the fast feedback tier (`vitest run tests/unit`).
- Never skip failing tests (`it.skip`) or leave empty placeholder assertions.
