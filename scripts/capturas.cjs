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

const BASE = process.env.BASE_URL || 'http://localhost:4321';
const OUT = path.resolve('src/assets/trabajos');
const { trabajos } = JSON.parse(fs.readFileSync('src/data/portfolio.json', 'utf8'));
const solo = process.argv.slice(2);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const t of trabajos) {
    if (solo.length && !solo.includes(t.slug)) continue;
    const cfg = t.captura;
    const target = cfg?.url || t.url;
    if (!target || target === 'TODO') {
      console.log(`– ${t.slug}: sin URL, se omite`);
      continue;
    }
    const url = target.startsWith('http') ? target : BASE + target;
    const logos = (cfg?.logos ?? []).map(l => ({
      selector: l.selector,
      src: 'data:image/svg+xml;base64,' + fs.readFileSync(l.src).toString('base64'),
    }));
    for (const [tipo, opts] of [
      ['desktop', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 }],
      ['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
    ]) {
      const page = await browser.newPage({ ...opts, reducedMotion: 'reduce' });
      await page.goto(url, { waitUntil: 'networkidle' });
      // Oculta la franja "Proyecto conceptual" de las demos para que la captura muestre solo el sitio.
      const ocultar = ['[data-demo-bar]', ...(cfg?.ocultar ?? [])].join(',');
      await page.addStyleTag({ content: `${ocultar}{display:none!important}` });
      if (cfg) {
        await page.evaluate(
          ({ textos, logos }) => {
            const swap = v => textos.reduce((acc, [de, a]) => acc.split(de).join(a), v);
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            let n;
            while ((n = walker.nextNode())) n.nodeValue = swap(n.nodeValue);
            document.body.querySelectorAll('a[href],[alt],[aria-label],[title]').forEach(el => {
              for (const at of ['href', 'alt', 'aria-label', 'title'])
                if (el.hasAttribute(at)) el.setAttribute(at, swap(el.getAttribute(at)));
            });
            document.title = swap(document.title);
            for (const { selector, src } of logos)
              document.querySelectorAll(selector).forEach(img => {
                const h = img.getBoundingClientRect().height || 40;
                img.removeAttribute('srcset');
                img.src = src;
                img.style.height = `${h}px`;
                img.style.width = 'auto';
              });
            document.documentElement.classList.remove('is-loading');
          },
          { textos: cfg.textos, logos },
        );
      }
      await page.waitForTimeout(600);
      const file = path.join(OUT, `${t.slug}-${tipo}.png`);
      await page.screenshot({ path: file });
      console.log(`✓ ${path.relative(process.cwd(), file)}`);
      await page.close();
    }
  }
  await browser.close();
})();
