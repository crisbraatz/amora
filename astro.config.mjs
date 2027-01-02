import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const site = process.env.SITE_URL ?? 'https://crisbraatz.github.io';
const base = process.env.BASE_PATH ?? '/amora';

export default defineConfig({
  site,
  base,
  output: 'static',
  integrations: [sitemap()],
  i18n: {
    locales: ['en-us', 'pt-br', 'es'],
    defaultLocale: 'en-us',
    routing: {
      prefixDefaultLocale: true,
      redirectToDefaultLocale: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
