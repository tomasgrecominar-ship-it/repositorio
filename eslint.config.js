import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';

export default [
  { ignores: ['dist/', '.astro/', '.vercel/', 'node_modules/', 'docs/', 'scripts/*.cjs', 'neumaticos-ader/'] },
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'astro/no-set-html-directive': 'error',
    },
  },
  { files: ['scripts/**'], rules: { 'no-console': 'off' } },
  // El logo inyecta SVG propio (generado por scripts/generar-logo.mjs), nunca contenido de usuarios.
  {
    files: ['src/components/brand/Logo.astro', 'src/components/seo/JsonLd.astro'],
    rules: { 'astro/no-set-html-directive': 'off' },
  },
];
