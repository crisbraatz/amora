# Tailwind CSS v4 Theme Variables

Define design tokens directly in CSS using `@theme` so Tailwind generates corresponding utility classes automatically.

## Token Namespaces

- `--color-*` generates `bg-*`, `text-*`, `border-*`, and `ring-*` utilities.
- `--font-*` generates `font-*` family utilities (`--font-display`, `--font-sans`, `--font-mono`).
- `--spacing-*`, `--radius-*`, and `--shadow-*` extend spacing, border radius, and elevation scales.

## Integrating Brand Tokens

- Import canonical brand tokens (such as `src/styles/tokens.css`) before `@theme`.
- Reference semantic CSS variables (`--surface-bg`, `--surface-fg`, `--surface-accent`) so light and dark themes switch cleanly without duplicating utility definitions.
- Prefer semantic token utilities over hard-coded hex values in components and pages.
