// Se ejecuta después de `astro build` (ver "build" en package.json).
//
// El adaptador de Vercel genera .vercel/output/config.json (Build Output API) y ahí no se
// aplican las cabeceras de vercel.json. Este script:
//   1. Copia las cabeceras de vercel.json (seguridad, CSP, HSTS…) a config.json.
//   2. Agrega la reescritura /ruta → /ruta/index.html para las páginas estáticas.
import fs from 'node:fs';

const CONFIG = '.vercel/output/config.json';
if (!fs.existsSync(CONFIG)) {
  console.warn('[postbuild] No existe', CONFIG, '(¿se compiló sin el adaptador de Vercel?)');
  process.exit(0);
}
const config = JSON.parse(fs.readFileSync(CONFIG, 'utf8'));
const vercel = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));

// "/(.*)" → "^/(.*)$" (solo se usan rutas simples en vercel.json)
const toRegex = source => `^${source.replace(/\./g, '\\.').replace('\\.*', '.*')}$`;

const headerRoutes = (vercel.headers ?? []).map(h => ({
  src: toRegex(h.source),
  headers: Object.fromEntries(h.headers.map(({ key, value }) => [key, value])),
  continue: true,
}));

const routes = config.routes;
const fsIndex = routes.findIndex(r => r.handle === 'filesystem');
const cleanRewrite = { src: '^/(.+?)/?$', dest: '/$1/index.html', check: true };

config.routes = [...headerRoutes, ...routes.slice(0, fsIndex + 1), cleanRewrite, ...routes.slice(fsIndex + 1)];

fs.writeFileSync(CONFIG, JSON.stringify(config, null, '\t'));
console.log(`[postbuild] ${headerRoutes.length} reglas de cabeceras y reescritura de URLs limpias agregadas a ${CONFIG}`);
