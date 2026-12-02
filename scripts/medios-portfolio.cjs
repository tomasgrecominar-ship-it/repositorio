// Genera los medios "ricos" de cada trabajo del portfolio:
//   src/assets/trabajos/{slug}-pagina.jpg     captura de la página completa (para el caso de estudio)
//   src/assets/trabajos/{slug}-mobile-2.jpg   y -3.jpg: más pantallas de celular
//   public/video/{slug}.mp4 + {slug}.jpg      recorrido en video de ~6 s (preview al pasar el mouse)
//
// Uso (con el sitio servido para las demos locales):
//   npm run build && npm run preview          (en otra terminal)
//   node scripts/medios-portfolio.cjs [slug ...]
// Requiere Playwright con Chromium y ffmpeg con libx264.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { urlDe, preparar } = require('./lib-captura.cjs');

const ASSETS = path.resolve('src/assets/trabajos');
const VIDEO = path.resolve('public/video');
const MAX_ALTO = 5400; // tope de la captura completa (px CSS)
const { trabajos } = JSON.parse(fs.readFileSync('src/data/portfolio.json', 'utf8'));
const solo = process.argv.slice(2);

async function abrir(page, url, t) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
  await preparar(page, t);
  await page.waitForTimeout(1200);
}

// Recorre la página para que se disparen las animaciones de entrada y las imágenes diferidas.
async function precargar(page) {
  await page.evaluate(async () => {
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y < h; y += 500) {
      window.scrollTo(0, y);
      await new Promise(r => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(800);
}

(async () => {
  fs.mkdirSync(ASSETS, { recursive: true });
  fs.mkdirSync(VIDEO, { recursive: true });
  const browser = await chromium.launch();

  for (const t of trabajos) {
    if (solo.length && !solo.includes(t.slug)) continue;
    const url = urlDe(t);
    if (!url) {
      console.log(`– ${t.slug}: sin URL, se omite`);
      continue;
    }

    // 1. Página completa (desktop)
    {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      await abrir(page, url, t);
      await precargar(page);
      const alto = Math.min(MAX_ALTO, await page.evaluate(() => document.documentElement.scrollHeight));
      await page.screenshot({ path: path.join(ASSETS, `${t.slug}-pagina.jpg`), type: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: 1440, height: alto }, fullPage: true });
      console.log(`✓ ${t.slug}-pagina.jpg (${alto}px)`);
      await page.close();
    }

    // 2. Serie mobile: pantallas a ~1/3 y ~2/3 de la página
    {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      await abrir(page, url, t);
      await precargar(page);
      const alto = await page.evaluate(() => document.documentElement.scrollHeight);
      for (const [n, frac] of [[2, 0.3], [3, 0.6]]) {
        await page.evaluate(y => window.scrollTo(0, y), Math.round(alto * frac));
        await page.waitForTimeout(900);
        await page.screenshot({ path: path.join(ASSETS, `${t.slug}-mobile-${n}.jpg`), type: 'jpeg', quality: 82 });
        console.log(`✓ ${t.slug}-mobile-${n}.jpg`);
      }
      await page.close();
    }

    // 3. Video de recorrido (sin audio), comprimido a MP4/H.264
    {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kila-video-'));
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: tmp, size: { width: 1280, height: 800 } } });
      // Sin intro de marca en el video (los sitios que la tienen usan sessionStorage).
      await ctx.addInitScript(() => {
        try {
          sessionStorage.setItem('ader-intro', '1');
        } catch {}
      });
      const page = await ctx.newPage();
      const inicio = Date.now();
      await abrir(page, url, t);
      const cargado = (Date.now() - inicio) / 1000;
      // Desplazamiento suave de 6,5 s hasta ~55 % de la página (ease-in-out)
      await page.evaluate(async () => {
        const destino = Math.min(document.documentElement.scrollHeight * 0.55, 3600);
        const dur = 6500;
        const t0 = performance.now();
        await new Promise(fin => {
          const paso = ahora => {
            const p = Math.min(1, (ahora - t0) / dur);
            const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            window.scrollTo(0, destino * e);
            p < 1 ? requestAnimationFrame(paso) : fin();
          };
          requestAnimationFrame(paso);
        });
      });
      await page.waitForTimeout(500);
      const crudo = await page.video().path();
      await ctx.close();
      const mp4 = path.join(VIDEO, `${t.slug}.mp4`);
      const inicioClip = Math.max(0, cargado + 0.2).toFixed(2);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', inicioClip, '-i', crudo, '-t', '7', '-an', '-vf', 'scale=960:600,fps=30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp4, '-frames:v', '1', '-q:v', '4', path.join(VIDEO, `${t.slug}.jpg`)]);
      fs.rmSync(tmp, { recursive: true, force: true });
      console.log(`✓ video/${t.slug}.mp4 (${Math.round(fs.statSync(mp4).size / 1024)} KB)`);
    }
  }
  await browser.close();
})();
