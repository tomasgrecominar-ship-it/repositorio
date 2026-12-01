// Exporta los PNG que usan los mails (los clientes de correo no muestran SVG).
// Uso: node scripts/exportar-png-email.cjs   (requiere Playwright con Chromium)
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const BRAND = path.resolve('public/brand');
const OUT = path.resolve('public/email');
// [svg de origen, png de salida, ancho en px (el doble del tamaño en que se muestra, para pantallas retina)]
const JOBS = [
  ['kila-logo-horizontal-gold.svg', 'kila-logo-email.png', 440],
  ['kila-favicon.svg', 'kila-monograma-email.png', 128],
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [src, dst, width] of JOBS) {
    const svg = fs.readFileSync(path.join(BRAND, src), 'utf8');
    const url = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
    await page.setContent(`<body style="margin:0;background:transparent"><img id="i" src="${url}" width="${width}" style="display:block"></body>`);
    await page.locator('#i').screenshot({ path: path.join(OUT, dst), omitBackground: true });
    console.log('✓', dst);
  }
  await browser.close();
})();
