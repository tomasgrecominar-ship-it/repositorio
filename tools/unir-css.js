/* Une el CSS de la página de inicio en un solo archivo (assets/css/sitio.css)
   para que el navegador haga 1 pedido en vez de 5. Se ejecuta solo con "npm run build:css".
   Orden: Tailwind compilado primero y después los estilos de cada bloque. */
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'assets', 'css');
const partes = ['styles.css', 'intro.css', 'galeria.css', 'secciones.css', 'detalles.css'];
let css = partes.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
// Minificado simple y seguro: saca comentarios y espacios sobrantes de cada línea.
css = css.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
fs.writeFileSync(path.join(dir, 'sitio.css'), css);
console.log('assets/css/sitio.css listo (' + Math.round(css.length / 1024) + ' KB)');
