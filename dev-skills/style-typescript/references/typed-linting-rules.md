# Typed Linting with `typescript-eslint`

Actionable guidance synthesized from the official `typescript-eslint` Typed Linting guide.

## Core Rules

1. **Use `strictTypeChecked` and `stylisticTypeChecked`**: Extend both `tseslint.configs.strictTypeChecked` and `tseslint.configs.stylisticTypeChecked` in `eslint.config.mjs` so type-aware bugs (unhandled promises, unsafe `any` propagation, invalid template expressions, redundant conditions) fail lint immediately.
2. **Configure `parserOptions.projectService: true`**: Prefer `projectService: true` with `tsconfigRootDir: import.meta.dirname` over manual `project` globs for faster, accurate TypeScript language-service resolution across source and test files.
3. **Ban Unsound Escape Hatches**: Keep `@typescript-eslint/no-explicit-any`, `@typescript-eslint/no-unsafe-*`, `@typescript-eslint/no-non-null-assertion`, and `@typescript-eslint/no-floating-promises` set to `"error"`.
4. **Prefer Explicit Return Types on Module Boundaries**: Enforce `@typescript-eslint/explicit-function-return-type` (or `@typescript-eslint/explicit-module-boundary-types`) on exported functions so public contracts stay readable and self-documenting.
5. **Enforce Consistent Type Imports**: Enable `@typescript-eslint/consistent-type-imports` (`prefer: "type-imports"`) aligned with `verbatimModuleSyntax: true`.
6. **Avoid Disabling Type-Checked Rules Globally**: If a specific plain JS build script (e.g., `scripts/*.mjs`) does not require TS type information, apply `tseslint.configs.disableTypeChecked` strictly scoped to `files: ["**/*.mjs"]`.
