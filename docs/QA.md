# QA — Kila Estudio

Revisión del 1 de diciembre de 2026 sobre el build de producción (`npm run build`), servido con un
servidor local que replica a Vercel: mismas cabeceras de `vercel.json`, URLs limpias y página 404.

## Resumen

| Revisión | Resultado |
|---|---|
| Links internos, anclas, imágenes y `srcset` | **0 rotos** (619 referencias en 16 páginas) |
| CSP en navegador real (15 páginas × 375 y 1440 px) | **0 violaciones**; la CSP bloquea scripts inline como corresponde |
| Accesibilidad con axe (WCAG 2.0/2.1 A y AA) | **0 violaciones** |
| Responsive (15 páginas × 375 / 768 / 1440 px) | **0 desbordes horizontales**, 0 textos cortados, 0 errores de consola |
| Áreas táctiles (WCAG 2.2, mínimo 24 px) | OK (solo quedan links dentro de oraciones, que el criterio exceptúa) |
| Ortografía | Sin errores (corrector en español + revisión manual + chequeo de espacios en el texto renderizado) |
| Metadatos | 1 `<h1>` por página, títulos y descripciones únicos, canonical solo en páginas indexables |
| Teclado | "Saltar al contenido", foco dorado visible, menú móvil con Esc, FAQ con Enter |
| `npm audit` | 0 vulnerabilidades |
| `astro check` / ESLint | 0 errores, 0 advertencias |

## Lighthouse (mobile)

Rendimiento · Accesibilidad · Buenas prácticas · SEO

| Página | Rend. | Acces. | Buenas prác. | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| `/` | 100 | 100 | 100 | 100 | 1.5 s | 0 |
| `/planes` | 100 | 100 | 100 | 100 | 1.4 s | 0 |
| `/trabajos` | 100 | 100 | 100 | 100 | 1.2 s | 0 |
| `/trabajos/nexa-salud` | 98 | 100 | 100 | 100 | 2.3 s | 0 |
| `/trabajos/neumaticos-ader` | 100 | 100 | 100 | 100 | 1.3 s | 0 |
| `/trabajos/barro-cocido` | 99 | 100 | 100 | 100 | 2.2 s | 0 |
| `/trabajos/casa-alba` | 98 | 100 | 100 | 100 | 2.2 s | 0 |
| `/proceso` | 100 | 100 | 100 | 100 | 1.2 s | 0 |
| `/contacto` | 100 | 100 | 100 | 100 | 1.2 s | 0 |
| `/legales/terminos` | 100 | 100 | 100 | 100 | 1.2 s | 0 |
| `/legales/privacidad` | 100 | 100 | 100 | 100 | 1.2 s | 0 |
| `/legales/arrepentimiento` | 100 | 100 | 100 | 100 | 1.2 s | 0 |
| `/demos/barro-cocido` | 100 | 100 | 100 | 63 | 1.4 s | 0.001 |
| `/demos/casa-alba` | 100 | 100 | 100 | 63 | 1.4 s | 0.001 |

Las demos tienen SEO más bajo a propósito: llevan `noindex` para que no aparezcan en Google como negocios reales.

## Problemas encontrados y corregidos en esta etapa

1. **Metadatos:** títulos muy cortos en /contacto, /proceso y /trabajos; descripción corta en el caso de Neumáticos
   Ader y repetida en el design system; faltaba `<h1>` en el design system; `canonical` en páginas `noindex`.
2. **Texto:** faltaba un espacio en la nota de /trabajos ("…de sitio.Nombre ficticio").
3. **Demo Barro Cocido a 768 px:** 6 px de desborde horizontal ("Lavavajillas" y el formulario de newsletter).
4. **Demo Casa Alba a 768 px:** el botón "Tasá tu propiedad" se partía en dos líneas; el menú ahora aparece desde 1024 px.
5. **Caso Neumáticos Ader en celular:** el nombre dentro de la laptop quedaba cortado; ahora se ajusta al ancho.
6. **Demo Barro Cocido en celular:** nombre y precio de cada producto quedaban apretados; ahora van uno debajo del otro.
7. **Áreas táctiles:** migas de pan, links sueltos, franja de las demos, botones "Consultar" de Casa Alba y la
   casilla de aceptación del formulario llevadas a 24 px o más.

## Pendiente (depende de datos o del sitio publicado)

- Verificar en producción: **securityheaders.com (A+)** y **SSL Labs (A)**.
- Probar el formulario de punta a punta con `RESEND_API_KEY` y Turnstile reales.
- Neumáticos Ader: falta URL, capturas y datos del caso (hoy la página muestra solo el nombre).
- Números de WhatsApp y URLs de redes (sin eso no aparecen el botón flotante ni los links).

## Cómo repetir esta revisión

```bash
npm run build                 # astro check + build + cabeceras de Vercel
npm run lint
npm audit
```

Para Lighthouse, axe y las capturas se usaron Playwright (incluido en el entorno) y Lighthouse/axe-core
instalados aparte, para no sumar dependencias al proyecto.
