/* =====================================================================
   Palser Seguridad — JavaScript del sitio (agente 4: navegación y detalles)
   Lo usan index.html, propuesta.html, presupuesto.html y 404.html.
   Cada parte se activa solo si el elemento existe en la página.
   ---------------------------------------------------------------------
   Los datos (WhatsApp, etc.) están en assets/js/config.js.
   WhatsApp, UTM y medición están en assets/js/analytics.js
   (window.linkWhatsApp / window.registrarLead / window.activarBotonesWA).

   Expone:
     window.PALSER_GAMA_BAJA  true si es celular de gama baja / ahorro de datos / reduced-motion
     window.PALSER_LENIS      instancia de Lenis (cuando carga; si no, undefined)
     window.PALSER_GSAP       true cuando GSAP + ScrollTrigger están listos
     evento document 'palser:gsap-listo'
   ===================================================================== */
(function () {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const C = window.PALSER_CONFIG || {};
  const html = document.documentElement;

  /* ---------- 0. Capacidades del dispositivo ---------- */
  const mm = (q) => (window.matchMedia ? window.matchMedia(q).matches : false);
  const reducido = mm('(prefers-reduced-motion: reduce)');
  const conexion = navigator.connection || {};
  const gamaBaja = !!(
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    conexion.saveData
  );
  const enIframe = window.self !== window.top; // vista previa dentro de propuesta.html
  const efectos = !reducido && !gamaBaja && !enIframe;
  window.PALSER_GAMA_BAJA = gamaBaja || reducido;
  if (efectos) html.classList.add('dx-fx');
  else html.classList.add('dx-lite');

  /** Alto de la navbar para compensar los saltos a #anclas.
      (La barra de alerta se esconde sola al bajar de 80 px, así que no se suma.) */
  const altoArriba = () => {
    const nav = $('#navbar');
    return (nav ? nav.offsetHeight : 0) + 12;
  };

  /* ---------- 1. Navbar: sólida al scrollear ---------- */
  const navbar = $('#navbar');
  if (navbar) {
    const alScroll = () => navbar.classList.toggle('is-scrolled', window.scrollY > 20);
    alScroll();
    window.addEventListener('scroll', alScroll, { passive: true });
  }

  /* ---------- 2. Menú de celular (pantalla completa) ---------- */
  const menuBtn = $('#menu-btn');
  const menu = $('#menu-movil');
  let menuAbierto = false;
  const abrirMenu = (abrir) => {
    if (!menuBtn || !menu || abrir === menuAbierto) return;
    menuAbierto = abrir;
    menu.hidden = !abrir;
    menuBtn.setAttribute('aria-expanded', String(abrir));
    menuBtn.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
    if (navbar) navbar.classList.toggle('menu-open', abrir);
    html.classList.toggle('dx-menu-abierto', abrir);
    if (window.PALSER_LENIS) abrir ? window.PALSER_LENIS.stop() : window.PALSER_LENIS.start();
    if (abrir) { const a = $('a', menu); if (a) a.focus({ preventScroll: true }); }
  };
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', () => abrirMenu(!menuAbierto));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => abrirMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (!menuAbierto) return;
      if (e.key === 'Escape') { abrirMenu(false); menuBtn.focus(); return; }
      if (e.key === 'Tab') { // el foco queda dentro del menú (+ el botón de cerrar)
        const focos = [menuBtn].concat($$('a, button', menu));
        const i = focos.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); focos[focos.length - 1].focus(); }
        else if (!e.shiftKey && i === focos.length - 1) { e.preventDefault(); focos[0].focus(); }
      }
    });
    // si se agranda la pantalla a escritorio con el menú abierto, se cierra
    const mqEscritorio = window.matchMedia ? window.matchMedia('(min-width: 1024px)') : null;
    if (mqEscritorio && mqEscritorio.addEventListener) mqEscritorio.addEventListener('change', (e) => { if (e.matches) abrirMenu(false); });
  }

  /* ---------- 3. Link activo según la sección visible ---------- */
  const linksNav = $$('.dx-nav-link, .dx-menu-lista a');
  if (linksNav.length && 'IntersectionObserver' in window) {
    const ids = Array.from(new Set(linksNav.map((a) => a.getAttribute('href')).filter((h) => h && h.length > 1 && h[0] === '#')));
    const secciones = ids.map((h) => document.getElementById(h.slice(1))).filter(Boolean);
    const marcar = (id) => linksNav.forEach((a) => {
      const activo = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-active', activo);
      if (activo) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    const visibles = new Map();
    const ioNav = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => visibles.set(e.target.id, e.isIntersecting));
      // la primera sección (en orden del documento) que cruza la franja central
      const activa = secciones.find((s) => visibles.get(s.id));
      marcar(activa ? activa.id : '');
    }, { rootMargin: '-40% 0px -55% 0px' });
    secciones.forEach((s) => ioNav.observe(s));
  }

  /* ---------- 4. Animaciones al hacer scroll (fallback sin GSAP) ---------- */
  const reveals = $$('.reveal');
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

  /* ---------- 5. Contadores animados ---------- */
  const contadores = $$('[data-count]');
  if (contadores.length && 'IntersectionObserver' in window && !enIframe && !reducido) {
    const formato = (n) => Math.round(n).toLocaleString('es-AR');
    const animar = (el) => {
      const fin = Number(el.dataset.count);
      if (window.gsap) { // con GSAP: misma curva pero sincronizada con su ticker
        const o = { v: 0 };
        window.gsap.to(o, { v: fin, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = formato(o.v); } });
        return;
      }
      const dur = 1400;
      const t0 = performance.now();
      const paso = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        el.textContent = formato(fin * (1 - Math.pow(1 - k, 3)));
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

  /* ---------- 6. Preguntas frecuentes: una abierta a la vez ---------- */
  $$('.faq-item').forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) $$('.faq-item').forEach((o) => { if (o !== d) o.open = false; });
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }));

  /* ---------- 7. Formulario de contacto → WhatsApp ---------- */
  const form = $('#form-contacto');
  if (form) {
    const error = $('#form-error');
    const ok = $('#form-ok');
    const okPlantilla = ok ? ok.innerHTML : '';
    // Reglas de cada campo obligatorio: devuelve el texto del error o '' si está bien
    const reglas = {
      nombre: (v) => (v.length < 2 ? 'Escribí tu nombre.' : ''),
      telefono: (v) => (v.replace(/\D/g, '').length < 8 ? 'Revisá el teléfono: tiene que tener al menos 8 números (ej.: 11 1234-5678).' : ''),
      zona: (v) => (!v ? 'Elegí tu zona o localidad.' : ''),
      servicio: (v) => (!v ? 'Elegí qué servicio necesitás.' : ''),
    };
    const validarCampo = (campo) => {
      const regla = reglas[campo.name];
      if (!regla) return '';
      const msg = regla(String(campo.value || '').trim());
      campo.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (error) campo.setAttribute('aria-describedby', 'form-error');
      return msg;
    };
    // Si el campo ya estaba marcado con error, se revisa de nuevo mientras la persona corrige
    form.addEventListener('input', (e) => {
      if (e.target.getAttribute('aria-invalid') === 'true') validarCampo(e.target);
    });
    form.addEventListener('change', (e) => {
      if (e.target.getAttribute('aria-invalid') === 'true') validarCampo(e.target);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const campos = Object.keys(reglas).map((n) => form.elements[n]).filter(Boolean);
      const errores = campos.map((c) => [c, validarCampo(c)]).filter((x) => x[1]);
      if (errores.length) {
        if (ok) ok.classList.add('hidden');
        if (error) {
          const nombres = { nombre: 'nombre', telefono: 'teléfono', zona: 'zona', servicio: 'servicio' };
          const lista = errores.map((x) => nombres[x[0].name]);
          error.textContent = errores.length === 1 ? errores[0][1]
            : 'Completá: ' + lista.slice(0, -1).join(', ') + ' y ' + lista[lista.length - 1] + '.';
          error.classList.remove('hidden');
        }
        errores[0][0].focus();
        return;
      }
      if (error) error.classList.add('hidden');
      const d = Object.fromEntries(new FormData(form));
      const txt = (k) => String(d[k] || '').trim();
      let msg = `Hola Palser, soy ${txt('nombre')}. Quiero una cotización.\n` +
        `• Servicio: ${txt('servicio')}\n• Zona: ${txt('zona')}\n• Teléfono: ${txt('telefono')}`;
      if (txt('mensaje')) msg += `\n• Consulta: ${txt('mensaje')}`;
      if (window.registrarLead) window.registrarLead('Formulario');
      const url = window.linkWhatsApp ? window.linkWhatsApp(msg) : 'https://wa.me/' + (C.whatsapp || '') + '?text=' + encodeURIComponent(msg);
      const respaldo = $('#form-wa');
      if (respaldo) { respaldo.href = url; respaldo.classList.remove('hidden'); }
      if (ok) {
        const nombre = txt('nombre').split(' ')[0].replace(/[<>&"]/g, '');
        ok.innerHTML = okPlantilla.replace('{nombre}', nombre);
        ok.classList.remove('hidden');
        ok.focus({ preventScroll: true });
      }
      try { window.open(url, '_blank', 'noopener'); } catch (err) { /* queda el botón de respaldo */ }
    });
  }

  /* ---------- 8. Barra de progreso de lectura ---------- */
  const barra = $('.dx-progreso-barra');
  if (barra) {
    let pendiente = false;
    const pintar = () => {
      pendiente = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const k = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      barra.style.transform = 'scaleX(' + k.toFixed(4) + ')';
    };
    const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir, { passive: true });
    pintar();
  }

  /* ---------- 9. WhatsApp flotante + globo (una vez por sesión, a los 5 s) ---------- */
  const wa = $('#dx-wa');
  const mqCelu = window.matchMedia ? window.matchMedia('(max-width: 639.98px)') : null;
  let alAparecerWA = null; // si el globo tocaba mientras el botón esperaba, se muestra al aparecer
  if (wa) {
    const revisarWA = () => {
      const espera = window.scrollY < 400;
      wa.classList.toggle('dx-wa--espera', espera);
      if (!espera && alAparecerWA) { const f = alAparecerWA; alAparecerWA = null; setTimeout(f, 700); }
    };
    revisarWA();
    window.addEventListener('scroll', revisarWA, { passive: true });
  }
  const waEsperando = () => !!(wa && mqCelu && mqCelu.matches && wa.classList.contains('dx-wa--espera'));
  const globo = $('#dx-wa-globo');
  if (globo) {
    const CLAVE = 'palser_wa_globo';
    let visto = false;
    try { visto = sessionStorage.getItem(CLAVE) === '1'; } catch (e) { /* sin storage: se muestra igual */ }
    let timerOcultar = 0;
    const ocultar = () => {
      clearTimeout(timerOcultar);
      globo.classList.remove('is-on');
      setTimeout(() => { globo.hidden = true; }, 300);
    };
    const mostrar = () => {
      if (menuAbierto) return;
      if (waEsperando()) { alAparecerWA = mostrar; return; }
      try { sessionStorage.setItem(CLAVE, '1'); } catch (e) { /* nada */ }
      globo.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => globo.classList.add('is-on')));
      timerOcultar = setTimeout(ocultar, 14000); // se va solo para no molestar
    };
    const x = $('.dx-wa-globo-x', globo);
    if (x) x.addEventListener('click', ocultar);
    $$('a', globo).forEach((a) => a.addEventListener('click', ocultar));
    globo.addEventListener('keydown', (e) => { if (e.key === 'Escape') ocultar(); });
    if (!visto) {
      // si está la intro, los 5 s cuentan desde que termina
      const programar = () => setTimeout(mostrar, 5000);
      if (html.classList.contains('intro-on') && !window.PALSER_INTRO_FIN) {
        let listo = false;
        const una = () => { if (!listo) { listo = true; programar(); } };
        document.addEventListener('palser:intro-fin', una, { once: true });
        setTimeout(una, 9000); // por si la intro nunca avisa
      } else {
        programar();
      }
    }
  }

  /* ---------- 10. Cursor personalizado (solo escritorio con mouse) ---------- */
  const cursor = $('.dx-cursor');
  if (cursor && efectos && mm('(hover: hover) and (pointer: fine)')) {
    const punto = $('.dx-cursor-punto', cursor);
    const anillo = $('.dx-cursor-anillo', cursor);
    const CAMPOS = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="submit"]):not([type="button"]):not([type="color"]), textarea, select, [contenteditable=""], [contenteditable="true"], iframe';
    const INTERACTIVOS = 'a, button, summary, label, [role="button"], [data-cursor], input[type="checkbox"], input[type="radio"], input[type="range"], input[type="submit"]';
    let mx = -100, my = -100, ax = -100, ay = -100, corriendo = false;
    html.classList.add('dx-cursor-on');
    const bucle = () => {
      ax += (mx - ax) * 0.18;
      ay += (my - ay) * 0.18;
      anillo.style.transform = 'translate3d(' + ax.toFixed(1) + 'px,' + ay.toFixed(1) + 'px,0)';
      if (Math.abs(mx - ax) > 0.1 || Math.abs(my - ay) > 0.1) requestAnimationFrame(bucle);
      else corriendo = false;
    };
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      punto.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      cursor.classList.add('is-on');
      if (!corriendo) { corriendo = true; requestAnimationFrame(bucle); }
    }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      const t = e.target instanceof Element ? e.target : null;
      if (!t) return;
      cursor.classList.toggle('is-texto', !!t.closest(CAMPOS));
      cursor.classList.toggle('is-hover', !!t.closest(INTERACTIVOS));
    }, { passive: true });
    document.addEventListener('pointerdown', () => cursor.classList.add('is-click'), { passive: true });
    document.addEventListener('pointerup', () => cursor.classList.remove('is-click'), { passive: true });
    document.documentElement.addEventListener('mouseleave', () => cursor.classList.remove('is-on'));
    window.addEventListener('blur', () => cursor.classList.remove('is-on'));
  }

  /* ---------- 11. Scroll suave a #anclas respetando la navbar ---------- */
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
    if (!a || a.classList.contains('skip-link') || a.hasAttribute('data-no-scroll')) return;
    const hash = a.getAttribute('href');
    const lenis = window.PALSER_LENIS;
    if (hash === '#' || hash === '#top' || hash === '#inicio' && !document.getElementById('inicio')) {
      e.preventDefault();
      if (lenis) lenis.scrollTo(0, { duration: 1.2 });
      else window.scrollTo({ top: 0, behavior: reducido ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
      return;
    }
    let destino = null;
    try { destino = document.querySelector(hash); } catch (err) { return; }
    if (!destino) return;
    e.preventDefault();
    const top = destino.getBoundingClientRect().top + window.scrollY - altoArriba();
    if (lenis) lenis.scrollTo(top, { duration: 1.2 });
    else window.scrollTo({ top, behavior: reducido ? 'auto' : 'smooth' });
    if (history.pushState) history.pushState(null, '', hash);
    // accesibilidad: el foco va a la sección destino (sin mover el scroll)
    if (!destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1');
    destino.focus({ preventScroll: true });
  });

  /* ---------- 12. Lenis + GSAP + ScrollTrigger (diferidos, nunca en el camino crítico) ---------- */
  if (!efectos || !document.body || !$('#navbar.dx-nav')) {
    // sin efectos (o en propuesta/presupuesto): GSAP no carga; todo queda visible con .reveal
    return;
  }
  const base = (() => { // ruta de assets/ relativa a este script (sirve también en 404.html)
    const s = document.currentScript || $('script[src*="assets/js/main.js"]');
    const src = s ? s.getAttribute('src') : 'assets/js/main.js';
    return src.replace(/js\/main\.js.*$/, '');
  })();
  const cargarScript = (src) => new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = src; s.async = false;
    s.onload = ok; s.onerror = () => mal(new Error('No cargó ' + src));
    document.head.appendChild(s);
  });
  const cargarCSS = (href) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href;
    document.head.appendChild(l);
  };

  function iniciarAnimaciones() {
    const gsap = window.gsap;
    const ST = window.ScrollTrigger;
    if (!gsap || !ST) return;
    gsap.registerPlugin(ST);

    // --- Lenis ---
    if (window.Lenis && !window.PALSER_LENIS) {
      const lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, anchors: false });
      window.PALSER_LENIS = lenis;
      window.lenis = lenis; // alias que usan galeria.js y cotizador.js (modales)
      lenis.on('scroll', ST.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      if (menuAbierto) lenis.stop();
      // si la intro todavía corre, no scrollear por detrás
      if (html.classList.contains('intro-on') && !window.PALSER_INTRO_FIN) {
        lenis.stop();
        document.addEventListener('palser:intro-fin', () => { if (!menuAbierto) lenis.start(); ST.refresh(); }, { once: true });
      }
    }

    // Solo se animan elementos que todavía están DEBAJO de la pantalla
    // (así nada visible "parpadea" cuando GSAP llega tarde).
    const debajo = (el) => el.getBoundingClientRect().top > window.innerHeight * 0.92;

    // --- Títulos de sección que suben (palabra por palabra si es solo texto) ---
    $$('.section-title').forEach((t) => {
      if (!debajo(t) || t.dataset.dxAnim) return;
      t.dataset.dxAnim = '1';
      const soloTexto = t.children.length === 0 && t.textContent.trim().length > 0;
      if (soloTexto) {
        const palabras = t.textContent.trim().split(/\s+/);
        t.setAttribute('aria-label', t.textContent.trim());
        t.innerHTML = palabras.map((p) => '<span class="dx-palabra" aria-hidden="true"><span>' + p.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])) + '</span></span>').join(' ');
        gsap.from($$('.dx-palabra > span', t), {
          yPercent: 110, duration: 0.9, ease: 'power4.out', stagger: 0.06,
          scrollTrigger: { trigger: t, start: 'top 88%', once: true },
        });
      } else {
        gsap.from(t, { y: 40, autoAlpha: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: t, start: 'top 88%', once: true } });
      }
    });

    // --- Fotos reveladas con máscara: [data-anim="mascara"] ---
    $$('[data-anim="mascara"]').forEach((el) => {
      if (!debajo(el) || el.dataset.dxAnim) return;
      el.dataset.dxAnim = '1';
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
      tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power4.inOut', clearProps: 'clipPath' });
      const img = el.matches('img') ? null : $('img, video', el);
      if (img) tl.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.4, ease: 'power3.out', clearProps: 'transform' }, 0);
    });

    // recalcular cuando cambia el alto de la página (fotos, galería, etc.)
    window.addEventListener('load', () => ST.refresh());
    document.addEventListener('palser:intro-fin', () => ST.refresh());
    if ('ResizeObserver' in window) {
      let t = 0;
      new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => ST.refresh(), 200); }).observe(document.body);
    }

    window.PALSER_GSAP = true;
    document.dispatchEvent(new Event('palser:gsap-listo'));
  }

  const cargarAnimaciones = () => {
    cargarCSS(base + 'vendor/lenis.css');
    Promise.all([
      cargarScript(base + 'vendor/lenis.min.js'),
      cargarScript(base + 'vendor/gsap.min.js'),
      cargarScript(base + 'vendor/ScrollTrigger.min.js'),
    ]).then(iniciarAnimaciones).catch(() => { /* sin GSAP el sitio funciona igual */ });
  };
  const enReposo = (fn) => ('requestIdleCallback' in window ? window.requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 600));
  if (document.readyState === 'complete') enReposo(cargarAnimaciones);
  else window.addEventListener('load', () => enReposo(cargarAnimaciones), { once: true });
})();
