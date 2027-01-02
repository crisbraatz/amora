# Astro Internationalization (i18n)

Configure static locale routing in `astro.config.mjs` so every supported locale has a clean, indexable URL prefix while keeping `/` available for a custom root entry page.

## Configuration

```js
export default defineConfig({
  i18n: {
    locales: ['en-us', 'pt-br', 'es'],
    defaultLocale: 'en-us',
    routing: {
      prefixDefaultLocale: true,
      redirectToDefaultLocale: false,
    },
  },
});
```

- Set `prefixDefaultLocale: true` and `redirectToDefaultLocale: false` when providing a custom root `src/pages/index.astro` (for example, a branded locale-detection splash screen with canonical SEO and Open Graph metadata).
- Organize localized routes under `src/pages/en-us/`, `src/pages/pt-br/`, and `src/pages/es/` or via `[locale]` dynamic static paths.

## Links & Helpers

- Use `getRelativeLocaleUrl(locale, path)` from `astro:i18n` to generate locale-aware links that automatically respect the configured `base` path.
- Set `<html lang="...">` to the active BCP-47 language tag (`en-US`, `pt-BR`, `es`) on every rendered page.
- Include `rel="alternate" hreflang="..."` links across localized pages and `x-default` pointing to the root URL.
