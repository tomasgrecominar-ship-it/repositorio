/* =====================================================================
   Palser Seguridad — WhatsApp, origen del anuncio (UTM) y medición
   Dueño: AGENTE 6 (Marketing/SEO). Lee los datos de window.PALSER_CONFIG.
   Expone en window:  linkWhatsApp(mensaje, numero?)  y  registrarLead(etiqueta, extra?)
   Cualquier <a data-wa="mensaje" data-wa-label="dónde"> se convierte en botón de WhatsApp.
   ===================================================================== */
(function () {
  'use strict';
  const C = window.PALSER_CONFIG || {};

  /* ---------- Origen del anuncio (UTM) ---------- */
  function leerOrigen() {
    try {
      const p = new URLSearchParams(location.search);
      const src = p.get('utm_source');
      if (src) sessionStorage.setItem('palser_utm', JSON.stringify({ src, camp: p.get('utm_campaign') || '' }));
      return JSON.parse(sessionStorage.getItem('palser_utm') || 'null');
    } catch (e) { return null; }
  }
  const origen = leerOrigen();
  function sufijoOrigen() {
    if (!origen) return '';
    const f = (C.fuentesUTM || {})[origen.src.toLowerCase()] || origen.src;
    return ` (vía ${f}${origen.camp ? ' · ' + origen.camp : ''})`;
  }

  /** Link de WhatsApp. Si se pasa "numero" (otro destinatario) no se agrega el origen. */
  function linkWhatsApp(mensaje, numero) {
    const texto = (mensaje || C.mensajeBase || '') + (numero === undefined ? sufijoOrigen() : '');
    const num = numero === undefined ? (C.whatsapp || '') : numero;
    return `https://wa.me/${num}?text=${encodeURIComponent(texto)}`;
  }

  /** Evento de "lead": Meta Pixel (Contact), GA4 (generate_lead) y dataLayer (GTM). */
  function registrarLead(etiqueta, extra) {
    try {
      if (typeof window.fbq === 'function') window.fbq('track', 'Contact', { content_name: etiqueta });
      if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', Object.assign({ method: 'whatsapp', lead_source: etiqueta }, extra || {}));
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(Object.assign({ event: 'generate_lead', lead_source: etiqueta }, extra || {}));
    } catch (e) { /* la medición nunca rompe el sitio */ }
  }
  window.linkWhatsApp = linkWhatsApp;
  window.registrarLead = registrarLead;

  /** Convierte en botón de WhatsApp todo [data-wa] dentro de "raiz" (sirve para contenido agregado después). */
  function activarBotonesWA(raiz) {
    (raiz || document).querySelectorAll('[data-wa]:not([data-wa-ok])').forEach((a) => {
      const numero = a.hasAttribute('data-wa-numero') ? a.getAttribute('data-wa-numero') : undefined;
      a.href = linkWhatsApp(a.getAttribute('data-wa'), numero);
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('data-wa-ok', '');
      a.addEventListener('click', () => registrarLead(a.dataset.waLabel || 'WhatsApp'));
    });
  }
  window.activarBotonesWA = activarBotonesWA;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => activarBotonesWA());
  else activarBotonesWA();
})();
