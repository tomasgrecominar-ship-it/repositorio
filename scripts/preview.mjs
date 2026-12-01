// Vista previa local del build de producción, imitando a Vercel:
// mismas cabeceras de vercel.json, URLs limpias (/planes → /planes/index.html) y página 404.
// Uso: npm run build && npm run preview   →   http://localhost:4321
// (El formulario /api/* no funciona acá: para probarlo usá `npm run dev`.)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.vercel/output/static');
const PORT = Number(process.env.PORT ?? 4321);
if (!fs.existsSync(ROOT)) {
  console.error('No hay build. Corré primero: npm run build');
  process.exit(1);
}
const { headers = [] } = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
const rules = headers.map(h => ({ re: new RegExp(`^${h.source.replace(/\./g, '\\.').replace('\\.*', '.*')}$`), headers: h.headers }));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.avif': 'image/avif', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.pdf': 'application/pdf',
};

http
  .createServer((req, res) => {
    const url = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/');
    for (const r of rules) if (r.re.test(url)) for (const { key, value } of r.headers) res.setHeader(key, value);
    if (url.length > 1 && url.endsWith('/')) {
      res.writeHead(308, { Location: url.slice(0, -1) });
      return res.end();
    }
    let file = path.join(ROOT, url);
    const fuera = !file.startsWith(ROOT + path.sep) && file !== ROOT; // evita salir de la carpeta
    if (!fuera && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    let status = 200;
    if (fuera || !fs.existsSync(file)) {
      file = path.join(ROOT, '404.html');
      status = 404;
    }
    res.writeHead(status, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, () => console.log(`Vista previa en http://localhost:${PORT}`));
