# Palser Seguridad: sitio web, propuesta y presupuesto

| Archivo | Qué es |
|---|---|
| `index.html` | Sitio web de una sola página para Palser (lo que ve el público) |
| `propuesta.html` | Presentación para mostrarle al cliente en la reunión |
| `presupuesto.html` | Presupuesto con 3 paquetes y botón **Descargar PDF** |
| `assets/css/input.css` | Estilos fuente (Tailwind) |
| `assets/css/styles.css` | Estilos compilados (lo que usan las páginas) |
| `assets/js/main.js` | WhatsApp, UTM, medición, menú, animaciones, galería y formulario |
| `assets/icons.svg` | Íconos (Lucide y Simple Icons, ambos libres) |
| `public/` | Logo, favicon, imagen para compartir (`og-image.jpg`) y fotos |

Todo es estático: HTML + CSS + JavaScript, sin frameworks.

---

## Verlo en la computadora

```bash
npx serve .            # o bien:  python3 -m http.server 8080
```

Abrir `http://localhost:3000` (o `:8080`).

## Cómo editar

**Textos:** abrí el `.html` y cambiá el texto. Cada sección tiene un comentario con su nombre (`<!-- 4. SERVICIOS -->`, etc.). Si solo cambiás textos **no hace falta recompilar nada**.

**Número de WhatsApp y mensaje por defecto:** al principio de `assets/js/main.js`, en el objeto `PALSER`. Todos los botones toman el número de ahí. Los `href="https://wa.me/549..."` del HTML son solo un respaldo por si el JavaScript no carga.

**Mensaje de cada servicio:** en `index.html`, cada botón "Consultar" tiene `data-wa="Hola Palser, quiero consultar por..."`.

**Precios del presupuesto:** al principio de `presupuesto.html`, en el objeto `PRESUPUESTO`: montos en pesos (sin puntos), plazos, número de presupuesto, inversión sugerida, tu nombre y contacto. Si nombre o contacto quedan vacíos, no se muestran.

**Fotos de trabajos:**
1. Copiá las fotos a `public/fotos/` (JPG de unos 1200 px de ancho, idealmente menos de 300 KB).
2. En `index.html`, sección 6, cambiá `src`, `data-full` y `alt` de cada foto.
3. Hacé lo mismo con las 6 fotos de la sección 10 (Instagram).

Las imágenes `trabajo-1.svg` a `trabajo-6.svg` son provisorias.

**Foto de fondo del hero (opcional):** poné `public/fotos/hero.jpg` y seguí la instrucción del comentario arriba de la sección 2.

**Colores o clases nuevas:** si agregás clases de Tailwind que no existían o cambiás `tailwind.config.js`, regenerá el CSS:

```bash
npm install
npm run build:css
```

## Medición y publicidad

1. **Meta Pixel y Google Analytics 4:** en el `<head>` de `index.html` están los códigos comentados. Descomentalos y poné tus IDs (`TU_PIXEL_ID`, `G-XXXXXXXXXX`).
2. **Eventos de consulta:** cada clic a WhatsApp y cada envío del formulario dispara `Contact` (Meta) y `generate_lead` (GA4 / Tag Manager). Ya está programado.
3. **Saber de qué anuncio llegó cada consulta:** usá links con UTM en los anuncios y en la bio de Instagram:
   - Bio de Instagram: `https://palserseguridad.com.ar/?utm_source=instagram&utm_campaign=bio`
   - Anuncio: `https://palserseguridad.com.ar/?utm_source=facebook&utm_campaign=relevamiento`

   El mensaje de WhatsApp llega con el origen al final, por ejemplo: *"Hola Palser, quiero una cotización (vía Instagram · bio)"*.

## Publicar en Vercel (gratis)

1. Subí esta carpeta a un repositorio de GitHub.
2. Entrá a [vercel.com](https://vercel.com) con tu cuenta de GitHub → **Add New → Project** → elegí el repositorio.
3. Framework Preset: **Other**. No hace falta comando de build (el CSS ya está compilado). → **Deploy**.
4. Vercel te da un link `https://<proyecto>.vercel.app` para probar.

**Importante:** `propuesta.html` y `presupuesto.html` son para vos y el cliente, no para el público. Ya tienen `noindex` y están bloqueadas en `robots.txt`, pero lo más prolijo es:
- publicar todo en un proyecto aparte (por ejemplo `palser-propuesta.vercel.app`) para la reunión, y
- antes de publicar el sitio final del cliente, borrar esas dos páginas.

### Conectar un dominio

1. Comprá el dominio: `.com.ar` en [nic.ar](https://nic.ar) (necesita CUIT/CUIL) o `.com` en cualquier registrador.
2. En Vercel: **Project → Settings → Domains → Add** y escribí el dominio.
3. Vercel te muestra los registros DNS a cargar. En NIC Argentina, delegá el dominio a los DNS de Vercel (`ns1.vercel-dns.com` y `ns2.vercel-dns.com`), o cargá los registros que indique Vercel en tu proveedor de DNS.
4. Cuando el dominio funcione, reemplazá `palserseguridad.com.ar` en `index.html` (canonical, Open Graph, JSON-LD), `robots.txt` y `sitemap.xml`.
5. Cargá el sitio en [Google Search Console](https://search.google.com/search-console) y enviá el `sitemap.xml`.
6. Agregá el link del sitio al perfil de Google Business y a la bio de Instagram.

## Pendientes para completar con el cliente

Buscá `REEMPLAZAR` en los archivos para encontrar cada uno.

**Sitio (`index.html`)**
- [ ] Dominio definitivo (canonical, Open Graph, JSON-LD, `robots.txt`, `sitemap.xml`)
- [ ] Confirmar los 4 ítems de la barra de confianza (instalación profesional, atención rápida, garantía, 3 rubros)
- [ ] Confirmar la lista exacta de servicios: ¿hacen control de acceso y porteros? ¿cercos eléctricos? ¿qué alcance tiene la refrigeración comercial?
- [ ] Confirmar que el relevamiento o visita es **sin cargo** (aparece en "Cómo trabajamos" y en las preguntas frecuentes)
- [ ] Fotos reales de trabajos (galería y bloque de Instagram) y, opcional, foto para el hero
- [ ] Historia real de la empresa en "Nosotros"
- [ ] Cantidad de instalaciones o clientes, solo si tienen el dato real (hay un contador listo, comentado)
- [ ] Confirmar que "más de 20" corresponde a **años de experiencia**
- [ ] 3 reseñas reales de clientes, con permiso para publicarlas
- [ ] Localidades exactas de Zona Norte que cubren (preguntas frecuentes y formulario)
- [ ] Plazos de garantía
- [ ] Medios de pago
- [ ] Dirección y mapa, si tienen local a la calle
- [ ] IDs de Meta Pixel y Google Analytics

**Propuesta (`propuesta.html`)**
- [ ] Tu nombre o marca en la portada
- [ ] Tu número de WhatsApp en el botón "Aprobar propuesta" (`data-wa-numero`)
- [ ] Revisar el diagnóstico después de mirar a fondo el Instagram del cliente

**Presupuesto (`presupuesto.html`)**
- [ ] Tu nombre o marca y tu contacto en el objeto `PRESUPUESTO` (hoy vacíos, no se muestran)
- [ ] Revisar los precios en pesos y el número de presupuesto

## Entrega al cliente (diciembre 2026)
Ver `entrega-cliente/NOTAS-TECNICAS.md` (stack, cómo correrlo, deploy y cambios) y `entrega-cliente/RESUMEN-CLIENTE.md` (resumen para el cliente).
Para regenerar la home: `npm run build` (compila CSS, arma `assets/css/sitio.css` y `index.html` desde `parts/`).
