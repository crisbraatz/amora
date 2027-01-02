# ESLint Flat Config & Zero-Warnings Policy

Actionable guidance synthesized from the official ESLint Configuration Files documentation.

## Core Rules

1. **Use Modern Flat Config (`eslint.config.mjs`)**: Export an array of configuration objects (or `tseslint.config(...)`) from `eslint.config.mjs`. Never introduce legacy `.eslintrc.*` or `.eslintignore` files.
2. **Treat Warnings as Errors (`--max-warnings=0`)**: Always run linting as `eslint . --max-warnings=0` in `package.json` scripts and CI. Any warning fails the check with a non-zero exit code.
3. **Scope Ignores Explicitly**: Define generated output ignores (`dist/`, `coverage/`, `node_modules/`, `dev-skills/`, `content/`) in a dedicated top-level ignores object `{ ignores: [...] }` with no other keys so ESLint treats it as a global ignore.
4. **Separate Source and Test Overrides Cleanly**: Apply strict rules equally to `src/` and `tests/`. Only relax rules that genuinely conflict with test helpers (never disable promise-handling or `no-explicit-any` checks).
5. **Keep Rules Readable and Intentional**: Prefer small, clear, composable functions, explicit naming, and consistent formatting over clever one-liners. Document the reason whenever a narrow inline `eslint-disable-next-line` is unavoidable, and never use file-wide disables.
6. **Verify Clean Exit**: Every code change must pass both `tsc --noEmit` and `eslint . --max-warnings=0` cleanly before completion.
