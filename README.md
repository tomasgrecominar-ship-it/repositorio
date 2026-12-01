# Kila Estudio — sitio web

Sitio de **Kila Estudio** (kilaestudio.com.ar): diseño y desarrollo de sitios web a medida para PyMEs y
profesionales de Argentina.

- **Stack:** Astro 7 (sitio estático) + Tailwind CSS 4 + TypeScript estricto.
- **Formulario:** funciones serverless de Vercel (`/api/contacto`, `/api/arrepentimiento`) + Resend + Cloudflare Turnstile.
- **Hosting:** Vercel (HTTPS, CDN y cabeceras de seguridad).
- **Contenido editable** en `src/data/*.json`, sin tocar código.

---

## 1. Correrlo en tu computadora

Requisitos: **Node.js 22.23 o superior** y npm.

```bash
npm install          # instala las dependencias (una sola vez)
npm run dev          # servidor de desarrollo en http://localhost:4321
```

En desarrollo los cambios se ven al instante. Los datos que faltan se marcan como `TODO` en los JSON: no se
muestran en el sitio publicado y `npm run build` los lista al compilar para que no se te pase ninguno.

Para probar el formulario en local copiá `.env.example` como `.env`. Sin `RESEND_API_KEY` funciona en
**modo prueba**: no envía mails, solo los anota en la consola.

### Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo (incluye el formulario) |
| `npm run build` | Verifica tipos, compila y aplica las cabeceras de Vercel |
| `npm run preview` | Sirve el build como lo haría Vercel (cabeceras, URLs limpias, 404). El formulario no funciona acá |
| `npm run lint` | Revisa el código con ESLint |
| `npm run format` | Ordena el formato del código con Prettier |
| `npm run capturas [slug]` | Saca capturas desktop y mobile de los trabajos del portfolio |
| `npm run logo` | Regenera los archivos del logo y los PNG de los mails |
| `npm run og` | Regenera la imagen para redes (Open Graph) y los íconos PNG |
| `npm run presupuesto` | Regenera la plantilla de presupuesto/contrato en PDF |

---

## 2. Cambiar precios y planes

Los precios se cambian **solo** en [`src/data/planes.json`](src/data/planes.json). Se actualizan solos en la
home, `/planes`, la tabla comparativa, los términos, los datos para Google y la plantilla de presupuesto
(esta última, después de `npm run presupuesto`).

```jsonc
{
  "id": "profesional",
  "nombre": "Profesional",
  "precio": 990000,          // número, sin puntos ni signo $
  "desde": false,            // true muestra "desde $ …"
  "destacado": true,         // card con borde dorado y el badge
  "badge": "Más elegido",
  "incluye": ["…", "…"],     // lista de la card
  "rondasCambios": 2,
  "entrega": "15 días hábiles",
  "mantenimiento": 60000
}
```

- **Extras y formas de pago:** `extras` y `pagos` en el mismo archivo.
- **Tabla comparativa de `/planes`:** `comparativa`. Cada fila lleva `true` (incluido), `false` (no incluido)
  o un texto.
- **Precio en USD (referencial):** completá `usd.tipoCambio` (por ejemplo `1200`) y `usd.fecha`. Con eso aparece el
  selector ARS/USD; si lo dejás en `null`, no se muestra.
- **Leyenda de IVA:** `leyendaIva` (vacía mientras no estés inscripto).

Si escribís algo mal (por ejemplo, un precio como texto), `npm run build` falla y te dice qué campo revisar,
así nunca se publica un sitio roto.

---

## 3. Agregar un trabajo al portfolio

1. Agregá un bloque en [`src/data/portfolio.json`](src/data/portfolio.json):

   ```jsonc
   {
     "slug": "mi-cliente",                 // será /trabajos/mi-cliente (minúsculas y guiones)
     "nombre": "Mi Cliente",
     "conceptual": false,                  // true = proyecto inventado (muestra la etiqueta)
     "marcaFicticia": false,               // true = trabajo real mostrado con otro nombre
     "rubro": "Estudio contable",
     "anio": "2026",
     "plan": "Profesional",
     "desafio": "Qué necesitaba el cliente.",
     "solucion": "Qué hicimos.",
     "resultados": [],                     // solo resultados reales y comprobables
     "stack": ["Astro", "Tailwind CSS"],
     "url": "https://micliente.com.ar",    // vacío si no querés mostrar el link
     "imagenes": { "desktop": "mi-cliente-desktop.png", "mobile": "mi-cliente-mobile.png" }
   }
   ```

2. Sacá las capturas (se guardan en `src/assets/trabajos/` y Astro las optimiza a AVIF/WebP):

   ```bash
   npm run capturas mi-cliente
   ```

   Las demos locales (`/demos/...`) se capturan desde la vista previa: corré antes `npm run build` y, en otra
   terminal, `npm run preview`.

   Para un sitio que todavía no está en su dominio, agregá `"captura": { "url": "https://…", "textos": [], "logos": [], "ocultar": [] }`.
   Con `textos` y `logos` podés reemplazar nombre y logo solo en la captura (así se hizo con Nexa Salud).

3. Revisá con `npm run dev` y publicá. La card de la home muestra los **primeros 4** trabajos, en el orden del archivo.

> **Antes de publicar un trabajo real, pedile al cliente permiso por escrito.** Los testimonios están ocultos
> (`site.json → testimonios.enabled: false`): activalos solo con testimonios reales y autorizados.

---

## 4. Otros datos editables

| Archivo | Qué tiene |
|---|---|
| `src/data/site.json` | Nombre, titular, emails, **WhatsApp**, redes, menú, textos del hero, proceso, "Por qué Kila", testimonios, analítica |
| `src/data/faq.json` | Preguntas frecuentes (si la respuesta está vacía, la pregunta no se publica) |
| `src/data/planes.json` | Precios, planes, extras, pagos y tabla comparativa |
| `src/data/portfolio.json` | Trabajos |

- **WhatsApp:** `whatsapp.numero` con código de país, por ejemplo `+54 9 11 1234-5678`. Al completarlo aparecen el
  botón flotante y todos los links "Hablar por WhatsApp" / "Quiero este plan".
- **Analítica sin cookies (Plausible):** `analytics.plausibleDomain: "kilaestudio.com.ar"`.
- **Datos fiscales:** `fiscal.cuit` y `fiscal.dataFiscalUrl` muestran el CUIT y el QR de Data Fiscal en el footer.

---

## 5. Publicar en Vercel

1. Subí el repositorio a GitHub (ya está en `tomasgrecominar-ship-it/repositorio`).
2. En <https://vercel.com/new> importá el repositorio. Vercel detecta **Astro**. Verificá:
   - **Build Command:** `npm run build` (importante: aplica las cabeceras de seguridad).
   - **Node.js Version:** 22.x o superior (Project → Settings → General).
3. Cargá las variables en **Settings → Environment Variables** (ver [`.env.example`](.env.example)):
   `RESEND_API_KEY`, `MAIL_FROM`, `MAIL_TO`, `PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`.
4. **Deploy.** Cada `git push` a la rama principal publica una versión nueva; cada pull request genera una vista previa.
5. Conectá el dominio en **Settings → Domains** (paso a paso en [`docs/LANZAMIENTO.md`](docs/LANZAMIENTO.md)).

---

## 6. Estructura

```
src/
  data/            contenido editable (JSON)
  pages/           páginas (/, /planes, /trabajos, /proceso, /contacto, /legales, /demos) y /api/*
  components/      home/, layout/, ui/, seo/, brand/, demos/
  layouts/         Base, Page, Legal, DemoLayout
  lib/             data.ts (carga y valida los JSON), schema.ts (Schema.org), server/ (formulario)
  styles/          global.css (tokens de diseño)
public/            logo (brand/), imágenes de mails (email/), Open Graph, íconos, .well-known/security.txt
emails/            plantillas de los mails del formulario
docs/              guías: email, lanzamiento, QA, firma, marca, plantilla de presupuesto
scripts/           logo, capturas, imagen Open Graph, presupuesto, cabeceras de Vercel, vista previa
vercel.json        cabeceras de seguridad (HSTS, CSP, etc.)
```

## 7. Documentación

- [`docs/LANZAMIENTO.md`](docs/LANZAMIENTO.md) — checklist para salir online.
- [`docs/EMAIL_SETUP.md`](docs/EMAIL_SETUP.md) — casillas, DNS (MX, SPF, DKIM, DMARC) y Resend.
- [`docs/QA.md`](docs/QA.md) — resultados de la revisión de calidad.
- [`docs/firma-email.html`](docs/firma-email.html) — generador de firma de email.
- [`docs/presupuesto-contrato.pdf`](docs/presupuesto-contrato.pdf) — plantilla de presupuesto y contrato (revisarla con un abogado).
