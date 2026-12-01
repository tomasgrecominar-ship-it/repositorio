// Genera docs/presupuesto-contrato.html y .pdf con la marca Kila, a partir de src/data/*.json.
// Uso: node scripts/generar-presupuesto.cjs   (requiere Playwright con Chromium)
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const site = JSON.parse(fs.readFileSync('src/data/site.json', 'utf8'));
const { planes, extras, pagos } = JSON.parse(fs.readFileSync('src/data/planes.json', 'utf8'));
const logo = fs.readFileSync('public/brand/kila-logo-horizontal-black.svg', 'utf8').replace('<svg ', '<svg class="logo" ');
const ars = n => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const linea = (w = '100%') => `<span class="blank" style="width:${w}"></span>`;

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Presupuesto y contrato · Kila Estudio</title>
<style>
@page{size:A4;margin:18mm 16mm 20mm}
*{box-sizing:border-box}body{margin:0;font:10.5pt/1.55 Inter,Arial,Helvetica,sans-serif;color:#1a1a18}
.logo{height:34px;width:auto}
header{display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:14px;border-bottom:2px solid #C8A96A}
header .meta{text-align:right;font-size:9pt;color:#555}
h1{font-size:21pt;margin:22px 0 4px;letter-spacing:-.01em}
h2{font-size:10pt;letter-spacing:.2em;text-transform:uppercase;color:#8a6d35;margin:22px 0 8px;padding-top:12px;border-top:1px solid #e6e1d6}
.aviso{margin:14px 0 0;padding:10px 14px;border-left:3px solid #C8A96A;background:#faf6ec;font-size:9pt;color:#4a4436}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px}
.campo{display:flex;gap:8px;align-items:flex-end;margin:4px 0}.campo b{white-space:nowrap;font-weight:600}
.blank{display:inline-block;border-bottom:1px solid #999;height:1.2em;flex:1}
table{width:100%;border-collapse:collapse;font-size:9.5pt}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e6e1d6;vertical-align:top}
th{font-size:8.5pt;letter-spacing:.08em;text-transform:uppercase;color:#666;font-weight:600}
.box{display:inline-block;width:11px;height:11px;border:1.2px solid #555;margin-right:6px;vertical-align:-1px}
ul{margin:6px 0;padding-left:18px}li{margin:2px 0}
.planes{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;font-size:8.8pt}
.plan{border:1px solid #e0d9c8;padding:10px}.plan h3{margin:0;font-size:10.5pt}.plan .p{font-weight:700;color:#8a6d35;margin:2px 0 6px}
.firmas{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:46px}.firmas div{border-top:1px solid #333;padding-top:6px;font-size:9pt}
footer{margin-top:26px;font-size:8pt;color:#777;border-top:1px solid #e6e1d6;padding-top:8px}
.salto{break-before:page}
</style></head><body>
<header>${logo}<div class="meta">Presupuesto N.º ${linea('70px')}<br>Fecha: ${linea('90px')}<br>Válido por 15 días</div></header>
<h1>Presupuesto y contrato de servicios web</h1>
<p class="aviso"><b>Plantilla orientativa.</b> Revisala con un abogado antes de usarla y adaptala a cada proyecto.</p>

<h2>1. Las partes</h2>
<div class="grid">
<div><b>Prestador</b><br>${esc(site.titular)}, con nombre comercial ${esc(site.nombre)}<br>${esc(site.ciudad)}, ${esc(site.pais)} · ${esc(site.email.proyectos)}</div>
<div><b>Cliente</b>
<div class="campo"><b>Nombre / razón social:</b>${linea()}</div>
<div class="campo"><b>DNI / CUIT:</b>${linea()}</div>
<div class="campo"><b>Email:</b>${linea()}</div>
<div class="campo"><b>Teléfono:</b>${linea()}</div></div>
</div>

<h2>2. Servicio contratado</h2>
<p>${planes.map(p => `<span class="box"></span>Plan ${esc(p.nombre)} — ${p.desde ? 'desde ' : ''}${ars(p.precio)}`).join('&nbsp;&nbsp;&nbsp; ')}</p>
<div class="campo"><b>Alcance / páginas y funciones:</b>${linea()}</div>
<div class="campo">${linea()}</div>
<div class="campo"><b>Extras:</b>${linea()}</div>
<table><thead><tr><th>Concepto</th><th style="width:28%">Importe (ARS)</th></tr></thead><tbody>
<tr><td>Plan elegido</td><td></td></tr><tr><td>Extras</td><td></td></tr><tr><td><b>Total</b> (precio final)</td><td></td></tr></tbody></table>

<h2>3. Pagos y plazos</h2>
<ul>${pagos.map(p => `<li>${esc(p)}.</li>`).join('')}</ul>
<p>Plazo de entrega: ${linea('120px')} días hábiles, contados desde la recepción del anticipo, el brief y los contenidos. Las demoras en el envío de contenidos o respuestas extienden el plazo por igual tiempo. Rondas de cambios incluidas: ${linea('40px')}.</p>

<h2>4. Propiedad y entregables</h2>
<ul><li>El dominio se registra a nombre del cliente y el contenido es de su propiedad.</li>
<li>El código, el diseño final y todos los accesos se entregan con el pago final.</li>
<li>Hosting y SSL incluidos durante el primer año. Condiciones posteriores: ${linea('200px')}.</li>
<li>El prestador puede mostrar el trabajo en su portfolio, salvo oposición escrita del cliente.</li></ul>

<h2>5. Otras condiciones</h2>
<ul><li>Mantenimiento mensual opcional: ${planes.map(p => `${esc(p.nombre)} ${ars(p.mantenimiento)}/mes`).join(' · ')}.</li>
<li>Derecho de arrepentimiento: 10 días corridos desde la contratación a distancia (Ley 24.240, art. 34).</li>
<li>Rigen los <b>Términos y condiciones</b> publicados en ${esc(site.url.replace('https://', ''))}/legales/terminos.</li>
<li>Jurisdicción: tribunales ordinarios de la Ciudad Autónoma de Buenos Aires, sin perjuicio de los derechos del consumidor.</li></ul>

<div class="firmas"><div>Firma y aclaración — Prestador</div><div>Firma y aclaración — Cliente</div></div>

<div class="salto"></div>
<header>${logo}<div class="meta">Anexo · Detalle de planes</div></header>
<h2 style="border-top:0">Anexo: qué incluye cada plan</h2>
<div class="planes">${planes.map(p => `<div class="plan"><h3>${esc(p.nombre)}</h3><div class="p">${p.desde ? 'desde ' : ''}${ars(p.precio)}</div>${p.incluyeAnterior ? `<i>${esc(p.incluyeAnterior)}</i>` : ''}<ul>${p.incluye.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div>
<h2>Extras</h2><p>${extras.map(e => `${esc(e.nombre)}: ${ars(e.precio)}`).join(' · ')}</p>
<footer>${esc(site.nombre)} · ${esc(site.url.replace('https://', ''))} · ${esc(site.email.hola)} — Plantilla orientativa, revisar con un abogado.</footer>
</body></html>`;

(async () => {
  fs.mkdirSync('docs', { recursive: true });
  fs.writeFileSync('docs/presupuesto-contrato.html', html);
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent(html, { waitUntil: 'load' });
  await p.pdf({ path: 'docs/presupuesto-contrato.pdf', format: 'A4', printBackground: true, preferCSSPageSize: true });
  await b.close();
  console.log('✓ docs/presupuesto-contrato.html y .pdf');
})();
