// Genera todos los archivos del logo de Kila Estudio a partir de las tipografías.
// Uso: npm run logo   →   escribe en public/brand/
// Las letras se convierten a trazos (paths), así el SVG no depende de fuentes instaladas.
import opentype from 'opentype.js';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('public/brand');
fs.mkdirSync(OUT, { recursive: true });

const font = p => opentype.parse(fs.readFileSync(path.resolve('node_modules/@fontsource', p)).buffer.slice(0));
const display = font('bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff');
const sans = font('inter/files/inter-latin-600-normal.woff');

const C = { gold: '#C8A96A', goldLight: '#EBDDB8', goldDark: '#A3854A', white: '#F5F5F2', black: '#0A0A0A', sheen: '#FFF6DF' };
const r = n => Math.round(n * 100) / 100;

/** Texto → paths por letra. tracking en em. */
function glyphs(f, str, size, tracking, x0 = 0, y0 = 0) {
  const s = size / f.unitsPerEm;
  const gs = [...str].map(ch => f.charToGlyph(ch));
  const arr = [];
  let x = x0;
  gs.forEach((g, i) => {
    const p = g.getPath(x, y0, size);
    // opentype.js a veces emite un punto de control NaN: se reemplaza la curva por una recta.
    const d = p.toPathData(2).replace(/QNaN -?[\d.]+ (-?[\d.]+) (-?[\d.]+)/g, 'L$1 $2');
    arr.push({ d, bb: p.getBoundingBox() });
    x += g.advanceWidth * s;
    if (i < gs.length - 1) x += f.getKerningValue(g, gs[i + 1]) * s + tracking * size;
  });
  const bb = {
    x1: Math.min(...arr.map(a => a.bb.x1)), x2: Math.max(...arr.map(a => a.bb.x2)),
    y1: Math.min(...arr.map(a => a.bb.y1)), y2: Math.max(...arr.map(a => a.bb.y2)),
  };
  return { arr, bb, w: bb.x2 - bb.x1, h: bb.y2 - bb.y1, d: arr.map(a => a.d).join('') };
}
/** Ubica el texto para que su caja de tinta empiece en (x, top). */
const place = (f, str, size, tr, x, top) => {
  const m = glyphs(f, str, size, tr);
  return glyphs(f, str, size, tr, x - m.bb.x1, top - m.bb.y1);
};
/** Tracking necesario para que el texto mida exactamente W. */
const fitTracking = (f, str, size, W) => {
  const a = glyphs(f, str, size, 0).w, b = glyphs(f, str, size, 1).w;
  return (W - a) / (b - a);
};
const svg = (w, h, body, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(w)} ${r(h)}" role="img" aria-label="Kila Estudio"${extra}><title>Kila Estudio</title>${body}</svg>\n`;
const goldGrad = id =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.goldLight}"/><stop offset=".55" stop-color="${C.gold}"/><stop offset="1" stop-color="${C.goldDark}"/></linearGradient>`;
const write = (name, content) => fs.writeFileSync(path.join(OUT, name), content);

// ─── Logo apilado: KILA / —— ESTUDIO —— ───────────────────────────────
const S = (() => {
  const kila = place(display, 'KILA', 130, 0, 0, 0);
  const etr = fitTracking(sans, 'ESTUDIO', 17, kila.w * 0.58);
  const e0 = glyphs(sans, 'ESTUDIO', 17, etr);
  const top = kila.bb.y2 + 30, ex = (kila.w - e0.w) / 2;
  const est = place(sans, 'ESTUDIO', 17, etr, ex, top);
  const mid = r(top + est.h / 2);
  const lines = [`M0 ${mid}H${r(ex - 18)}`, `M${r(ex + e0.w + 18)} ${mid}H${r(kila.w)}`];
  return { kila, est, lines, W: kila.w, H: est.bb.y2 };
})();

for (const [name, fill, stroke, defs] of [
  ['gold', 'url(#g)', C.gold, goldGrad('g')],
  ['white', C.white, C.white, ''],
  ['black', C.black, C.black, ''],
]) {
  write(`kila-logo-${name}.svg`, svg(S.W, S.H,
    `${defs ? `<defs>${defs}</defs>` : ''}<path fill="${fill}" d="${S.kila.d}"/><path fill="${stroke}" d="${S.est.d}"/>` +
    `<path stroke="${stroke}" stroke-width="1.5" d="${S.lines.join('')}"/>`));
}

// ─── Logo apilado animado (corre una vez; respeta prefers-reduced-motion) ─
{
  const pad = 4, W = S.W + pad * 2, H = S.H + pad * 2;
  const t = `translate(${pad} ${pad})`;
  const css = `
.kl-l{fill:url(#kl-g);fill-opacity:0;stroke:${C.gold};stroke-width:1.5;stroke-dasharray:1;stroke-dashoffset:1;
 animation:kl-draw 1.5s cubic-bezier(.65,0,.35,1) calc(var(--i)*.14s) forwards,kl-fill .7s ease calc(1.05s + var(--i)*.14s) forwards}
.kl-sh{transform:translateX(0) skewX(-18deg);animation:kl-sh 1.4s cubic-bezier(.4,0,.2,1) 2.2s both}
.kl-ln{stroke:${C.gold};stroke-width:1.5;transform-box:fill-box;transform:scaleX(0);animation:kl-grow .9s cubic-bezier(.2,.7,.2,1) 1.7s forwards}
.kl-ln-l{transform-origin:right}.kl-ln-r{transform-origin:left}
.kl-e{fill:${C.gold};opacity:0;animation:kl-rise .8s ease 1.85s forwards}
@keyframes kl-draw{to{stroke-dashoffset:0}}@keyframes kl-fill{to{fill-opacity:1;stroke-opacity:0}}
@keyframes kl-sh{to{transform:translateX(${r(W + 440)}px) skewX(-18deg)}}@keyframes kl-grow{to{transform:scaleX(1)}}
@keyframes kl-rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.kl-l,.kl-ln,.kl-e{animation-duration:1ms!important;animation-delay:0s!important}.kl-sh{display:none}}`;
  const body =
    `<defs>${goldGrad('kl-g')}<linearGradient id="kl-s" x1="0" x2="1"><stop offset="0" stop-color="${C.sheen}" stop-opacity="0"/><stop offset=".5" stop-color="${C.sheen}" stop-opacity=".9"/><stop offset="1" stop-color="${C.sheen}" stop-opacity="0"/></linearGradient>` +
    `<clipPath id="kl-c"><path transform="${t}" d="${S.kila.d}"/></clipPath></defs><style>${css}</style>` +
    `<g transform="${t}">${S.kila.arr.map((a, i) => `<path class="kl-l" style="--i:${i}" pathLength="1" d="${a.d}"/>`).join('')}</g>` +
    `<g clip-path="url(#kl-c)"><rect class="kl-sh" x="-220" y="0" width="200" height="${r(H)}" fill="url(#kl-s)"/></g>` +
    `<g transform="${t}"><path class="kl-ln kl-ln-l" d="${S.lines[0]}"/><path class="kl-ln kl-ln-r" d="${S.lines[1]}"/><path class="kl-e" d="${S.est.d}"/></g>`;
  write('kila-logo-animado.svg', svg(W, H, body));
}

// ─── Logo horizontal: KILA | ESTUDIO (header, firma de mail) ─────────
{
  const kila = place(display, 'KILA', 64, 0, 0, 0);
  const sepX = kila.bb.x2 + 20;
  const e0 = glyphs(sans, 'ESTUDIO', 12, 0.42);
  const est = place(sans, 'ESTUDIO', 12, 0.42, sepX + 20, kila.h / 2 - e0.h / 2);
  const W = est.bb.x2, H = kila.h;
  for (const [name, fill, stroke, defs] of [
    ['gold', 'url(#g)', C.gold, goldGrad('g')],
    ['white', C.white, C.white, ''],
    ['black', C.black, C.black, ''],
  ]) {
    write(`kila-logo-horizontal-${name}.svg`, svg(W, H,
      `${defs ? `<defs>${defs}</defs>` : ''}<path fill="${fill}" d="${kila.d}"/><path fill="${stroke}" d="${est.d}"/>` +
      `<path stroke="${stroke}" stroke-opacity=".6" stroke-width="1.25" d="M${r(sepX)} ${r(H * 0.12)}V${r(H * 0.88)}"/>`));
  }
}

// ─── Monograma K: favicon (fondo negro) y versión sola ───────────────
{
  const k0 = glyphs(display, 'K', 330, 0);
  const k = glyphs(display, 'K', 330, 0, 256 - k0.w / 2 - k0.bb.x1, 256 - k0.h / 2 - k0.bb.y1);
  write('kila-favicon.svg', svg(512, 512, `<defs>${goldGrad('g')}</defs><rect width="512" height="512" rx="110" fill="${C.black}"/><path fill="url(#g)" d="${k.d}"/>`));
  write('kila-monograma.svg', svg(512, 512, `<defs>${goldGrad('g')}</defs><path fill="url(#g)" d="${k.d}"/>`));
}

console.log('Logo generado en', OUT, '→', fs.readdirSync(OUT).join(', '));
