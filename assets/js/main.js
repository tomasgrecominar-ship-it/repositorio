/* =====================================================================
   Palser Seguridad — JavaScript del sitio
   Lo usan index.html, propuesta.html y presupuesto.html.
   Cada parte se activa solo si el elemento existe en la página.
   ===================================================================== */

/* ---------- CONFIGURACIÓN: editá acá ---------- */
const PALSER = {
  // WhatsApp de Palser: código de país 54 + 9 + número sin el 15
  whatsapp: '5491165870522',
  // Mensaje que se arma por defecto al tocar cualquier botón de WhatsApp
  mensajeBase: 'Hola Palser, quiero una cotización',
  // Nombres lindos para cada utm_source (lo que va entre paréntesis en el mensaje)
  fuentes: { ig: 'Instagram', instagram: 'Instagram', fb: 'Facebook', facebook: 'Facebook', google: 'Google', tiktok: 'TikTok', qr: 'QR' },
};

(function () {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---------- 1. UTM: saber de qué anuncio llegó cada consulta ----------
     Ej.: palserseguridad.com.ar/?utm_source=instagram&utm_campaign=relevamiento
     agrega al final del mensaje "(vía Instagram · relevamiento)".
     Se guarda en la sesión para que no se pierda al navegar. */
  function leerOrigen() {
    try {
      const p = new URLSearchParams(location.search);
      const src = p.get('utm_source');
      if (src) {
        sessionStorage.setItem('palser_utm', JSON.stringify({ src, camp: p.get('utm_campaign') || '' }));
      }
      return JSON.parse(sessionStorage.getItem('palser_utm') || 'null');
    } catch (e) { return null; }
  }
  const origen = leerOrigen();

  function sufijoOrigen() {
    if (!origen) return '';
    const fuente = PALSER.fuentes[origen.src.toLowerCase()] || origen.src;
    return ` (vía ${fuente}${origen.camp ? ' · ' + origen.camp : ''})`;
  }

  /** Arma el link de WhatsApp con el mensaje y el origen. */
  function linkWhatsApp(mensaje, numero) {
    // el origen (UTM) solo se agrega a los mensajes que van a Palser
    const texto = (mensaje || PALSER.mensajeBase) + (numero === undefined ? sufijoOrigen() : '');
    const num = numero === undefined ? PALSER.whatsapp : numero;
    return `https://wa.me/${num}?text=${encodeURIComponent(texto)}`;
  }
  window.linkWhatsApp = linkWhatsApp; // disponible para otras páginas

  /* ---------- 2. Medición: evento de "lead" en Meta Pixel y GA4 ---------- */
  function registrarLead(etiqueta) {
    try {
      if (typeof window.fbq === 'function') window.fbq('track', 'Contact', { content_name: etiqueta });
      if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { method: 'whatsapp', lead_source: etiqueta });
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'generate_lead', lead_source: etiqueta }); // para Google Tag Manager
    } catch (e) { /* la medición nunca debe romper el sitio */ }
  }
  window.registrarLead = registrarLead;

  /* ---------- 3. Botones de WhatsApp ----------
     Cualquier <a data-wa="mensaje opcional" data-wa-label="dónde está"> se convierte
     en botón de WhatsApp. data-wa-numero="549..." usa otro número. */
  $$('[data-wa]').forEach((a) => {
    const numero = a.hasAttribute('data-wa-numero') ? a.getAttribute('data-wa-numero') : undefined;
    a.href = linkWhatsApp(a.getAttribute('data-wa'), numero);
    a.target = '_blank';
    a.rel = 'noopener';
    a.addEventListener('click', () => registrarLead(a.dataset.waLabel || 'WhatsApp'));
  });

  /* ---------- 4. Barra superior y menú de celular ---------- */
  const navbar = $('#navbar');
  if (navbar) {
    const alScroll = () => navbar.classList.toggle('is-scrolled', window.scrollY > 20);
    alScroll();
    window.addEventListener('scroll', alScroll, { passive: true });

    const btn = $('#menu-btn');
    const menu = $('#menu-movil');
    if (btn && menu) {
      const cerrar = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); navbar.classList.remove('menu-open'); };
      btn.addEventListener('click', () => {
        const abrir = menu.hidden;
        menu.hidden = !abrir;
        btn.setAttribute('aria-expanded', String(abrir));
        navbar.classList.toggle('menu-open', abrir);
      });
      $$('a', menu).forEach((a) => a.addEventListener('click', cerrar));
    }
  }

  /* ---------- 5. Animaciones al hacer scroll ---------- */
  const reveals = $$('.reveal');
  const enIframe = window.self !== window.top; // vista previa dentro de propuesta.html
  if ('IntersectionObserver' in window && !enIframe) {
    const io = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- 6. Contadores animados ---------- */
  const contadores = $$('[data-count]');
  if (contadores.length && 'IntersectionObserver' in window && !enIframe) {
    const animar = (el) => {
      const fin = Number(el.dataset.count);
      const dur = 1400;
      const t0 = performance.now();
      const paso = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3))).toLocaleString('es-AR');
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    };
    const io2 = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => { if (e.isIntersecting) { animar(e.target); io2.unobserve(e.target); } });
    }, { threshold: 0.5 });
    // el HTML trae el número final (por si no hay JS); acá se pone en 0 para animarlo
    contadores.forEach((el) => { el.textContent = '0'; io2.observe(el); });
  }

  /* ---------- 7. Galería con lightbox ---------- */
  const lb = $('#lightbox');
  if (lb) {
    const img = $('img', lb);
    let ultimoFoco = null;
    const cerrar = () => { lb.hidden = true; img.src = ''; document.body.style.overflow = ''; if (ultimoFoco) ultimoFoco.focus(); };
    $$('.gallery-item').forEach((b) => b.addEventListener('click', () => {
      ultimoFoco = b;
      img.src = b.dataset.full;
      img.alt = $('img', b).alt;
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      $('.lightbox-close', lb).focus();
    }));
    lb.addEventListener('click', (e) => { if (e.target !== img) cerrar(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lb.hidden) cerrar(); });
  }

  /* ---------- 8. Preguntas frecuentes: una abierta a la vez ---------- */
  $$('.faq-item').forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) $$('.faq-item').forEach((o) => { if (o !== d) o.open = false; });
  }));

  /* ---------- 9. Formulario de contacto → WhatsApp ---------- */
  const form = $('#form-contacto');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const error = $('#form-error');
      if (!d.nombre.trim() || !d.telefono.trim() || !d.zona || !d.servicio) {
        error.classList.remove('hidden');
        return;
      }
      error.classList.add('hidden');
      let msg = `Hola Palser, soy ${d.nombre.trim()}. Quiero una cotización.\n` +
        `• Servicio: ${d.servicio}\n• Zona: ${d.zona}\n• Teléfono: ${d.telefono.trim()}`;
      if (d.mensaje.trim()) msg += `\n• Consulta: ${d.mensaje.trim()}`;
      registrarLead('Formulario');
      const url = linkWhatsApp(msg);
      const respaldo = $('#form-wa');
      if (respaldo) { respaldo.href = url; respaldo.classList.remove('hidden'); }
      try { window.open(url, '_blank', 'noopener'); } catch (err) { /* queda el botón de respaldo */ }
    });
  }
})();
