# ESLint 10 Flat Configuration

Use a single ESM `eslint.config.mjs` exporting an array of flat config objects (legacy `.eslintrc*` files are unsupported in ESLint 10).

## Structure & Policies

- Place global `ignores` as its own object (`{ ignores: ['dist/**', '.astro/**', 'node_modules/**', '.amora/**', 'coverage/**'] }`) at the top of the config array.
- Always invoke ESLint with `--max-warnings 0` (`npm run lint`) to enforce strict zero warnings across all commits.
- Declare explicit file-scoped `languageOptions.globals` (for example `process: 'readonly'` in `**/*.mjs`) instead of disabling `no-undef`.
