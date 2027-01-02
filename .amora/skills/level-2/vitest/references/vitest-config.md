# Vitest Configuration Reference

Configure Vitest explicitly in `vitest.config.ts` using `defineConfig` from `'vitest/config'`.

## Recommended Config

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
```

## Guidelines

- Default to `environment: 'node'` for pure TypeScript unit tests to maximize execution speed.
- Override environment per file (`// @vitest-environment happy-dom`) only when DOM APIs (`window`, `document`, `localStorage`) are genuinely needed.
- Keep `include` strictly scoped to `tests/**/*.test.ts` so build artifacts (`dist/`, `.astro/`) and internal directories are never scanned as test suites.
