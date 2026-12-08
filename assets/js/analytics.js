/* =====================================================================
   Palser Seguridad — WhatsApp, origen del anuncio (UTM) y medición
   Dueño: AGENTE 6 (Marketing/SEO). Lee los datos de window.PALSER_CONFIG.

   API pública (window):
     linkWhatsApp(mensaje, numero?)   → link https://wa.me/... con el mensaje
                                        (+ origen del anuncio si va al número de Palser)
     registrarLead(etiqueta, extra?)  → evento de conversión: Meta "Contact" + GA4 "generate_lead"
     registrarEvento(nombre, params?) → evento NO-lead (ej. 'cotizador_interaccion',
                                        'galeria_filtro', 'tip_abierto', 'mapa_abierto')
     activarBotonesWA(raiz?)          → convierte en botón de WhatsApp todo <a data-wa> dentro de raiz
     origenVisita()                   → copia del origen guardado (utm_*, fbclid, gclid) o null

   HTML:  <a data-wa="mensaje" data-wa-label="dónde">  (opcional data-wa-numero="549..." = otro destinatario)

   ---------------------------------------------------------------------
   CÓMO ACTIVAR LA MEDICIÓN  →  assets/js/config.js → medicion
     metaPixelId: Meta Business Suite → Administrador de eventos → Orígenes de datos
                  → tu píxel/conjunto de datos → "Configuración" → "ID del conjunto de datos"
                  (número de 15-16 dígitos, ej. '123456789012345').
     ga4Id:       analytics.google.com → Administrar → Flujos de datos → Web
                  → "ID de medición" (empieza con G-, ej. 'G-AB12CD34EF').
     gtmId:       tagmanager.google.com → ID del contenedor (GTM-XXXXXXX). OPCIONAL:
                  usar GTM *o* GA4 directo; si GA4 también está configurado dentro de GTM
                  y además se completa ga4Id, las visitas se cuentan dos veces.
   Vacío = no se carga nada. Los scripts externos se inyectan DIFERIDOS (después de
   "load" + momento ocioso) para no afectar la velocidad (Lighthouse). Los eventos que
   ocurran antes quedan en cola y se envían cuando el script termina de cargar.
   ===================================================================== */
(function () {
  'use strict';
  var C = window.PALSER_CONFIG || {};
  var M = C.medicion || {};
  var CLAVE = 'palser_utm';
  var PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'];

  /* ---------- Origen de la visita (UTM / fbclid / gclid) ----------
     Se guarda en sessionStorage para que no se pierda al navegar dentro del sitio. */
  function leerOrigen() {
    var guardado = null;
    try { guardado = JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); } catch (e) { guardado = null; }
    try {
      var p = new URLSearchParams(location.search);
      var nuevo = {}, hay = false;
      PARAMS.forEach(function (k) {
        var v = p.get(k);
        if (v) { nuevo[k] = v.slice(0, 200); hay = true; }
      });
      if (hay) {
        // Compatibilidad con la versión anterior (src / camp)
        nuevo.src = nuevo.utm_source || '';
        nuevo.camp = nuevo.utm_campaign || '';
        guardado = nuevo;
        try { sessionStorage.setItem(CLAVE, JSON.stringify(nuevo)); } catch (e) { /* modo privado */ }
      }
    } catch (e) { /* URLSearchParams no disponible */ }
    if (guardado && !guardado.utm_source && guardado.src) guardado.utm_source = guardado.src;
    if (guardado && !guardado.utm_campaign && guardado.camp) guardado.utm_campaign = guardado.camp;
    return guardado;
  }
  var origen = leerOrigen();

  function origenVisita() {
    return origen ? JSON.parse(JSON.stringify(origen)) : null;
  }

  /* Sufijo discreto para el mensaje: " (vía Instagram · relevamiento)". Solo si hay utm_source. */
  function sufijoOrigen() {
    if (!origen || !origen.utm_source) return '';
    var src = String(origen.utm_source);
    var fuente = (C.fuentesUTM || {})[src.toLowerCase()] || src;
    var camp = origen.utm_campaign ? ' · ' + origen.utm_campaign : '';
    return ' (vía ' + fuente + camp + ')';
  }

  /** Link de WhatsApp. numero vacío ('') = sin destinatario. Si "numero" es otro destinatario (no el de Palser) no se agrega el origen. */
  function linkWhatsApp(mensaje, numero) {
    // numero === '' (data-wa-numero vacío) = sin destinatario: WhatsApp deja elegir el contacto
    var num = (numero === undefined || numero === null) ? (C.whatsapp || '') : String(numero);
    var esPalser = num === String(C.whatsapp || '');
    var texto = (mensaje || C.mensajeBase || '') + (esPalser ? sufijoOrigen() : '');
    return 'https://wa.me/' + num + '?text=' + encodeURIComponent(texto);
  }

  /* Parámetros de campaña que viajan con cada evento */
  function paramsOrigen() {
    var o = {};
    if (origen) {
      if (origen.utm_source) o.utm_source = origen.utm_source;
      if (origen.utm_medium) o.utm_medium = origen.utm_medium;
      if (origen.utm_campaign) o.utm_campaign = origen.utm_campaign;
      if (origen.utm_content) o.utm_content = origen.utm_content;
    }
    return o;
  }
  function unir() {
    var r = {};
    for (var i = 0; i < arguments.length; i++) {
      var a = arguments[i];
      if (a && typeof a === 'object') for (var k in a) if (Object.prototype.hasOwnProperty.call(a, k)) r[k] = a[k];
    }
    return r;
  }
  function pushDataLayer(obj) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(obj);
  }

  /** Conversión (lead): Meta Pixel "Contact", GA4 "generate_lead" y dataLayer (GTM). */
  function registrarLead(etiqueta, extra) {
    var label = etiqueta || 'WhatsApp';
    var base = unir({ method: 'whatsapp', lead_source: label }, paramsOrigen(), extra);
    try { if (typeof window.fbq === 'function') window.fbq('track', 'Contact', unir({ content_name: label }, base)); } catch (e) { /* nunca rompe */ }
    try { if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', base); } catch (e) { /* nunca rompe */ }
    try { pushDataLayer(unir({ event: 'generate_lead' }, base)); } catch (e) { /* nunca rompe */ }
  }

  /** Evento personalizado (no-lead). nombre en minúsculas_con_guiones_bajos. */
  function registrarEvento(nombre, params) {
    if (!nombre) return;
    var datos = unir(paramsOrigen(), params);
    try { if (typeof window.gtag === 'function') window.gtag('event', nombre, datos); } catch (e) { /* nunca rompe */ }
    try { if (typeof window.fbq === 'function') window.fbq('trackCustom', nombre, datos); } catch (e) { /* nunca rompe */ }
    try { pushDataLayer(unir({ event: nombre }, datos)); } catch (e) { /* nunca rompe */ }
  }

  window.linkWhatsApp = linkWhatsApp;
  window.registrarLead = registrarLead;
  window.registrarEvento = registrarEvento;
  window.origenVisita = origenVisita;

  /** Convierte en botón de WhatsApp todo [data-wa] dentro de "raiz" (sirve para contenido agregado después). */
  function activarBotonesWA(raiz) {
    var cont = raiz || document;
    if (!cont.querySelectorAll) return;
    var lista = cont.querySelectorAll('[data-wa]:not([data-wa-ok])');
    Array.prototype.forEach.call(lista, function (a) {
      var numero = a.hasAttribute('data-wa-numero') ? a.getAttribute('data-wa-numero') : undefined;
      a.href = linkWhatsApp(a.getAttribute('data-wa'), numero);
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('data-wa-ok', '');
      a.addEventListener('click', function () { registrarLead(a.getAttribute('data-wa-label') || 'WhatsApp'); });
    });
  }
  window.activarBotonesWA = activarBotonesWA;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { activarBotonesWA(); });
  else activarBotonesWA();

  /* =====================================================================
     CARGA DE PÍXELES (solo si hay IDs en config.medicion)
     Las funciones fbq / gtag y el dataLayer se crean YA (así ningún evento se pierde);
     el archivo externo recién se descarga después de "load" + momento ocioso.
     ===================================================================== */
  function limpio(id) { return typeof id === 'string' ? id.trim() : ''; }
  var pixelId = limpio(M.metaPixelId);
  var ga4Id = limpio(M.ga4Id);
  var gtmId = limpio(M.gtmId);
  var pendientes = [];

  function inyectar(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    s.onerror = function () { /* bloqueador de anuncios u offline: el sitio sigue igual */ };
    (document.head || document.documentElement).appendChild(s);
  }

  // Meta Pixel (stub oficial de Meta, sin el <script> que se agrega diferido)
  if (pixelId && /^\d{6,20}$/.test(pixelId)) {
    if (typeof window.fbq !== 'function') {
      var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!window._fbq) window._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      pendientes.push('https://connect.facebook.net/es_LA/fbevents.js');
    }
    window.fbq('init', pixelId);
    window.fbq('track', 'PageView');
  }

  // Google Analytics 4 (gtag.js)
  if (ga4Id && /^G-[A-Z0-9]+$/i.test(ga4Id)) {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function () { window.dataLayer.push(arguments); };
      pendientes.push('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga4Id));
    }
    window.gtag('js', new Date());
    window.gtag('config', ga4Id);
  }

  // Google Tag Manager (opcional; el <noscript> no hace falta en este sitio)
  if (gtmId && /^GTM-[A-Z0-9]+$/i.test(gtmId)) {
    pushDataLayer({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    pendientes.push('https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(gtmId));
  }

  function cargarPendientes() {
    pendientes.splice(0).forEach(inyectar);
  }
  if (pendientes.length) {
    var programar = function () {
      if ('requestIdleCallback' in window) window.requestIdleCallback(cargarPendientes, { timeout: 3500 });
      else setTimeout(cargarPendientes, 1500);
    };
    if (document.readyState === 'complete') programar();
    else window.addEventListener('load', programar, { once: true });
  }

  /* ---------- Scroll al 75 % (una sola vez por visita a la página) ---------- */
  var scrollHecho = false, scrollPend = false;
  function revisarScroll() {
    scrollPend = false;
    if (scrollHecho) return;
    var doc = document.documentElement;
    var total = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0) - window.innerHeight;
    if (total <= 0) return;
    if ((window.pageYOffset || doc.scrollTop) / total >= 0.75) {
      scrollHecho = true;
      window.removeEventListener('scroll', alScroll);
      registrarEvento('scroll_75', { percent_scrolled: 75 });
    }
  }
  function alScroll() {
    if (scrollPend) return;
    scrollPend = true;
    (window.requestAnimationFrame || setTimeout)(revisarScroll);
  }
  window.addEventListener('scroll', alScroll, { passive: true });
})();
