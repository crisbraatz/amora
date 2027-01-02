# Tailwind CSS v4 Astro & Vite Setup

Use the first-party Vite plugin `@tailwindcss/vite` with `tailwindcss` v4 inside Astro projects (do not use legacy Tailwind v3 PostCSS or `tailwind.config.js` files).

## Configuration

1. Register `tailwindcss()` inside `vite.plugins` in `astro.config.mjs`:
   ```js
   import { defineConfig } from 'astro/config';
   import tailwindcss from '@tailwindcss/vite';

   export default defineConfig({
     vite: {
       plugins: [tailwindcss()],
     },
   });
   ```
2. Import Tailwind at the top of `src/styles/global.css`:
   ```css
   @import "tailwindcss";
   ```
3. Import `src/styles/global.css` once in the base layout (`src/layouts/BaseLayout.astro`).
4. Keep local `@font-face` files under `src/assets/fonts/` with relative `url(...)` paths so Vite resolves and bundles them cleanly under any `base` path with zero warnings.
