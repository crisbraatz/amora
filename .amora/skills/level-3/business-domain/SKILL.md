---
name: business-domain
description: >-
  Domain architecture, brand identity reuse, localization targets, and deployment boundaries for the Amora official website and documentation hosted on GitHub Pages.
---

# Amora Site Business Domain

## Product Purpose

Official static website for **Amora**, combining a product landing page and structured documentation for both **developer** and **non-developer** audiences, published on GitHub Pages from the orphan `gh-pages` branch.

## Core Domain Rules & Planned Capabilities

- **Target Locales**: `pt-br` (Brazilian Portuguese), `en-us` (US English, default fallback), and `es` (Spanish).
- **Root Entry Experience**: Root `/` serves a polished, fast locale-detection loading page containing full canonical SEO and Open Graph metadata so users can bookmark and share the root URL before automatic redirection to their locale.
- **Client Preferences (`localStorage`)**: Persist theme (`light` / `dark`), OS detection for the recommended installation command, and preferred locale across browser tabs and future visits.
- **Brand Identity Reuse**: Reuse Amora's canonical Blackberry design tokens (`src/styles/tokens.css`: `#FFF7ED` light / `#35142F` dark / `#AD1757` light accent / `#FF89AF` dark accent), local fonts (`Newsreader`, `Manrope`, `JetBrains Mono` in `src/assets/fonts/`), favicons, logos, wordmarks, and Open Graph artwork (`public/brand/opengraph.png`).
- **Deployment Topology**: Static Astro 7 build deployed via GitHub Actions (`withastro/action@v6` + `actions/deploy-pages@v4`) on branch `gh-pages`, defaulting to `https://crisbraatz.github.io/amora/` (`SITE_URL` / `BASE_PATH` overridable for a custom domain).
- **Quality Policy**: Strict zero warnings (`warning_policy: "strict_zero"`), TypeScript strict checks (`astro check`), ESLint flat config (`--max-warnings 0`), Vitest unit tests, and latest stable LTS/STS dependencies.

## Selective Feature & Decision Modules

| Topic | Module |
| :--- | :--- |
| *(No feature or decision modules yet — pure initial scaffold.)* | — |
