// Uso: node render.js <dir_trabajo> <dir_cuadros> [inicio fin paso submuestras]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [work, frames, a, b, step = 1, sub = 2] = process.argv.slice(2);
const nm = path.join(work, 'node_modules');
const FONTS = { 'anton.woff2': '@fontsource/anton/files/anton-latin-400-normal.woff2',
  'mont900.woff2': '@fontsource/montserrat/files/montserrat-latin-900-normal.woff2',
  'mont700.woff2': '@fontsource/montserrat/files/montserrat-latin-700-normal.woff2' };
const HTML = `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#000}</style>
<script type=importmap>{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type=module src=/scene.js></script>`;
const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end(HTML);
  const file = u === '/scene.js' ? path.join(__dirname, process.env.SCENE || 'scene.js') : u === '/players.js' ? path.join(__dirname, 'players.js')
    : u.startsWith('/clips/') ? path.join(__dirname, 'clips', path.basename(u)) : u.startsWith('/work/') ? path.join(work, path.basename(u))
    : u.startsWith('/three/') ? path.join(nm, path.normalize(u)) : u.startsWith('/fonts/') ? path.join(nm, FONTS[path.basename(u)] || 'x') : null;
  if (!file || !fs.existsSync(file)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': u.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
  fs.createReadStream(file).pipe(r);
});
server.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.on('console', m => console.log('[pagina]', m.text()));
  page.on('pageerror', e => { console.error('ERROR', e.message); process.exit(1); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction('window.ready', null, { timeout: 180000 });
  const total = Math.round(await page.evaluate('window.TOTAL') * 30);
  fs.mkdirSync(frames, { recursive: true });
  const list = a && a.includes(',') ? a.split(',').map(Number) : null;
  const t0 = Date.now(); let n = 0;
  for (let i = list ? 0 : Number(a || 0); list ? i < list.length : i < Math.min(total, Number(b || total)); i += list ? 1 : Number(step)) {
    const f = list ? list[i] : i;
    const data = await page.evaluate(([f, s]) => window.renderFrame(f, s), [f, Number(sub)]);
    fs.writeFileSync(path.join(frames, `f${String(f).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64'));
    if (++n % 40 === 0) console.log(n, 'cuadros,', ((Date.now() - t0) / n / 1000).toFixed(2), 's/cuadro');
  }
  console.log('listo', n, 'cuadros en', (Date.now() - t0) / 1000, 's; total del video', total);
  await browser.close(); server.close();
});
