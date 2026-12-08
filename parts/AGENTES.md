# Reglas comunes para los agentes — Palser Seguridad v2

Repo: `/home/user/repositorio`. Sitio estático (HTML + Tailwind compilado + JS vanilla). Mobile-first: lo primero es que funcione perfecto en celular (375 px).

## Archivos y propiedad
- Cada agente edita **solo sus archivos** (ver su encargo). Si necesita algo de otro archivo, lo pide en su informe final, no lo edita.
- `index.html` NO se edita a mano: se arma con `python3 tools/armar.py` desde `parts/_plantilla.html`, que reemplaza cada `<!-- @parte:NOMBRE -->` por `parts/NOMBRE.html`. Cada agente escribe sus `parts/*.html`.
- Para previsualizar sin pisar a otros: `python3 tools/armar.py --out _prev-aN.html` (N = tu número) y abrir `http://localhost:8080/_prev-aN.html` (el servidor ya está corriendo en el puerto 8080 desde la raíz del repo; si no responde: `cd /home/user/repositorio && python3 -m http.server 8080 &`). Borrá tu `_prev-aN.html` al terminar.
- Archivos del coordinador (no tocar): `parts/_plantilla.html`, `tools/armar.py`, `assets/js/config.js`, `assets/css/input.css`, `tailwind.config.js`, `parts/base-*.html`, `_v1/`.

## Datos
- **Todo dato editable sale de `window.PALSER_CONFIG`** (`assets/js/config.js`, se carga sincrónico en el `<head>`, antes que todo). No dupliques WhatsApp, zona, servicios, fotos ni textos en el JS.
- Texto importante para SEO (títulos de sección, párrafos clave) va en el HTML estático; las listas largas (fotos, servicios en el cotizador, tips) se pueden generar desde config.
- Si necesitás un dato nuevo en config, pedilo en tu informe con el nombre y valor sugerido; mientras tanto usá un valor por defecto en tu JS (`C.loQueSea || 'valor'`).

## WhatsApp y medición (de analytics.js, agente 6)
- Cualquier `<a data-wa="mensaje" data-wa-label="dónde">` se convierte solo en botón de WhatsApp (al cargar). Si generás HTML con JS después, llamá `window.activarBotonesWA && window.activarBotonesWA(contenedor)`.
- Para abrir WhatsApp desde JS: `window.linkWhatsApp(mensaje)` y antes `window.registrarLead('Etiqueta')`. Pueden no existir aún si tu script corre antes: usá `window.linkWhatsApp ? ... : 'https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(msg)`.
- Ojo: `window.open` puede estar bloqueado; mostrá siempre también un `<a>` visible con el link.

## Estilo visual
- Colores (del logo): fondo `#0A0A0B` (`bg-ink`), superficie `#141417` (`bg-surface`), `#1C1C21` (`bg-surface2`), borde `#2A2A31` (`border-line`), texto `#ECEDEF` (`text-fg`), secundario `#9DA3AB` (`text-muted`), plateado `#C7CBD1` (`text-silver`), rojo `#E3101B` (`bg-red`/`text-red`), rojo claro `#FF4A52` (`text-red-light`), verde "online" `#22C55E`. Intro: negro azulado `#05070D`.
- Tipografías: Montserrat 600/700/800 (`font-display`) para títulos, Inter (`font-sans`) para texto.
- Clases existentes en `assets/css/styles.css` que podés reutilizar: `btn btn-primary btn-ghost btn-lg`, `section section-head section-title section-sub eyebrow`, `card card-icon card-title card-text card-cta`, `reveal` (aparece al hacer scroll), `ico` (íconos).
- Íconos: `<svg class="ico"><use href="assets/icons.svg#NOMBRE"/></svg>`. Disponibles: cctv bell-ring snowflake zap shield-check clock wrench message-circle house store building-2 users map-pin mail check chevron-down x menu arrow-right fingerprint air-vent plug-zap badge-check smartphone credit-card headset calendar-check clipboard-check phone radar target megaphone bar-chart-3 mouse-pointer-click printer sparkles camera lightbulb video trending-up file-text rocket minus eye thermometer-snowflake whatsapp instagram facebook. Para agregar uno de Lucide pedilo en el informe (está en `/tmp/claude-0/s/570078069125/scratchpad/tw/node_modules/lucide-static/icons/`), o usá SVG inline con paths de Lucide.
- CSS propio de cada agente: **CSS plano** en su archivo. Podés usar clases utilitarias de Tailwind en el HTML; después corré `npm run build:css` (regenera `assets/css/styles.css`, es seguro correrlo varias veces). No edites `input.css`.
- Prefijá tus clases CSS nuevas para no chocar: intro/hero `ix-` / `hx-`, galería `gx-`, secciones `sx-`, detalles `dx-`.

## Librerías (ya en el repo, sin CDN)
- `assets/vendor/gsap.min.js`, `assets/vendor/ScrollTrigger.min.js` (GSAP 3.15), `assets/vendor/lenis.min.js` + `lenis.css` (Lenis 1.3). Las carga el agente 4 de forma diferida y avisa con el evento `document` → `'palser:gsap-listo'`. Nadie más las carga por su cuenta; si las querés usar, escuchá ese evento y tené un fallback sin GSAP.

## Intro
- La intro la inyecta sola `assets/js/intro.js` (agente 1). La clase `intro-on` en `<html>` indica que va a correr. Al terminar (o saltarse, o si no corre) dispara `document` → `'palser:intro-fin'` y deja `window.PALSER_INTRO_FIN = true`.

## Rendimiento y accesibilidad
- Lo pesado (partículas, video, GSAP, mapas) carga después del contenido. Con `prefers-reduced-motion` o celulares de gama baja (`navigator.hardwareConcurrency <= 4` o `navigator.connection.saveData`) → sin partículas ni efectos caros.
- Imágenes: `loading="lazy"`, `width`/`height`, `alt` descriptivo. Botones con nombre accesible, foco visible, objetivos táctiles ≥ 44 px, contraste AA.
- `sessionStorage`/`localStorage` siempre dentro de try/catch.
- Cero errores en consola. Probá en 375 px y 1440 px con Playwright (`require('playwright')` funciona; `chromium.launch()` sin opciones).

## Honestidad (obligatorio)
- No inventar reseñas, nombres de clientes, certificaciones, habilitaciones, marcas, cantidad de clientes/instalaciones ni monitoreo 24/7.
- Fotos de stock = provisorias, marcadas con `<!-- REEMPLAZAR por foto real -->` o `provisoria: true` en config.
- Todo dato no confirmado: comentario `<!-- REEMPLAZAR: ... -->`.
- No usar logos ni fotos de otras empresas de seguridad (si una foto de stock muestra una marca/logo visible de una empresa de seguridad, descartala).

## Código
- Comentarios en español. JS vanilla en IIFE con `'use strict'`, sin errores si un elemento no existe.

## Informe final (devolvé esto al coordinador)
1. Archivos creados/modificados.
2. Qué pide de otros (datos de config, íconos, cambios en archivos ajenos).
3. Lista de cosas marcadas REEMPLAZAR.
4. Cómo lo probaste y problemas conocidos.
