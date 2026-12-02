// @ts-check
import { defineConfig, envField } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';

export default defineConfig({
  // Cambiar al dominio propio cuando esté activo (también en src/data/site.json y security.txt).
  site: 'https://kila-estudio.vercel.app',
  trailingSlash: 'never',
  // Sitio estático; solo /api/* corre como función serverless en Vercel.
  output: 'static',
  adapter: vercel(),
  build: { format: 'directory' },
  // Variables de entorno (se cargan en Vercel → Settings → Environment Variables).
  // Las secretas se leen en tiempo de ejecución y nunca llegan al navegador.
  env: {
    schema: {
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      TURNSTILE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      MAIL_FROM: envField.string({ context: 'server', access: 'secret', default: 'Kila Estudio <hola@kilaestudio.com.ar>' }),
      MAIL_TO: envField.string({ context: 'server', access: 'secret', default: 'proyectos@kilaestudio.com.ar' }),
      PUBLIC_TURNSTILE_SITE_KEY: envField.string({ context: 'client', access: 'public', optional: true }),
    },
  },
  integrations: [
    sitemap({
      // Páginas internas que no deben indexarse.
      filter: page => !/\/(design-system|demos|404)/.test(page),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // Nunca inlinear scripts: la CSP no permite 'unsafe-inline' en scripts.
    build: { assetsInlineLimit: (file) => (file.endsWith('.css') ? undefined : false) },
  },
});
