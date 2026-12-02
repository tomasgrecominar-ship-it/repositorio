// Saca capturas desktop y mobile de cada trabajo de src/data/portfolio.json
// y las guarda en src/assets/trabajos/ (Astro las optimiza a AVIF/WebP al compilar).
//
// Uso:
//   npm run build && npx astro preview      (en otra terminal, para las demos locales)
//   node scripts/capturas.cjs [slug ...]    (sin slugs: todos los que tengan URL)
//
// Las URLs relativas (/demos/...) se toman de BASE_URL (por defecto http://localhost:4321).
//
// Si un trabajo tiene "captura" en portfolio.json, se usa esa URL y antes de capturar se
// reemplazan textos y logos (para mostrar un trabajo real con nombre ficticio) y se ocultan
// elementos. El sitio original no se modifica: los cambios son solo en la captura.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const { urlDe, preparar } = require('./lib-captura.cjs');

const OUT = path.resolve('src/assets/trabajos');
const { trabajos } = JSON.parse(fs.readFileSync('src/data/portfolio.json', 'utf8'));
const solo = process.argv.slice(2);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const t of trabajos) {
    if (solo.length && !solo.includes(t.slug)) continue;
    const url = urlDe(t);
    if (!url) {
      console.log(`– ${t.slug}: sin URL, se omite`);
      continue;
    }
    for (const [tipo, opts] of [
      ['desktop', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 }],
      ['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
    ]) {
      const page = await browser.newPage({ ...opts, reducedMotion: 'reduce' });
      await page.goto(url, { waitUntil: 'networkidle' });
      await preparar(page, t);
      await page.waitForTimeout(600);
      const file = path.join(OUT, `${t.slug}-${tipo}.png`);
      await page.screenshot({ path: file });
      console.log(`✓ ${path.relative(process.cwd(), file)}`);
      await page.close();
    }
  }
  await browser.close();
})();
