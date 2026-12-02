// Exporta cada SVG a PNG (1024 px y 512 px de ancho) con fondo transparente.
// Uso: node exportar_png.js   (requiere Playwright + Chromium)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '..');
const SVGS = ['frio-next-logo', 'frio-next-horizontal', 'frio-next-isotipo', 'frio-next-blanco', 'frio-next-favicon', 'frio-next-app-icon'];
const ANCHOS = [1024, 512];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  fs.mkdirSync(path.join(DIR, 'png'), { recursive: true });
  for (const nombre of SVGS) {
    const svg = fs.readFileSync(path.join(DIR, nombre + '.svg'), 'utf8');
    const vb = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
    for (const w of ANCHOS) {
      const h = Math.round(w * vb[3] / vb[2]);
      await page.setViewportSize({ width: w, height: h });
      const sized = svg.replace(/width="[^"]+" height="[^"]+"/, `width="${w}" height="${h}"`);
      await page.setContent(
        `<html><body style="margin:0;background:transparent">${sized}</body></html>`);
      const out = path.join(DIR, 'png', `${nombre}-${w}.png`);
      await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
      console.log('PNG', path.relative(DIR, out), `${w}x${h}`);
    }
  }
  await browser.close();
})();
