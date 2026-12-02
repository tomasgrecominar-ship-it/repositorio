/*!
 * Neumáticos Ader: interacciones
 * JavaScript vanilla, sin librerías. Los datos salen de js/site-config.js.
 * Si este archivo no carga, el sitio igual se ve completo: el <head> quita la
 * clase .motion a los 3 s si nadie avisó que todo está listo.
 */
(function () {
  'use strict';

  var C = window.ADER_CONFIG || {};
  var doc = document;
  var root = doc.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  root.__aderReady = true;

  /* ---------- 1. Datos del config: mostrar u ocultar bloques ---------- */
  var wa = String(C.whatsapp || '').replace(/\D/g, '');
  var hasWa = wa.length >= 11;
  var g = C.google || {};
  var hasGoogle = typeof g.rating === 'number' && g.rating > 0 && typeof g.opiniones === 'number' && g.opiniones > 0;
  var anios = Number(C.aniosTrayectoria) || 0;
  var marcas = Array.isArray(C.marcas) ? C.marcas.filter(Boolean) : [];
  var resenas = Array.isArray(C.resenas) ? C.resenas.filter(function (r) { return r && r.texto && r.nombre; }) : [];
  var serv = C.servicios || {};
  var horarios = C.horarios || {};
  var sab = horarios[6];

  function fmtH(h) {
    var hh = Math.floor(h), mm = Math.round((h - hh) * 60);
    return mm ? hh + ':' + (mm < 10 ? '0' : '') + mm : String(hh);
  }
  var sabadoTxt = Array.isArray(sab) ? fmtH(sab[0]) + ' a ' + fmtH(sab[1]) + ' h' : sab === null ? 'Cerrado' : '';

  var flags = {
    wa: hasWa,
    google: hasGoogle,
    anios: anios > 0,
    marcas: marcas.length > 0,
    resenas: resenas.length > 0,
    instagram: /^https?:\/\//.test(C.instagram || ''),
    facebook: /^https?:\/\//.test(C.facebook || ''),
    sabado: sabadoTxt !== '',
    frenos: serv.frenos === true,
    amortiguadores: serv.amortiguadores === true,
    aceite: serv.aceite === true,
  };
  flags.extras = flags.frenos || flags.amortiguadores || flags.aceite;

  $$('[data-if]').forEach(function (el) {
    el.hidden = !flags[el.getAttribute('data-if')];
  });

  var fills = {
    rating: hasGoogle ? String(g.rating).replace('.', ',') : '',
    opiniones: hasGoogle ? '+' + g.opiniones : '',
    sabado: sabadoTxt,
  };
  $$('[data-fill]').forEach(function (el) {
    el.textContent = fills[el.getAttribute('data-fill')] || '';
  });
  $$('[data-href]').forEach(function (el) {
    el.href = C[el.getAttribute('data-href')];
  });
  if (hasGoogle && g.url) $$('.hero__badge').forEach(function (a) { a.href = g.url; });

  // Marcas: carrusel de logos (o nombres) en dos copias para el loop.
  if (flags.marcas) {
    var track = $('[data-brands]');
    var html = marcas
      .map(function (m) {
        var nombre = typeof m === 'string' ? m : m.nombre;
        return m.logo
          ? '<img src="' + m.logo + '" alt="' + nombre + '" loading="lazy" height="40">'
          : '<span class="brand">' + nombre + '</span>';
      })
      .join('');
    track.innerHTML = html;
    var copy = track.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.parentNode.appendChild(copy);
  }

  // Reseñas reales
  if (flags.resenas) {
    var list = $('[data-reviews]');
    resenas.forEach(function (r, i) {
      var li = doc.createElement('li');
      li.className = 'review';
      li.setAttribute('data-reveal', '');
      li.style.setProperty('--i', i % 3);
      var n = Math.max(1, Math.min(5, r.estrellas || 5));
      li.innerHTML =
        '<div class="review__stars" role="img" aria-label="' + n + ' de 5 estrellas">' + '★★★★★'.slice(0, n) + '</div>' +
        '<blockquote></blockquote><footer><strong></strong><span></span></footer>';
      $('blockquote', li).textContent = '“' + r.texto + '”';
      $('strong', li).textContent = r.nombre;
      $('footer span', li).textContent = r.fecha ? ' · ' + r.fecha : '';
      list.appendChild(li);
    });
  }

  /* ---------- 2. WhatsApp: si hay número, los botones dejan de llamar y abren WhatsApp ---------- */
  function waLink(msg) {
    return 'https://wa.me/' + wa + '?text=' + encodeURIComponent(msg || 'Hola Neumáticos Ader, quiero pedir un turno');
  }
  if (hasWa) {
    root.classList.add('has-wa');
    $$('[data-wa]').forEach(function (a) {
      a.href = waLink(a.getAttribute('data-msg'));
      a.target = '_blank';
      a.rel = 'noopener';
      var label = $('[data-wa-label]', a);
      if (label) label.textContent = label.getAttribute('data-wa-label');
      var aria = a.getAttribute('data-wa-aria');
      if (aria) a.setAttribute('aria-label', aria);
    });
    $$('[data-wa-label]').forEach(function (el) {
      el.textContent = el.getAttribute('data-wa-label');
    });
  }

  /* ---------- 3. Intro: se saltea con un clic ---------- */
  var intro = $('.intro');
  if (intro && root.classList.contains('is-intro')) {
    intro.addEventListener('click', function () { root.classList.add('is-intro-skip'); });
    doc.addEventListener('focusin', function () { root.classList.add('is-intro-skip'); }, { once: true });
    doc.addEventListener('keydown', function onKey(e) {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        root.classList.add('is-intro-skip');
        doc.removeEventListener('keydown', onKey);
      }
    });
  }

  /* ---------- 4. Header: fondo al scrollear, se esconde al bajar ---------- */
  var nav = $('#nav');
  var toggle = $('.nav__toggle');
  var lastY = 0;
  var ticking = false;
  var floatShown = false;
  function onScroll() {
    var y = window.scrollY;
    nav.setAttribute('data-scrolled', String(y > 40));
    var open = nav.classList.contains('is-open');
    nav.setAttribute('data-hidden', String(!open && !reduce && y > lastY && y > 500));
    var show = y > window.innerHeight * 0.6;
    if (show !== floatShown) {
      floatShown = show;
      root.classList.toggle('show-float', show);
    }
    lastY = y;
    ticking = false;
    parallax();
  }
  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  nav.addEventListener('focusin', function () { nav.setAttribute('data-hidden', 'false'); });

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    $('.sr-only', toggle).textContent = open ? 'Cerrar menú' : 'Abrir menú';
    root.style.overflow = open ? 'hidden' : '';
    // Mientras el menú está abierto, el resto de la página no recibe foco.
    ['main', '.footer', '.mobile-bar', '.float-cta'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.inert = open;
    });
    if (open) {
      var first = $('.nav__link');
      if (first) first.focus();
    }
  }
  toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  $$('.nav__menu a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  window.addEventListener('pagehide', function () { setMenu(false); });

  // Sección activa en el menú
  var links = $$('.nav__link');
  if ('IntersectionObserver' in window) {
    var secIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (l) {
          l.setAttribute('aria-current', String(l.getAttribute('href') === '#' + e.target.id));
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (l) {
      var s = $(l.getAttribute('href'));
      if (s) secIO.observe(s);
    });
  }

  /* ---------- 5. Revelado al hacer scroll (escalonado por grupo) ---------- */
  var reveals = $$('[data-reveal]');
  reveals.forEach(function (el) {
    if (el.style.getPropertyValue('--i')) return;
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.hasAttribute('data-reveal'); });
    el.style.setProperty('--i', Math.min(sibs.indexOf(el), 5));
  });
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    root.classList.remove('motion');
  }

  /* ---------- 6. Parallax suave (solo transform) ---------- */
  var px = reduce ? [] : $$('[data-parallax]');
  function parallax() {
    var vh = window.innerHeight;
    for (var i = 0; i < px.length; i++) {
      var el = px[i];
      var r = el.parentNode.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      var speed = parseFloat(el.getAttribute('data-parallax')) || 0.1;
      var offset = (r.top + r.height / 2 - vh / 2) * speed;
      el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
    }
  }

  /* ---------- 7. Contadores ---------- */
  var values = { rating: g.rating, opiniones: g.opiniones, anios: anios };
  var counters = $$('[data-count-key]');
  function setCount(el, v) {
    var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    el.textContent = v.toFixed(dec).replace('.', ',');
  }
  counters.forEach(function (el) { setCount(el, Number(values[el.getAttribute('data-count-key')]) || 0); });
  if (!reduce && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var el = e.target;
        var end = Number(values[el.getAttribute('data-count-key')]) || 0;
        var t0 = performance.now();
        (function step(now) {
          var p = Math.min(1, (now - t0) / 1600);
          setCount(el, end * (1 - Math.pow(1 - p, 4)));
          if (p < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- 8. Profundidad: tarjetas que se inclinan, botón magnético y cursor ---------- */
  if (!reduce && finePointer) {
    $$('[data-tilt]').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
      });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
    $$('[data-magnetic]').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * 0.25).toFixed(1) + 'px');
        b.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () {
        b.style.setProperty('--mx', '0px');
        b.style.setProperty('--my', '0px');
      });
    });
    var cursor = $('.cursor');
    if (cursor) {
      root.classList.add('has-cursor');
      var cx = 0, cy = 0, tx = 0, ty = 0, raf = 0;
      var loop = function () {
        cx += (tx - cx) * 0.22;
        cy += (ty - cy) * 0.22;
        cursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
        raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3 ? requestAnimationFrame(loop) : 0;
      };
      window.addEventListener('pointermove', function (e) {
        tx = e.clientX;
        ty = e.clientY;
        if (!raf) raf = requestAnimationFrame(loop);
      }, { passive: true });
      doc.addEventListener('pointerover', function (e) {
        cursor.classList.toggle('is-hover', !!e.target.closest('a, button, [data-tilt], label, select, input'));
      });
      doc.addEventListener('pointerleave', function () { cursor.style.opacity = '0'; });
      doc.addEventListener('pointerenter', function () { cursor.style.opacity = '1'; });
    }
  }

  /* ---------- 9. Abierto / cerrado ahora (hora de Buenos Aires) ---------- */
  function nowBA() {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Argentina/Buenos_Aires', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
    return { day: day, min: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
  }
  function status() {
    var n = nowBA();
    var h = function (d) { return Array.isArray(horarios[d]) ? horarios[d] : null; };
    var t = h(n.day);
    if (t && n.min >= t[0] * 60 && n.min < t[1] * 60) return { open: true, text: 'Abierto ahora · cierra a las ' + fmtH(t[1]) + ' h' };
    if (t && n.min < t[0] * 60) return { open: false, text: 'Cerrado · abre hoy a las ' + fmtH(t[0]) + ' h' };
    for (var i = 1; i <= 7; i++) {
      var d = (n.day + i) % 7;
      if (h(d)) return { open: false, text: 'Cerrado · abre ' + (i === 1 ? 'mañana' : 'el ' + DAYS[d]) + ' a las ' + fmtH(h(d)[0]) + ' h' };
    }
    return { open: false, text: 'Lunes a viernes de 8 a 18 h' };
  }
  try {
    var st = status();
    $$('[data-open-status]').forEach(function (el) {
      el.textContent = st.text;
      el.parentNode.classList.toggle('is-open-now', st.open);
    });
    var today = $('.hours li[data-day="' + nowBA().day + '"]');
    if (today) today.classList.add('is-today');
  } catch (e) { /* sin Intl: queda el texto fijo */ }

  /* ---------- 10. Galería con lightbox ---------- */
  var lb = $('#lightbox');
  var items = $$('.masonry__item');
  var cur = 0;
  function showImg(i) {
    cur = (i + items.length) % items.length;
    var img = $('img', items[cur]);
    var lbImg = $('.lightbox__img', lb);
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    $('.lightbox__caption', lb).textContent = $('figcaption', items[cur]).textContent;
  }
  if (lb && typeof lb.showModal === 'function') {
    items.forEach(function (it, i) {
      var btn = $('.masonry__btn', it);
      btn.setAttribute('aria-label', 'Ampliar imagen: ' + $('figcaption', it).textContent);
      btn.addEventListener('click', function () { showImg(i); lb.showModal(); });
    });
    $('.lightbox__close', lb).addEventListener('click', function () { lb.close(); });
    $('.lightbox__prev', lb).addEventListener('click', function () { showImg(cur - 1); });
    $('.lightbox__next', lb).addEventListener('click', function () { showImg(cur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') showImg(cur - 1);
      if (e.key === 'ArrowRight') showImg(cur + 1);
    });
  }

  /* ---------- 11. Mapa: se carga al acercarse ---------- */
  var map = $('[data-map-src]');
  if (map && 'IntersectionObserver' in window) {
    var mio = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      mio.disconnect();
      var f = doc.createElement('iframe');
      f.src = map.getAttribute('data-map-src');
      f.title = 'Mapa: Neumáticos Ader en Av. de Mayo 210, Villa Adelina';
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      map.appendChild(f);
      var fb = $('.map-frame__fallback', map);
      if (fb) fb.hidden = true;
    }, { rootMargin: '400px' });
    mio.observe(map);
  }

  /* ---------- 12. Formulario de consulta ---------- */
  var form = $('#booking-form');
  var done = $('#booking-done');
  if (form && done) {
    var day = $('#f-day');
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var d0 = new Date();
    day.min = d0.getFullYear() + '-' + pad(d0.getMonth() + 1) + '-' + pad(d0.getDate());

    var rules = {
      nombre: function (v) { return v.trim().length >= 2 ? '' : 'Escribí tu nombre.'; },
      vehiculo: function (v) { return v.trim().length >= 3 ? '' : 'Contanos qué auto tenés (marca, modelo y año).'; },
      servicio: function (v) { return v ? '' : 'Elegí un servicio.'; },
      dia: function (v) {
        if (!v) return '';
        var dt = new Date(v + 'T12:00:00');
        if (dt < new Date(day.min + 'T00:00:00')) return 'Elegí una fecha de hoy en adelante.';
        var hd = horarios[dt.getDay()];
        if (!Array.isArray(hd)) return 'Ese día el local está cerrado. Elegí otro día.';
        return '';
      },
    };
    function check(el) {
      var rule = rules[el.name];
      if (!rule) return true;
      var msg = rule(el.value);
      var field = el.closest('.field');
      var err = $('#' + el.getAttribute('aria-describedby').split(' ').pop());
      field.classList.toggle('is-invalid', !!msg);
      field.classList.toggle('is-valid', !msg && el.value !== '');
      el.setAttribute('aria-invalid', String(!!msg));
      if (err) err.textContent = msg;
      return !msg;
    }
    $$('input, select', form).forEach(function (el) {
      el.addEventListener('blur', function () { if (el.value || el.closest('.is-invalid')) check(el); });
      el.addEventListener('input', function () { if (el.closest('.is-invalid')) check(el); });
      el.addEventListener('change', function () { check(el); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fields = $$('input, select', form);
      var ok = fields.map(check).every(Boolean);
      var status = $('[data-form-status]');
      if (!ok) {
        var bad = $$('[aria-invalid="true"]', form).length;
        if (status) status.textContent = 'Revisá ' + bad + (bad === 1 ? ' campo.' : ' campos.');
        var first = $('[aria-invalid="true"]', form);
        if (first) first.focus();
        return;
      }
      var f = new FormData(form);
      var fecha = f.get('dia') ? new Date(f.get('dia') + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'a coordinar';
      var resumen =
        'Hola Neumáticos Ader, quiero pedir un turno.\n' +
        'Nombre: ' + f.get('nombre').trim() + '\n' +
        'Vehículo: ' + f.get('vehiculo').trim() + '\n' +
        'Servicio: ' + f.get('servicio') + '\n' +
        'Día preferido: ' + fecha + '\n' +
        'Franja: ' + f.get('franja');
      $('[data-summary]', done).textContent = resumen;
      var send = $('[data-done-send]', done);
      if (hasWa) {
        send.href = waLink(resumen);
      } else {
        send.href = 'tel:' + (C.telefono || '+541147636436');
        send.removeAttribute('target');
        $('span', send).textContent = 'Llamar al ' + (C.telefonoVisible || '011 4763-6436');
        $('use', send).setAttribute('href', '#i-tel');
        $('[data-done-text]', done).textContent = 'Este es el resumen de tu consulta. Llamanos y te damos el turno.';
      }
      form.hidden = true;
      done.hidden = false;
      done.focus();
    });
    $('[data-done-back]', done).addEventListener('click', function () {
      done.hidden = true;
      form.hidden = false;
      $('#f-name').focus();
    });
  }

  /* ---------- 13. Pausar animaciones ---------- */
  $$('[data-pause]').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = !root.classList.contains('is-paused');
      root.classList.toggle('is-paused', p);
      b.setAttribute('aria-pressed', String(p));
      b.textContent = p ? 'Reanudar animación' : 'Pausar animación';
    });
  });

  /* ---------- 14. Varios ---------- */
  var year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
  requestAnimationFrame(onScroll);
})();
