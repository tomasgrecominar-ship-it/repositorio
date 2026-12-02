// Lógica compartida por los scripts de capturas: abre la URL de un trabajo y, si el trabajo
// tiene "captura" en portfolio.json, reemplaza textos/logos y oculta elementos (solo en la captura).
const fs = require('node:fs');

const BASE = process.env.BASE_URL || 'http://localhost:4321';

function urlDe(t) {
  const target = t.captura?.url || t.url;
  if (!target || target === 'TODO') return null;
  return target.startsWith('http') ? target : BASE + target;
}

async function preparar(page, t) {
  const cfg = t.captura;
  const ocultar = ['[data-demo-bar]', ...(cfg?.ocultar ?? [])].join(',');
  await page.addStyleTag({ content: `${ocultar}{display:none!important}` });
  if (!cfg) return;
  const logos = (cfg.logos ?? []).map(l => ({
    selector: l.selector,
    src: 'data:image/svg+xml;base64,' + fs.readFileSync(l.src).toString('base64'),
  }));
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

module.exports = { urlDe, preparar };
