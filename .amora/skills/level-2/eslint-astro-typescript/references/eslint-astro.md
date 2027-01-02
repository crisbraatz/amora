# ESLint Plugin Astro

Lint `.astro` components and pages using `eslint-plugin-astro` flat config presets.

## Integration

- Spread `...astro.configs.recommended` after `@eslint/js` and `typescript-eslint` recommended configs in `eslint.config.mjs`.
- Keep Astro frontmatter TypeScript strictly typed (`interface Props`, explicit prop defaults) so both `eslint-plugin-astro` and `astro check` pass with zero warnings.
- Avoid `set:html` with untrusted content and fix any accessibility or invalid-directive diagnostics instead of suppressing them.
