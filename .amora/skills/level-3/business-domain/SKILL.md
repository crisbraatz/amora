---
name: business-domain
description: >-
  Domain architecture, brand identity reuse, localization targets, and deployment boundaries for the Amora official website and documentation hosted on GitHub Pages.
---

# Amora Site Business Domain

## Product Purpose

Official static website for **Amora**, combining a product landing page and structured 8-chapter documentation for both **developer** and **non-developer** audiences, published on GitHub Pages from the orphan `gh-pages` branch.

## Core Domain Rules

- **Target Locales**: `pt-br` (Brazilian Portuguese), `en-us` (US English, default fallback), and `es` (Spanish).
- **Root Entry Experience**: Root `/` serves a polished, fast locale-detection loading page containing full canonical `en-US` SEO and Open Graph metadata so users can bookmark and share the root URL before automatic redirection to their locale.
- **Client Preferences (`localStorage`)**: Persist and synchronize `amora:theme` (`light` / `dark`), `amora:os` (`macos` / `linux` / `windows`), and `amora:locale` (`pt-br` / `en-us` / `es`) across browser tabs and future visits.
- **Brand Identity Reuse**: Reuse Amora's canonical Blackberry design tokens (`src/styles/tokens.css`), local fonts (`Newsreader`, `Manrope`, `JetBrains Mono`), favicons, logos, wordmarks, Open Graph artwork, and WebP-optimized dachshund mascots.
- **Deployment Topology**: Static Astro 7 build deployed via GitHub Actions (`withastro/action@v6` + `actions/deploy-pages@v4`) on branch `gh-pages`, defaulting to `https://crisbraatz.github.io/amora/` (`SITE_URL` / `BASE_PATH` overridable for a custom domain).
- **Quality Policy**: Strict zero warnings (`warning_policy: "strict_zero"`), TypeScript strict checks (`astro check`), ESLint flat config (`--max-warnings 0`), Vitest unit & build smoke tests, and latest stable LTS/STS dependencies.

## Selective Feature & Decision Modules

| Topic | Module |
| :--- | :--- |
| Official multilingual Amora website (root loading page, landing page, 8-chapter docs, client search, AI logos, localStorage sync) | [references/features/k8w2-official-multilingual-website.md](references/features/k8w2-official-multilingual-website.md) |
