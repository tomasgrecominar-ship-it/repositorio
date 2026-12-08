/* =====================================================================
   Palser Seguridad — PROPUESTA (diapositivas) y PRESUPUESTO
   Dueño: AGENTE 5. Un solo archivo para las dos páginas: cada parte
   se activa solo si encuentra sus elementos.
   ===================================================================== */
(function () {
  'use strict';
  const C = window.PALSER_CONFIG || {};
  const html = document.documentElement;
  const reducido = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gamaBaja = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.connection && navigator.connection.saveData);

  /* ===================================================================
     PROPUESTA
     =================================================================== */
  function iniciarPropuesta() {
    const deck = document.getElementById('pp-deck');
    if (!deck) return;
    const slides = Array.from(deck.querySelectorAll('.pp-slide'));
    if (!slides.length) return;
    html.classList.add('pp-anim');
    if (gamaBaja) html.classList.add('pp-lite');

    /* ---------- Fecha, autor y año ---------- */
    const hoy = new Date();
    const mes = hoy.toLocaleDateString('es-AR', { month: 'long' });
    const fecha = document.getElementById('pp-fecha');
    if (fecha) fecha.textContent = mes.charAt(0).toUpperCase() + mes.slice(1) + ' ' + hoy.getFullYear();
    const anio = document.getElementById('pp-anio');
    if (anio) anio.textContent = String(hoy.getFullYear());
    const autor = document.getElementById('pp-autor');
    if (autor) {
      const s = autor.querySelector('strong');
      autor.hidden = !(s && s.textContent.trim());
    }
    document.querySelectorAll('[data-anios]').forEach((el) => { if (C.experienciaAnios) el.textContent = C.experienciaAnios; });

    /* ---------- Retraso escalonado de las animaciones de cada slide ---------- */
    slides.forEach((s) => s.querySelectorAll('.pp-a').forEach((el, i) => el.style.setProperty('--d', Math.min(i, 10))));

    /* ---------- Puntos, contador y botones ---------- */
    const total = slides.length;
    const elTotal = document.getElementById('pp-total');
    const elActual = document.getElementById('pp-actual');
    const barra = document.getElementById('pp-bar');
    if (elTotal) elTotal.textContent = total;

    const dotsNav = document.getElementById('pp-dots');
    const dots = [];
    if (dotsNav) {
      slides.forEach((s, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pp-dot';
        const t = s.dataset.titulo || ('Diapositiva ' + (i + 1));
        b.setAttribute('aria-label', `Ir a la diapositiva ${i + 1}: ${t}`);
        const lab = document.createElement('span');
        lab.className = 'pp-dot-label';
        lab.setAttribute('aria-hidden', 'true');
        lab.textContent = `${i + 1}. ${t}`;
        b.appendChild(lab);
        b.addEventListener('click', () => ir(i));
        dotsNav.appendChild(b);
        dots.push(b);
      });
    }

    const nav = document.createElement('div');
    nav.className = 'pp-nav';
    nav.innerHTML =
      '<button type="button" class="pp-up" aria-label="Diapositiva anterior"><svg class="ico" aria-hidden="true"><use href="assets/icons.svg#chevron-down"/></svg></button>' +
      '<button type="button" class="pp-down" aria-label="Diapositiva siguiente"><svg class="ico" aria-hidden="true"><use href="assets/icons.svg#chevron-down"/></svg></button>';
    document.body.appendChild(nav);
    const btnUp = nav.querySelector('.pp-up');
    const btnDown = nav.querySelector('.pp-down');
    btnUp.addEventListener('click', () => paso(-1));
    btnDown.addEventListener('click', () => paso(1));

    /* ---------- Diapositiva actual ---------- */
    let actual = -1;
    let introLista = !html.classList.contains('intro-on') || window.PALSER_INTRO_FIN === true;

    function calcularActual() {
      const ref = window.innerHeight * 0.45;
      let idx = 0;
      for (let i = 0; i < slides.length; i++) {
        if (slides[i].getBoundingClientRect().top <= ref) idx = i;
      }
      return idx;
    }
    function marcar() {
      const i = calcularActual();
      if (i === actual) return;
      actual = i;
      slides.forEach((s, k) => {
        const on = k === i && introLista;
        s.classList.toggle('is-on', on);
        if (on) s.classList.add('is-visto');
      });
      dots.forEach((d, k) => { if (k === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
      if (elActual) elActual.textContent = i + 1;
      if (barra) barra.style.width = ((i + 1) / total * 100) + '%';
      btnUp.disabled = i === 0;
      btnDown.disabled = i === total - 1;
      if (history.replaceState && slides[i].id) {
        try { history.replaceState(null, '', '#' + slides[i].id); } catch (e) { /* nada */ }
      }
    }
    let pendiente = false;
    window.addEventListener('scroll', () => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => { pendiente = false; marcar(); });
    }, { passive: true });
    window.addEventListener('resize', () => { actual = -1; marcar(); });

    function ir(i) {
      const k = Math.max(0, Math.min(total - 1, i));
      slides[k].scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
    }
    // Avanza/retrocede. Si la diapositiva actual es más alta que la pantalla (celular),
    // primero recorre su contenido para no saltear nada.
    function paso(dir) {
      const i = calcularActual();
      const r = slides[i].getBoundingClientRect();
      const vh = window.innerHeight;
      const comportamiento = reducido ? 'auto' : 'smooth';
      if (dir > 0 && r.bottom > vh + 8) {
        window.scrollBy({ top: Math.min(vh * 0.85, r.bottom - vh), behavior: comportamiento });
        return;
      }
      if (dir < 0 && r.top < -8) {
        window.scrollBy({ top: Math.max(-vh * 0.85, r.top), behavior: comportamiento });
        return;
      }
      ir(i + dir);
    }

    /* ---------- Teclado: ↑ ↓ PageUp PageDown espacio Inicio Fin ---------- */
    document.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target;
      const tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      // Espacio sobre un botón o link: que haga su acción normal
      const interactivo = t && t.closest && t.closest('a, button, [role="button"], summary');
      let dir = 0;
      switch (e.key) {
        case 'ArrowDown': case 'PageDown': dir = 1; break;
        case 'ArrowUp': case 'PageUp': dir = -1; break;
        case ' ': case 'Spacebar':
          if (interactivo) return;
          dir = e.shiftKey ? -1 : 1; break;
        case 'Home': e.preventDefault(); ir(0); return;
        case 'End': e.preventDefault(); ir(total - 1); return;
        default: return;
      }
      e.preventDefault();
      paso(dir);
    });

    /* ---------- Arranque (espera la intro si está corriendo) ---------- */
    function soltar() {
      if (introLista) return;
      introLista = true;
      actual = -1;
      marcar();
    }
    if ((C.intro && C.intro.activa === false)) introLista = true;
    if (!introLista) {
      document.addEventListener('palser:intro-fin', soltar);
      // Si intro.js saca la clase intro-on, también arrancamos
      if ('MutationObserver' in window) {
        const mo = new MutationObserver(() => { if (!html.classList.contains('intro-on')) { mo.disconnect(); soltar(); } });
        mo.observe(html, { attributes: true, attributeFilter: ['class'] });
      }
      // Si intro.js no existe o falla, no esperamos
      const sIntro = document.querySelector('script[src*="intro.js"]');
      if (sIntro) sIntro.addEventListener('error', soltar);
      else soltar();
      // Último recurso: duración de la intro + margen
      setTimeout(soltar, ((C.intro && C.intro.duracionMs) || 2600) + 2500);
    }
    marcar();

    /* ---------- Antes / Después (selector en celular) ---------- */
    const vs = document.getElementById('pp-vs');
    const segBtns = document.querySelectorAll('.pp-seg-btn');
    segBtns.forEach((b) => b.addEventListener('click', () => {
      if (vs) vs.dataset.ver = b.dataset.vs;
      segBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));

    /* ---------- Iframes del sitio escalados dentro de los dispositivos ---------- */
    const marcos = Array.from(document.querySelectorAll('.pp-frame'));
    function escalar() {
      marcos.forEach((m) => {
        const f = m.querySelector('iframe');
        const w = Number(m.dataset.w) || 1280;
        if (f && m.clientWidth) f.style.transform = `scale(${m.clientWidth / w})`;
      });
    }
    escalar();
    // Los iframes (el sitio completo) se cargan recién cuando la diapositiva se acerca a la pantalla:
    // así la portada de la propuesta carga rápido.
    const iframes = Array.from(document.querySelectorAll('iframe[data-src]'));
    const cargarIframe = (f) => { if (!f.src) f.src = f.dataset.src; };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { cargarIframe(e.target); io.unobserve(e.target); }
      }), { rootMargin: '300px 0px' });
      iframes.forEach((f) => io.observe(f));
    } else {
      iframes.forEach(cargarIframe);
    }
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(escalar);
      marcos.forEach((m) => ro.observe(m));
    } else {
      window.addEventListener('resize', escalar);
    }

    /* ---------- Fotos de los anuncios (de config). Si no cargan, queda el gradiente ---------- */
    const fotos = Array.isArray(C.fotos) ? C.fotos : [];
    const cache = {};
    function cargarFoto(el) {
      const f = fotos.find((x) => x.id === el.dataset.foto);
      if (!f || !f.archivo) return;
      const src = `public/fotos/web/${f.archivo}-600.webp`;
      const aplicar = () => { el.style.backgroundImage = `url("${src}")`; el.classList.add('ok'); };
      if (cache[src] === true) { aplicar(); return; }
      if (cache[src] === false) return;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { cache[src] = true; document.querySelectorAll(`.pp-ad-photo[data-foto="${el.dataset.foto}"]`).forEach((x) => { x.style.backgroundImage = `url("${src}")`; x.classList.add('ok'); }); };
      img.onerror = () => { cache[src] = false; };
      cache[src] = 'cargando';
      img.src = src;
    }
    const fotosAds = document.querySelectorAll('.pp-ad-photo[data-foto]');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entradas) => {
        entradas.forEach((en) => { if (en.isIntersecting) { cargarFoto(en.target); io.unobserve(en.target); } });
      }, { rootMargin: '600px 0px' });
      fotosAds.forEach((el) => io.observe(el));
    } else {
      fotosAds.forEach(cargarFoto);
    }

    /* ---------- Reloj de los visores de cámara ---------- */
    const relojes = document.querySelectorAll('[data-reloj]');
    if (relojes.length) {
      const tic = () => {
        const d = new Date();
        const t = [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
        relojes.forEach((r) => { r.textContent = t; });
      };
      tic();
      if (!reducido) setInterval(tic, 1000);
    }

    /* ---------- Botón "Aprobar propuesta": si analytics.js no está, link directo ---------- */
    // data-wa-numero="" = SIN destinatario fijo (WhatsApp deja elegir contacto). Nunca debe ir
    // al número de Palser, así que armamos el link acá aunque analytics.js ya lo haya activado.
    document.querySelectorAll('a[data-wa][data-wa-numero]').forEach((a) => {
      const num = (a.getAttribute('data-wa-numero') || '').replace(/\D/g, '');
      a.href = `https://wa.me/${num}?text=${encodeURIComponent(a.getAttribute('data-wa'))}`;
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* ===================================================================
     PRESUPUESTO
     =================================================================== */
  function iniciarPresupuesto() {
    const hoja = document.getElementById('pz-sheet');
    if (!hoja || typeof PRESUPUESTO === 'undefined') return;
    /* global PRESUPUESTO */
    const P = PRESUPUESTO;
    const paquetes = P.paquetes || {};
    const ars = (n) => 'ARS ' + Math.round(Number(n) || 0).toLocaleString('es-AR');
    const fecha = (d) => d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });

    // Encabezado
    const hoy = new Date();
    const vence = new Date(hoy);
    vence.setDate(hoy.getDate() + (Number(P.validezDias) || 0));
    const campos = {
      numero: P.numero, fecha: fecha(hoy), responsable: P.responsable, contacto: P.contacto,
      validez: `${P.validezDias} días (hasta el ${fecha(vence)})`,
      'validez-corta': `${P.validezDias} días`, inversion: P.inversionSugerida,
    };
    document.querySelectorAll('[data-campo]').forEach((el) => {
      const v = campos[el.dataset.campo];
      if (v === undefined || v === null) return;
      // Responsable o contacto vacíos: se oculta ese dato
      if (v === '') { if (el.parentElement) el.parentElement.hidden = true; return; }
      el.textContent = v;
    });
    document.title = `Presupuesto N° ${P.numero} · Palser Seguridad`;

    // Tarjetas
    document.querySelectorAll('.pz-plan[data-paquete]').forEach((card) => {
      const p = paquetes[card.dataset.paquete];
      if (!p) return;
      const dev = card.querySelector('[data-precio="desarrollo"]');
      const ab = card.querySelector('[data-precio="abono"]');
      const abLab = card.querySelector('[data-precio-lab="abono"]');
      if (dev) dev.textContent = ars(p.desarrollo);
      if (ab) {
        if (p.abono > 0) { ab.textContent = `${ars(p.abono)} / mes`; }
        else { ab.textContent = 'Sin abono mensual'; if (abLab) abLab.textContent = 'solo el pago único'; }
      }
      const pl = card.querySelector('[data-plazo]');
      if (pl) pl.textContent = p.plazo;
    });
    document.querySelectorAll('[data-plazo-de]').forEach((el) => {
      const p = paquetes[el.dataset.plazoDe];
      if (p) el.textContent = p.plazo;
    });
    // Tabla
    document.querySelectorAll('[data-tabla]').forEach((el) => {
      const [k, campo] = el.dataset.tabla.split('.');
      const p = paquetes[k];
      if (!p) return;
      const v = p[campo];
      el.textContent = campo === 'abono' ? (v > 0 ? `${ars(v)} / mes` : 'Sin abono') : ars(v);
    });

    // Selector "Pago único / Mensual": cambia qué precio se destaca (los dos siguen visibles)
    const toggle = document.getElementById('pz-toggle');
    const radios = toggle ? Array.from(toggle.querySelectorAll('[role="radio"]')) : [];
    function aplicarModo(modo) {
      hoja.dataset.modo = modo;
      radios.forEach((r) => {
        const on = r.dataset.modo === modo;
        r.setAttribute('aria-checked', String(on));
        r.tabIndex = on ? 0 : -1;
      });
      document.querySelectorAll('.pz-plan').forEach((card) => {
        const dev = card.querySelector('.pz-price-dev');
        const mes = card.querySelector('.pz-price-mes');
        if (!dev || !mes) return;
        const mainEl = modo === 'mensual' ? mes : dev;
        const secEl = modo === 'mensual' ? dev : mes;
        mainEl.classList.add('is-main'); mainEl.classList.remove('is-sec');
        secEl.classList.add('is-sec'); secEl.classList.remove('is-main');
      });
    }
    radios.forEach((r, i) => {
      r.addEventListener('click', () => aplicarModo(r.dataset.modo));
      r.addEventListener('keydown', (e) => {
        let j = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % radios.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + radios.length) % radios.length;
        if (j < 0) return;
        e.preventDefault();
        aplicarModo(radios[j].dataset.modo);
        radios[j].focus();
      });
    });
    aplicarModo('unico');

    // Descargar PDF = imprimir y elegir "Guardar como PDF"
    const btn = document.getElementById('btn-pdf');
    if (btn) btn.addEventListener('click', () => window.print());
  }

  function iniciar() {
    iniciarPropuesta();
    iniciarPresupuesto();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
