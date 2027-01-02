# TypeScript ESLint Strict Linting

Pair `typescript-eslint` flat configs with TypeScript strict compiler options for comprehensive type and lint safety.

## Integration & Rules

- Spread `...tseslint.configs.recommended` in `eslint.config.mjs`.
- Avoid `any`, unused variables, and unchecked casts; prefer narrow union types and `unknown` with explicit type guards.
- Align the installed TypeScript version with `typescript-eslint` and `@astrojs/check` peer dependency ranges (`typescript` 6.0.x with `typescript-eslint` 8.x and `@astrojs/check` 0.9.x) so `npm ci` installs cleanly with zero peer conflicts.
