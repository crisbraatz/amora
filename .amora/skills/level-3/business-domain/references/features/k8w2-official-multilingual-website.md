# Official Multilingual Amora Website (Landing Page + Docs)

## Overview

Delivered the full static Amora website and 8-chapter documentation for GitHub Pages (`gh-pages`) across **English (`en-us`)**, **Brazilian Portuguese (`pt-br`)**, and **Spanish (`es`)**, reusing Amora's official **Blackberry** visual identity (`#FFF7ED` / `#35142F` / `#AD1757` / `#FF89AF`, `Newsreader`, `Manrope`, `JetBrains Mono`, logos, wordmarks, favicons, Open Graph banner, and WebP-optimized dachshund mascots).

## Key Capabilities & Contracts

- **Root Locale-Detection Loading Screen (`/`)**:
  - Serves complete static `en-US` SEO, canonical URL, `hreflang` alternates (`pt-BR`, `en-US`, `es`, `x-default`), Open Graph (`1200x630`), and Twitter Card metadata so visitors can bookmark and share the root URL cleanly.
  - Displays a polished Blackberry loading screen with Amora's curious mascot and animated progress bar for a brief ~450ms transition (`0ms` under `prefers-reduced-motion: reduce`), resolving `localStorage` (`amora:locale`) -> browser `navigator.languages` -> `en-us` fallback, plus `<noscript>` and clickable direct locale buttons.
- **Multilingual Landing Page (`/[locale]/`)**:
  - Features Hero with mascot & official localized tagline, OS-aware one-command installer (`install.sh` for macOS/Linux, `install.ps1` for Windows PowerShell) with one-click copy, interactive **Non-developer / Developer** audience switcher, 4 engineering pillars, 5-stage workflow timeline, 8 canonical `/amora*` commands grid, and all **9 connected AI assistants** rendered with their latest vector logos.
- **Complete 8-Chapter + Overview Documentation (`/[locale]/docs/`)**:
  - 27 static localized pages (`9` per locale) sharing identical `docSlug` routes across `en-us`, `pt-br`, and `es` so language switching preserves the current chapter.
  - 3-column editorial layout with sticky sidebar navigation, `72ch` prose typography, heading Table of Contents, prev/next chapter pagination, and accessible client-side search (`⌘K` / `Ctrl+K` / `/`) powered by static per-locale `/[locale]/search.json` indexes with diacritic-insensitive matching.
- **Cross-Tab `localStorage` Persistence**:
  - Persists and synchronizes `amora:locale`, `amora:theme` (with synchronous no-FOUC initialization in `<head>`), and `amora:os` across tabs via the browser `storage` event.

## Verification Evidence

- Unit tests (`tests/unit/`): `18/18` passing covering `preferences`, `i18n`, `os-install`, `seo`, `docs-search`, and `site-config`.
- Build smoke tests (`tests/smoke/build-output.test.ts`): `3/3` passing verifying `dist/index.html`, all 3 localized landing pages, all 27 docs pages, and all 3 `search.json` indexes.
- Quality & security: `astro check` (`0` errors, `0` warnings), `eslint . --max-warnings 0`, `validate-purity` (`0` violations), and diff security scan (`0` findings).
