---
name: astro
description: >-
  Build static websites and multilingual documentation with Astro 7, Content Collections, i18n routing, and GitHub Pages deployment.
---

# Astro

Use Astro 7 static generation (`output: 'static'`) with TypeScript strict checking (`astro check`) and zero build or type warnings.

## Selective Module Loading

Read **only** the reference module(s) relevant to the current task:

| Task / Intent | Module |
| :--- | :--- |
| Defining Content Collections, loaders, Zod schemas, or querying docs | [references/content-collections.md](references/content-collections.md) |
| Configuring multilingual routes (`pt-br`, `en-us`, `es`) and `astro:i18n` helpers | [references/internationalization.md](references/internationalization.md) |
| Configuring `site`, `base`, or GitHub Actions deployment for GitHub Pages | [references/github-pages-deploy.md](references/github-pages-deploy.md) |

## Execution Boundary

- **Never read or load files under `upstream/` during normal skill execution.**
  The `upstream/` directory stores verbatim offline snapshots solely for `skill-architect` update diffs.
