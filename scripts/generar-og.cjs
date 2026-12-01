// Genera la imagen para redes (Open Graph) y los íconos PNG a partir del logo.
// Uso: node scripts/generar-og.cjs   (requiere Playwright con Chromium)
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const brand = f => 'data:image/svg+xml;base64,' + fs.readFileSync(path.resolve('public/brand', f)).toString('base64');
const font = f => 'data:font/woff2;base64,' + fs.readFileSync(path.resolve('node_modules/@fontsource-variable', f)).toString('base64');

const og = `<html><head><style>
@font-face{font-family:Inter;src:url(${font('inter/files/inter-latin-wght-normal.woff2')}) format('woff2');font-weight:100 900}
body{margin:0;width:1200px;height:630px;background:#0A0A0A;font-family:Inter;color:#F5F5F2;display:grid;place-items:center;overflow:hidden;position:relative}
.glow{position:absolute;inset:0;background:radial-gradient(50% 60% at 50% 42%,rgba(200,169,106,.16),transparent 70%)}
.wrap{position:relative;text-align:center}
img{width:520px;display:block;margin:0 auto}
p{margin:44px 0 0;font-size:26px;letter-spacing:.02em;color:#C9C9C4}
.url{position:absolute;bottom:40px;left:0;right:0;text-align:center;font-size:18px;letter-spacing:.3em;text-transform:uppercase;color:#C8A96A}
.frame{position:absolute;inset:28px;border:1px solid #1F1F1F}
</style></head><body><div class="glow"></div><div class="frame"></div><div class="wrap"><img src="${brand('kila-logo-gold.svg')}"><p>Sitios web a medida para PyMEs y profesionales</p></div><div class="url">kilaestudio.com.ar</div></body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  fs.mkdirSync('public/og', { recursive: true });
  await p.setContent(og, { waitUntil: 'load' });
  await p.screenshot({ path: 'public/og/kila-og.png' });
  for (const [size, out] of [[180, 'public/apple-touch-icon.png'], [32, 'public/favicon-32.png']]) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<body style="margin:0;background:#0A0A0A"><img src="${brand('kila-favicon.svg')}" width="${size}" height="${size}" style="display:block"></body>`, { waitUntil: 'load' });
    await p.screenshot({ path: out });
  }
  await b.close();
  console.log('✓ public/og/kila-og.png, apple-touch-icon.png, favicon-32.png');
})();
