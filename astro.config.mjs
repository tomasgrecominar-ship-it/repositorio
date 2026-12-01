// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://kilaestudio.com.ar',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [
    sitemap({
      // Páginas internas que no deben indexarse.
      filter: page => !page.includes('/design-system'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // Nunca inlinear scripts: la CSP no permite 'unsafe-inline' en scripts.
    build: { assetsInlineLimit: 0 },
  },
});
