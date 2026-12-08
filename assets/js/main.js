/* =====================================================================
   Palser Seguridad — JavaScript del sitio
   Lo usan index.html, propuesta.html y presupuesto.html.
   Cada parte se activa solo si el elemento existe en la página.
   ===================================================================== */

/* Los datos (WhatsApp, etc.) están en assets/js/config.js.
   WhatsApp, UTM y medición están en assets/js/analytics.js (window.linkWhatsApp / window.registrarLead). */

(function () {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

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
      window.registrarLead('Formulario');
      const url = window.linkWhatsApp(msg);
      const respaldo = $('#form-wa');
      if (respaldo) { respaldo.href = url; respaldo.classList.remove('hidden'); }
      try { window.open(url, '_blank', 'noopener'); } catch (err) { /* queda el botón de respaldo */ }
    });
  }
})();
