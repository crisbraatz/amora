---
id: m2qw
kind: feature
title: "Official multilingual Amora website (Landing Page + Docs, locale/OS detection, and dark/light theme)"
source_command: amora-project
created_at: 2027-01-02T14:54:50.312Z
updated_at: 2027-01-02T14:54:50.312Z
---

# Official multilingual Amora website (Landing Page + Docs, locale/OS detection, and dark/light theme)

## Summary

Build the official static Amora website on GitHub Pages combining a product **Landing Page** and structured **Documentation** in **Portuguese (`pt-BR`)**, **English (`en-US`)**, and **Spanish (`es`)**, tailored for both **developer** and **non-developer** audiences while reusing Amora's official brand identity (Blackberry light/dark tokens, typography, favicons, logos, wordmarks, and Open Graph imagery).

## Scope

- **Root locale-detection loading page (`/`):**
  - Provide a fast yet visually polished branded loading screen at the root URL that resolves the visitor's preferred locale (saved `localStorage` preference first, falling back to browser/system language, defaulting to `en-US`) and redirects automatically to the matching localized route.
  - Include complete canonical SEO and Open Graph metadata on the root URL so visitors can bookmark and share the root link with rich previews.
- **Multilingual Landing Page and Documentation (`pt-BR`, `en-US`, `es`):**
  - Deliver localized landing page and documentation content designed clearly for both developer and non-developer audiences.
  - Provide a manual language switcher across localized routes.
- **Dark and light theme support:**
  - Implement Amora's official light and dark Blackberry color tokens with system preference detection (`prefers-color-scheme`), manual toggle, and flash-free (no-FOUC) initialization.
- **OS detection for recommended installation command:**
  - Automatically detect the visitor's operating system to display the recommended Amora installation command, while allowing manual OS switching.
- **Cross-tab `localStorage` persistence:**
  - Persist and synchronize all three client preferences in `localStorage` — **locale**, **theme**, and **detected/selected OS** — across tabs and future visits.
