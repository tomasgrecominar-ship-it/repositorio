/* =====================================================================
   PALSER — INTRO ANIMADA + HERO   · agente 1
   ---------------------------------------------------------------------
   INTRO: corre solo si <html> tiene la clase "intro-on" (la pone el
   script inline del <head>: 1ª visita de la sesión y sin reduced-motion).
   Se inyecta sola: sirve para cualquier página que incluya
   config.js + intro.css + intro.js + el snippet del <head>.
   Al terminar (o saltarse, o si no corre) deja window.PALSER_INTRO_FIN = true
   y dispara document -> 'palser:intro-fin'.

   HERO (#inicio .hx): video de fondo (o slideshow en gama baja),
   partículas, visor de cámara con hora en vivo, titular animado y
   texto rotativo. Si el hero no existe en la página, no hace nada.
   ===================================================================== */
(function () {
  'use strict';

  var C = window.PALSER_CONFIG || {};
  var doc = document;
  var raiz = doc.documentElement;
  var reducido = false;
  try { reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- utilidades ---------- */
  function listo(fn) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }
  var finDisparado = false;
  function dispararFin() {
    if (finDisparado) return;
    finDisparado = true;
    raiz.classList.remove('intro-on', 'ix-lock');
    window.PALSER_INTRO_FIN = true;
    try { doc.dispatchEvent(new Event('palser:intro-fin')); }
    catch (e) { var ev = doc.createEvent('Event'); ev.initEvent('palser:intro-fin', true, true); doc.dispatchEvent(ev); }
  }
  /* gama baja: mismo criterio que el resto del sitio */
  function gamaBaja() {
    var n = navigator, con = n.connection || {};
    return reducido || !!con.saveData || /(^|-)2g$/.test(con.effectiveType || '') ||
      (n.hardwareConcurrency && n.hardwareConcurrency <= 4) ||
      (n.deviceMemory && n.deviceMemory <= 2);
  }
  function enIdle(fn, ms) {
    if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: ms || 2000 });
    else setTimeout(fn, 300);
  }

  /* =====================================================================
     1) INTRO
     ===================================================================== */
  var cfgIntro = C.intro || {};
  var DUR = Math.max(1200, Math.min(+cfgIntro.duracionMs || 2600, 3200));
  var TEXTO = cfgIntro.texto || 'SISTEMA ACTIVADO · PROTECCIÓN TOTAL';

  // SVG simplificado del ícono del logo (techo en chevron, casa, radar)
  var SVG_LOGO =
    '<svg class="ix-logo" viewBox="0 0 200 200" aria-hidden="true" focusable="false">' +
      '<defs>' +
        '<linearGradient id="ixPlata" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="#F2F3F5"/><stop offset=".45" stop-color="#A9AEB6"/>' +
          '<stop offset=".7" stop-color="#D9DCE0"/><stop offset="1" stop-color="#7E848C"/></linearGradient>' +
        '<radialGradient id="ixRojo" cx=".5" cy=".5" r=".5">' +
          '<stop offset="0" stop-color="#FF4A52"/><stop offset="1" stop-color="#9E0A12"/></radialGradient>' +
        '<clipPath id="ixCasa"><path d="M14 92 100 14 186 92 186 108 100 32 14 108Z M44 104 100 54 156 104 156 182 44 182Z"/></clipPath>' +
      '</defs>' +
      // relleno (aparece después del trazo)
      '<g class="relleno">' +
        '<path d="M14 92 100 14 186 92 186 108 100 32 14 108Z" fill="url(#ixPlata)"/>' +
        '<path d="M44 104 100 54 156 104 156 182 44 182Z" fill="url(#ixPlata)" opacity=".92"/>' +
        '<circle cx="100" cy="128" r="35" fill="#1A1B20"/>' +
        '<circle cx="100" cy="128" r="31" fill="url(#ixRojo)"/>' +
        '<circle cx="100" cy="128" r="23" fill="none" stroke="#FFFFFF" stroke-width="3"/>' +
        '<circle cx="100" cy="128" r="14" fill="none" stroke="#FFFFFF" stroke-width="3"/>' +
        '<path d="M69 128H86M114 128H131" stroke="#FFFFFF" stroke-width="2.5"/>' +
      '</g>' +
      // trazos que se dibujan
      '<path class="trazo plata" pathLength="100" style="--len:100;--d:0s" d="M14 92 100 14 186 92 186 108 100 32 14 108Z"/>' +
      '<path class="trazo plata" pathLength="100" style="--len:100;--d:.18s" d="M44 104 100 54 156 104 156 182 44 182Z"/>' +
      '<circle class="trazo plata" pathLength="100" style="--len:100;--d:.4s" cx="100" cy="128" r="35"/>' +
      '<circle class="trazo rojo" pathLength="100" style="--len:100;--d:.55s" cx="100" cy="128" r="23"/>' +
      '<circle class="trazo rojo" pathLength="100" style="--len:100;--d:.7s" cx="100" cy="128" r="14"/>' +
      '<circle class="punto" cx="100" cy="128" r="7" fill="#FFFFFF"/>' +
      '<circle class="pulso" cx="100" cy="128" r="31" fill="none" stroke="#FF4A52" stroke-width="2"/>' +
      // brillo que cruza el ícono
      '<g clip-path="url(#ixCasa)"><rect class="brillo" x="0" y="0" width="36" height="200" fill="#FFFFFF" opacity=".45"/></g>' +
    '</svg>';

  function correrIntro() {
    var cuerpo = doc.body;
    if (!cuerpo || (window.performance && performance.now() > 3000)) return dispararFin();
    try { sessionStorage.setItem('palser_intro_vista', '1'); } catch (e) {}

    var ov = doc.createElement('div');
    ov.className = 'ix';
    ov.id = 'palser-intro';
    ov.innerHTML =
      '<div class="ix-hoja izq" aria-hidden="true"></div>' +
      '<div class="ix-hoja der" aria-hidden="true"></div>' +
      '<div class="ix-grilla" aria-hidden="true"></div>' +
      '<div class="ix-centro" aria-hidden="true">' +
        SVG_LOGO +
        '<div class="ix-marca">PALSER</div>' +
        '<div class="ix-linea"></div>' +
        '<div class="ix-term"><span class="ix-txt"></span><span class="ix-cursor"></span></div>' +
        '<div class="ix-progreso">' +
          '<div class="ix-barra"><span></span></div>' +
          '<div class="ix-contador"><span>INICIANDO</span><b>0%</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="ix-laser" aria-hidden="true"></div>' +
      '<button type="button" class="ix-saltar" aria-label="Saltar animación de inicio">Saltar</button>';
    // después del skip-link, para que el orden de tabulación sea lógico
    var skip = cuerpo.querySelector('.skip-link');
    if (skip && skip.parentNode === cuerpo) cuerpo.insertBefore(ov, skip.nextSibling);
    else cuerpo.insertBefore(ov, cuerpo.firstChild);
    raiz.classList.add('ix-activa', 'ix-lock');

    var txt = ov.querySelector('.ix-txt');
    var barra = ov.querySelector('.ix-barra span');
    var pct = ov.querySelector('.ix-contador b');
    var estado = ov.querySelector('.ix-contador span');
    var btn = ov.querySelector('.ix-saltar');
    var inicio = performance.now();
    var raf = 0, terminado = false, timers = [];

    function cuadro(ahora) {
      var p = Math.min(1, (ahora - inicio) / DUR);
      // el texto se escribe en el ~70% del tiempo, arrancando a los 350 ms
      var pt = Math.max(0, Math.min(1, ((ahora - inicio) - 350) / (DUR * 0.7)));
      txt.textContent = TEXTO.slice(0, Math.round(pt * TEXTO.length));
      var e = 1 - Math.pow(1 - p, 2); // ease-out
      barra.style.transform = 'scaleX(' + e.toFixed(3) + ')';
      pct.textContent = Math.round(e * 100) + '%';
      if (p >= 1) { estado.textContent = 'ONLINE'; abrir(); return; }
      raf = requestAnimationFrame(cuadro);
    }

    function abrir() {
      if (terminado) return;
      terminado = true;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      doc.removeEventListener('keydown', alTeclado);
      txt.textContent = TEXTO;
      ov.classList.add('abriendo');
      // el hero empieza a animarse mientras se abren las hojas
      dispararFin();
      var foco = doc.activeElement === btn;
      setTimeout(quitar, 850);
      function quitar() {
        ov.classList.add('fuera');
        setTimeout(function () {
          if (ov.parentNode) ov.parentNode.removeChild(ov);
          raiz.classList.remove('ix-activa');
        }, 250);
        if (foco) { var m = doc.getElementById('contenido'); if (m) { m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); } }
      }
    }
    function alTeclado(ev) { if (ev.key === 'Escape' || ev.key === 'Esc') abrir(); }

    btn.addEventListener('click', abrir);
    doc.addEventListener('keydown', alTeclado);
    // seguridad: pase lo que pase, a los 4 s (o duración + 1,4 s) se abre
    timers.push(setTimeout(abrir, Math.max(4000, DUR + 1400)));
    raf = requestAnimationFrame(cuadro);
  }

  // si el JS llegó tarde (> 3 s), el CSS ya destapó la página: no tiene sentido taparla de nuevo
  var debeCorrer = raiz.classList.contains('intro-on') && cfgIntro.activa !== false && !reducido &&
    !(window.performance && performance.now && performance.now() > 3000);
  if (debeCorrer) {
    try {
      if (doc.body) correrIntro();
      else listo(correrIntro);
    } catch (e) {
      // nunca bloquear la página
      var o = doc.getElementById('palser-intro'); if (o && o.parentNode) o.parentNode.removeChild(o);
      raiz.classList.remove('ix-activa');
      dispararFin();
    }
  } else {
    raiz.classList.remove('intro-on');
    listo(dispararFin);
  }

  /* =====================================================================
     2) HERO
     ===================================================================== */
  listo(function () {
    var hero = doc.querySelector('.hx');
    if (!hero) return;
    var H = C.hero || {};
    var baja = gamaBaja();

    /* ---- textos desde config (el HTML ya trae los mismos para SEO) ---- */
    function ponerTexto(sel, valor) { var el = hero.querySelector(sel); if (el && valor && el.textContent.trim() !== valor) el.textContent = valor; }
    ponerTexto('.hx-etiqueta-txt', H.etiqueta);
    ponerTexto('.hx-sub', H.subtitulo);
    ponerTexto('.hx-btn1-txt', H.botonPrincipal);
    ponerTexto('.hx-btn2-txt', H.botonSecundario);
    ponerTexto('.hx-cam', H.camEtiqueta);

    /* ---- titular palabra por palabra ---- */
    var h1 = hero.querySelector('.hx-titulo');
    if (h1) {
      var frase = (H.titular || h1.textContent).trim().replace(/\s+/g, ' ');
      h1.setAttribute('aria-label', frase);
      h1.innerHTML = '';
      frase.split(' ').forEach(function (pal, i, arr) {
        var s = doc.createElement('span');
        s.className = 'hx-p';
        s.setAttribute('aria-hidden', 'true');
        s.style.setProperty('--i', i);
        s.textContent = pal;
        h1.appendChild(s);
        if (i < arr.length - 1) h1.appendChild(doc.createTextNode(' '));
      });
    }
    function animarTitular() {
      if (!h1 || reducido) return;
      // si la intro tapó la página, entra desde cero; si no, una entrada suave (sin "parpadeo")
      if (!raiz.classList.contains('ix-activa')) h1.classList.add('suave');
      h1.classList.add('hx-anim');
    }
    if (window.PALSER_INTRO_FIN) animarTitular();
    else doc.addEventListener('palser:intro-fin', animarTitular, { once: true });

    /* ---- texto rotativo ---- */
    var rot = hero.querySelector('.hx-rot-pal');
    var lista = (H.rotativo && H.rotativo.length) ? H.rotativo : null;
    var srRot = hero.querySelector('.hx-rot-sr');
    var pre = hero.querySelector('.hx-rot-pre');
    if (pre && H.rotativoPrefijo) pre.textContent = H.rotativoPrefijo;
    if (srRot && lista) srRot.textContent = lista.slice(0, -1).join(', ') + (lista.length > 1 ? ' y ' : '') + lista[lista.length - 1] + '.';
    if (rot && lista && lista.length > 1) {
      var idx = 0;
      rot.textContent = lista[0];
      var siguiente = function () {
        idx = (idx + 1) % lista.length;
        if (reducido) { rot.textContent = lista[idx]; setTimeout(siguiente, 3200); return; }
        // borra y escribe
        var actual = rot.textContent, objetivo = lista[idx];
        (function borrar() {
          if (actual.length) { actual = actual.slice(0, -1); rot.textContent = actual; return setTimeout(borrar, 28); }
          var k = 0;
          (function escribir() {
            k++; rot.textContent = objetivo.slice(0, k);
            if (k < objetivo.length) setTimeout(escribir, 55);
            else setTimeout(siguiente, 2300);
          })();
        })();
      };
      setTimeout(siguiente, 2600);
    }

    /* ---- visor: hora en vivo (es-AR) ---- */
    var hora = hero.querySelector('.hx-hora');
    if (hora) {
      var tic = function () {
        var d = new Date();
        try {
          hora.textContent = d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + '  ' +
            d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
        } catch (e) { hora.textContent = d.toLocaleString(); }
      };
      tic();
      setInterval(tic, 1000);
    }

    /* ---- fondo: video o slideshow ---- */
    var media = hero.querySelector('.hx-media');
    var video = hero.querySelector('.hx-video');
    var slideshowIniciado = false;

    function iniciarSlideshow() {
      if (slideshowIniciado || !media) return;
      slideshowIniciado = true;
      var fotos = C.fotos || [];
      var ids = H.slides || [];
      var slides = [];
      ids.forEach(function (id) {
        var f = fotos.filter(function (x) { return x.id === id; })[0];
        if (f && f.archivo) slides.push(f);
      });
      if (!slides.length) return;
      var imgs = [], actual = -1;
      function crear(i) {
        if (imgs[i] !== undefined) return imgs[i];
        var f = slides[i];
        var img = new Image();
        img.className = 'hx-slide' + (i % 2 ? ' alt' : '');
        img.alt = '';
        img.decoding = 'async';
        img.setAttribute('aria-hidden', 'true');
        img.sizes = '100vw';
        img.srcset = 'public/fotos/web/' + f.archivo + '-600.webp 600w, public/fotos/web/' + f.archivo + '.webp 1600w';
        img.src = 'public/fotos/web/' + f.archivo + '-600.webp';
        img.onerror = function () { // si la foto no existe todavía, queda el gradiente
          if (img.parentNode) img.parentNode.removeChild(img);
          imgs[i] = null;
        };
        media.appendChild(img);
        imgs[i] = img;
        return img;
      }
      function mostrar() {
        var prev = imgs[actual];
        var n = slides.length, intentos = 0, img = null;
        do { actual = (actual + 1) % n; img = crear(actual); intentos++; } while (!img && intentos <= n);
        if (!img) return; // ninguna foto disponible
        var activar = function () {
          if (prev && prev !== img) prev.classList.remove('activa');
          // reiniciar el Ken Burns
          img.classList.remove('activa'); void img.offsetWidth; img.classList.add('activa');
        };
        if (img.complete && img.naturalWidth) activar();
        else img.addEventListener('load', activar, { once: true });
        // precargar la siguiente
        if (n > 1) setTimeout(function () { crear((actual + 1) % n); }, 1500);
      }
      mostrar();
      if (slides.length > 1) setInterval(function () { if (!doc.hidden) mostrar(); }, 7000);
    }

    if (video) {
      var src = video.getAttribute('data-src') || H.video;
      if (H.poster) video.poster = H.poster;
      if (baja || !src) {
        // gama baja / ahorro de datos / movimiento reducido: sin video
        if (video.parentNode) video.parentNode.removeChild(video);
        video = null;
        iniciarSlideshow();
      } else {
        var cargarVideo = function () {
          video.addEventListener('error', function () { video.classList.remove('listo'); iniciarSlideshow(); }, { once: true });
          video.addEventListener('playing', function () { video.classList.add('listo'); }, { once: true });
          video.muted = true;
          video.src = src;
          var p = video.play();
          if (p && p.catch) p.catch(function () {
            // autoplay bloqueado (p. ej. modo ahorro de batería en iOS): queda el poster + slideshow
            iniciarSlideshow();
          });
        };
        // el video se pide después de que cargó el contenido
        if (doc.readyState === 'complete') enIdle(cargarVideo, 1500);
        else window.addEventListener('load', function () { enIdle(cargarVideo, 1500); }, { once: true });
        // poster visible mientras tanto
        video.classList.add('listo');
      }
    } else {
      iniciarSlideshow();
    }

    /* ---- pausar video cuando el hero no se ve ---- */
    var visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (ent) {
        visible = ent[0].isIntersecting;
        if (video && video.src) { if (visible) { var p = video.play(); if (p && p.catch) p.catch(function () {}); } else video.pause(); }
        if (visible) arrancarParticulas();
      }, { threshold: 0 }).observe(hero);
    }

    /* ---- partículas livianas en canvas ---- */
    var cv = hero.querySelector('.hx-particulas');
    var ctx = null, puntos = [], ancho = 0, alto = 0, dpr = 1, corriendo = false, rafP = 0, habilitadas = false;
    if (cv && !baja && cv.getContext) {
      enIdle(function () {
        ctx = cv.getContext('2d');
        if (!ctx) return;
        habilitadas = true;
        medir();
        var cant = Math.round(Math.min(60, Math.max(30, ancho / 26)));
        for (var i = 0; i < cant; i++) puntos.push(nuevo(true));
        cv.classList.add('on');
        window.addEventListener('resize', medir, { passive: true });
        doc.addEventListener('visibilitychange', function () { if (!doc.hidden) arrancarParticulas(); });
        arrancarParticulas();
      }, 2500);
    }
    function medir() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      ancho = cv.clientWidth; alto = cv.clientHeight;
      cv.width = Math.round(ancho * dpr); cv.height = Math.round(alto * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function nuevo(alAzar) {
      return {
        x: Math.random() * ancho,
        y: alAzar ? Math.random() * alto : alto + 10,
        r: Math.random() * 1.6 + .4,
        vy: -(Math.random() * .25 + .06),
        vx: (Math.random() - .5) * .12,
        a: Math.random() * .5 + .15,
        rojo: Math.random() < .28,
        f: Math.random() * Math.PI * 2
      };
    }
    function arrancarParticulas() {
      if (!habilitadas || corriendo || !visible || doc.hidden) return;
      corriendo = true;
      rafP = requestAnimationFrame(dibujar);
    }
    function dibujar() {
      if (!visible || doc.hidden) { corriendo = false; return; }
      ctx.clearRect(0, 0, ancho, alto);
      for (var i = 0; i < puntos.length; i++) {
        var p = puntos[i];
        p.x += p.vx; p.y += p.vy; p.f += .03;
        if (p.y < -10 || p.x < -10 || p.x > ancho + 10) { puntos[i] = nuevo(false); continue; }
        var a = p.a * (.6 + .4 * Math.sin(p.f));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = p.rojo ? 'rgba(255,74,82,' + a + ')' : 'rgba(199,203,209,' + a + ')';
        ctx.fill();
      }
      rafP = requestAnimationFrame(dibujar);
    }
  });
})();
