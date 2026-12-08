# Notas técnicas — sitio Palser Seguridad

## Stack
- **Sitio estático**: HTML + CSS + JavaScript sin framework. No hay servidor, base de datos ni API.
- **Tailwind CSS 3.4**, compilado a `assets/css/styles.css`.
- **Animaciones**: GSAP + ScrollTrigger y Lenis (scroll suave), en `assets/vendor/`, cargados en diferido. En equipos de gama baja o con "reducir movimiento" se desactivan.
- **Tipografías propias**: Inter y Montserrat variables, subset latino, en `assets/fonts/` (licencia SIL OFL). Ya no depende de Google Fonts.
- **Datos**: todo el contenido editable está en `assets/js/config.js` (`window.PALSER_CONFIG`): textos, servicios, fotos, localidades, WhatsApp, IDs de medición.
- **Formularios**: no envían a un servidor. Arman el mensaje y abren WhatsApp (`wa.me/5491165870522`).

## Estructura
```
index.html            ← GENERADO desde parts/ (no editar a mano)
parts/                ← fuentes de la home: _plantilla.html + un archivo por sección
tools/armar.py        ← une parts/ en index.html
tools/unir-css.js     ← une el CSS de la home en assets/css/sitio.css
assets/css/           ← input.css (Tailwind) + intro / galeria / secciones / detalles / propuesta
assets/js/            ← config.js, main.js, galeria.js, cotizador.js, intro.js, analytics.js, propuesta.js, fotos-blur.js
public/fotos/web/     ← fotos WebP (1600 px + miniatura de 600 px)
public/fotos/originales/ ← originales de las fotos (no se publican)
propuesta.html, presupuesto.html, 404.html, creditos.html
entrega-cliente/      ← este paquete (capturas, demo.mp4, presentacion.html)
_v1/                  ← copia de la versión 1 (no se publica)
```

## Cómo correrlo en local
```bash
npm install            # solo instala Tailwind
npm run build          # compila el CSS, arma sitio.css y regenera index.html
npx serve .            # o: python3 -m http.server 8080
```
- Si cambiás **solo textos en `config.js`**, no hace falta compilar.
- Si cambiás un archivo de `parts/`, corré `npm run armar` (o `npm run build` si además agregaste clases de Tailwind).
- **Importante**: `index.html` y `assets/css/sitio.css` se commitean ya generados. Vercel **no compila** nada, publica la carpeta tal cual.

## Deploy (Vercel)
- `vercel.json`: `framework: null`, sin instalación, build vacío y `outputDirectory: "."`. Incluye headers de caché y de seguridad.
- `.vercelignore` deja afuera `_v1/`, `parts/`, `tools/`, `node_modules/`, `public/fotos/originales/`, los `.md` y los archivos de Tailwind.
- El repo está vinculado al proyecto de Vercel **kila-estudio** (equipo Kila Estudio). Ese proyecto publica la rama `main` en **producción**. Cada push a otra rama crea un **preview**.
  - Preview de esta entrega: `https://kila-estudio-git-entrega-cliente-kila-estudio.vercel.app/`
  - Los previews de ese proyecto tienen **Vercel Authentication** activada: solo los abre alguien con sesión en el equipo, o con un link compartible (`_vercel_share`, vence en 23 h).
- **Recomendación**: crear un proyecto propio para Palser (por ejemplo `palser-seguridad`) apuntando a este repo, y conectar `palserseguridad.com.ar` ahí. No toqué producción, dominios ni DNS.

## Variables de entorno
No hay. Los IDs de medición son públicos y se configuran en `config.js → medicion`:
- `metaPixelId` (vacío)
- `ga4Id` (vacío)
- `gtmId` (vacío, opcional)

Si están vacíos, no se carga nada.

## Cambios de esta entrega (rama `entrega-cliente`)
1. **Página de inicio v2 armada** en `index.html`, a partir de los 33 bloques de `parts/`.
2. **Rendimiento**:
   - Tipografías servidas desde el propio sitio, con `preload`.
   - CSS de la home en un solo archivo (`sitio.css`, unos 25 KB comprimido).
   - Logo en WebP.
   - Iframes de la propuesta diferidos.
   - Mobile: rendimiento 84 → 98.
3. **Largo de la home en celular**: de 26.900 a 20.800 px.
   - Galería con "Ver más trabajos": 8 fotos en celular y 12 en pantallas grandes.
   - Servicios y tips en carrusel deslizable en celular (`.sx-desliza`).
   - Menos padding entre secciones.
   - Pie en 2 columnas.
4. **Formulario de contacto**:
   - Validación por campo, con `aria-invalid` y foco en el primer error.
   - Teléfono de al menos 8 dígitos.
   - Mensajes claros y confirmación de envío (`role=status`).
   - Botón de respaldo si el navegador bloquea la ventana de WhatsApp.
5. **Accesibilidad** (100 en todas las páginas):
   - Contraste de los contadores de filtros y del pie de la propuesta.
   - Rol incorrecto en el carrusel de opiniones.
   - Ancla `#top`.
   - Fondo opaco del menú en celular.
6. **Fotos**:
   - 24 fotos provisorias más el par antes/después (agente 2), en WebP con blur-up.
   - Títulos y textos alternativos corregidos.
   - Página `creditos.html` con autor y licencia, enlazada desde el pie.
7. **SEO y compartir**:
   - Descripción en el presupuesto.
   - Open Graph en la propuesta y el presupuesto (vista previa en WhatsApp).
   - `creditos.html` agregado a `robots.txt`.
8. **Textos**: botón de la comparativa ("Quiero estar protegido").
9. **Vercel**: `vercel.json` y `.vercelignore`.

## Lighthouse (local, servidor con compresión)

| Página | Rend. celular | Rend. escritorio | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|---|
| Inicio | 98 | 100 | 100 | 100 | 100 |
| Propuesta | 98 | 100 | 100 | 100 | 66* |
| Presupuesto | 100 | 100 | 100 | 100 | 66* |
| 404 | 99 | 100 | 100 | 100 | 66* |
| Créditos | 100 | 100 | 100 | 100 | 63* |

\* Tienen `noindex` a propósito: son privadas o no deben indexarse.

## Pendientes para vos (no son del cliente)
- `assets/js/propuesta.js` y `propuesta.html`:
  - completar `responsable` y `contacto` (tu nombre o marca y tu WhatsApp);
  - completar el `data-wa-numero` del botón "Aprobar propuesta", hoy vacío.
- **Fotos con licencia "Mixkit Restricted"** (10 de 24): sirven como provisorias en la web, pero **no** se pueden usar en anuncios pagos. Están detalladas en `public/fotos/CREDITOS.md`.
- **Para regenerar las fotos y `fotos-blur.js`**: el script de conversión que usé no quedó en el repo. Las instrucciones están en `public/fotos/CREDITOS.md`.
