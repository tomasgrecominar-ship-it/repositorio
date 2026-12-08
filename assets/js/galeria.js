/* =====================================================================
   Palser Seguridad — Galería de trabajos, lightbox, cinta de fotos,
   antes/después e Instagram (agente 2).
   Datos: window.PALSER_CONFIG (fotos, categorias, antesDespues, marca).
   Placeholders borrosos y medidas: window.PALSER_BLUR / PALSER_FOTOS_DIM
   (assets/js/fotos-blur.js; si no está cargado, se carga desde acá).
   ===================================================================== */
(function () {
  'use strict';

  var C = window.PALSER_CONFIG || {};
  var RUTA = 'public/fotos/web/';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var fotos = (C.fotos || []).filter(function (f) { return f && f.id && f.archivo; });
  var porId = {};
  fotos.forEach(function (f) { porId[f.id] = f; });

  /* ---------- Utilidades ---------- */
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function dim(f) {
    var d = (window.PALSER_FOTOS_DIM || {})[f.id];
    return d && d[0] ? d : [1600, 1067];
  }
  function blur(id) { return (window.PALSER_BLUR || {})[id] || ''; }
  function src(f, chica) { return RUTA + f.archivo + (chica ? '-600' : '') + '.webp'; }

  /* <span class="gx-media"> con el placeholder borroso + <img> que aparece al cargar */
  function htmlMedia(f, opts) {
    opts = opts || {};
    var d = dim(f);
    var b = blur(f.id);
    var estilo = (b ? "--gx-blur:url('" + b + "');" : '') + (opts.ratio ? 'aspect-ratio:' + d[0] + '/' + d[1] + ';' : '');
    return '<span class="gx-media"' + (estilo ? ' style="' + estilo + '"' : '') + '>' +
      '<img src="' + src(f, !opts.grande) + '" alt="' + esc(opts.alt != null ? opts.alt : f.alt) + '"' +
      ' width="' + (opts.grande ? d[0] : 600) + '" height="' + Math.round((opts.grande ? d[0] : 600) * d[1] / d[0]) + '"' +
      ' loading="' + (opts.eager ? 'eager' : 'lazy') + '" decoding="async"></span>';
  }

  /* Fundido de las imágenes cuando terminan de cargar */
  function activarFundido(cont) {
    $$('.gx-media > img', cont).forEach(function (img) {
      if (img.dataset.gxF) return;
      img.dataset.gxF = '1';
      var listo = function () { img.classList.add('is-cargada'); };
      if (img.complete && img.naturalWidth) listo();
      else {
        img.addEventListener('load', listo, { once: true });
        img.addEventListener('error', listo, { once: true });
      }
    });
  }

  /* =================================================================
     1. GALERÍA "Trabajos realizados"
     ================================================================= */
  var grid = $('[data-gx-grid]');
  var filtrosBox = $('[data-gx-filtros]');
  var filtroActivo = 'todos';

  function armarGaleria() {
    if (!grid || !fotos.length) return;
    var html = fotos.map(function (f, i) {
      var etiqueta = f.titulo + (f.zona ? ' · ' + f.zona : '');
      return '<figure class="gx-item" data-gx-id="' + esc(f.id) + '" data-cats="' + esc((f.categorias || []).join(' ')) + '">' +
        '<button type="button" class="gx-btn" data-gx-abrir="' + esc(f.id) + '" aria-label="Ver en grande: ' + esc(etiqueta) + '">' +
        htmlMedia(f, { ratio: true, eager: i < 2 }) +
        (f.provisoria ? '<span class="gx-tag" aria-hidden="true">Foto ilustrativa</span>' : '') +
        '<span class="gx-lupa" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg></span>' +
        '<span class="gx-overlay" aria-hidden="true"><span class="gx-tit">' + esc(f.titulo) + '</span>' +
        (f.zona ? '<span class="gx-zona">' + esc(f.zona) + '</span>' : '') + '</span>' +
        '</button></figure>';
    }).join('');
    grid.innerHTML = html;
    activarFundido(grid);
    armarVerMas();

    var nota = $('[data-gx-nota]');
    if (nota && fotos.some(function (f) { return f.provisoria; })) nota.hidden = false;

    grid.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gx-abrir]');
      if (b) abrirLightbox(b.getAttribute('data-gx-abrir'), b);
    });
  }

  function armarFiltros() {
    if (!filtrosBox || !fotos.length) return;
    var cats = (C.categorias && C.categorias.length) ? C.categorias : [{ id: 'todos', nombre: 'Todos' }];
    var html = cats.map(function (c) {
      var n = c.id === 'todos' ? fotos.length : fotos.filter(function (f) { return (f.categorias || []).indexOf(c.id) > -1; }).length;
      if (!n) return '';
      return '<button type="button" class="gx-filtro" data-gx-filtro="' + esc(c.id) + '" aria-pressed="' + (c.id === filtroActivo) + '">' +
        esc(c.nombre) + ' <span class="gx-filtro-n" aria-hidden="true">' + n + '</span>' +
        '<span class="gx-sr">(' + n + ' fotos)</span></button>';
    }).join('');
    filtrosBox.innerHTML = html;
    filtrosBox.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gx-filtro]');
      if (b) filtrar(b.getAttribute('data-gx-filtro'));
    });
  }

  /* "Ver más": en la vista inicial se muestran pocas fotos (8 en celular, 12 en pantallas grandes)
     para que la página no se haga eterna. El resto aparece con el botón. El lightbox igual
     recorre todas las fotos del filtro activo. */
  var verMasBtn = null;
  function limiteFotos() { return window.innerWidth < 768 ? 8 : 12; }
  function marcarExtras() {
    if (!grid) return;
    var n = 0, lim = limiteFotos();
    $$('.gx-item', grid).forEach(function (it) {
      if (it.hidden) return;
      it.classList.toggle('gx-extra', n >= lim);
      n++;
    });
    if (verMasBtn) {
      var sobran = n - lim;
      var abierta = !grid.classList.contains('gx-recortada');
      verMasBtn.hidden = sobran <= 0 || abierta;
      verMasBtn.querySelector('[data-gx-vermas-n]').textContent = sobran > 0 ? ' (' + sobran + ' más)' : '';
    }
  }
  function armarVerMas() {
    grid.classList.add('gx-recortada');
    verMasBtn = document.createElement('button');
    verMasBtn.type = 'button';
    verMasBtn.className = 'gx-vermas';
    verMasBtn.innerHTML = 'Ver más trabajos<span data-gx-vermas-n></span>';
    grid.parentNode.insertBefore(verMasBtn, grid.nextSibling);
    verMasBtn.addEventListener('click', function () {
      // el foco pasa a la primera foto que estaba oculta
      var primera = $('.gx-item.gx-extra:not([hidden]) .gx-btn', grid);
      grid.classList.remove('gx-recortada');
      verMasBtn.hidden = true;
      if (primera) primera.focus({ preventScroll: true });
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
    marcarExtras();
  }

  function aplicarFiltro(cat) {
    var visibles = 0;
    $$('.gx-item', grid).forEach(function (it) {
      var ok = cat === 'todos' || (' ' + it.getAttribute('data-cats') + ' ').indexOf(' ' + cat + ' ') > -1;
      it.hidden = !ok;
      it.classList.remove('gx-entra');
      if (ok) {
        if (!reducido) {
          it.style.setProperty('--gx-d', Math.min(visibles, 12) * 35 + 'ms');
          void it.offsetWidth; // reinicia la animación de entrada
          it.classList.add('gx-entra');
        }
        visibles++;
      }
    });
    marcarExtras();
  }

  function filtrar(cat) {
    if (cat === filtroActivo) return;
    filtroActivo = cat;
    $$('[data-gx-filtro]', filtrosBox).forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-gx-filtro') === cat));
    });
    if (reducido) { aplicarFiltro(cat); return; }
    grid.classList.add('gx-cambiando');
    setTimeout(function () {
      aplicarFiltro(cat);
      grid.classList.remove('gx-cambiando');
    }, 220);
  }

  /* Fotos visibles (respeta el filtro activo) */
  function listaVisible() {
    if (!grid) return fotos.map(function (f) { return f.id; });
    return $$('.gx-item', grid).filter(function (it) { return !it.hidden; })
      .map(function (it) { return it.getAttribute('data-gx-id'); });
  }

  /* =================================================================
     2. LIGHTBOX
     ================================================================= */
  var lb = $('#gx-lightbox');
  var lbLista = [];
  var lbPos = 0;
  var lbOrigen = null;
  var lbCerrando = null;

  function lbFoco() {
    return $$('button, [href], [tabindex]:not([tabindex="-1"])', lb).filter(function (el) {
      return !el.disabled && el.offsetParent !== null;
    });
  }

  function lbMostrar(dir) {
    var f = porId[lbLista[lbPos]];
    if (!f) return;
    var media = $('[data-gx-lb-media]', lb);
    var img = $('[data-gx-lb-img]', lb);
    var d = dim(f);
    var poner = function () {
      img.classList.remove('is-cargada');
      img.dataset.gxF = '';
      var b = blur(f.id);
      media.style.setProperty('--gx-blur', b ? "url('" + b + "')" : 'none');
      media.style.aspectRatio = d[0] + ' / ' + d[1];
      // tamaño máximo que entra en la escena manteniendo la proporción
      var escena = $('[data-gx-lb-escena]', lb);
      var cw = escena.clientWidth - (window.innerWidth >= 768 ? 192 : 0);
      var ch = escena.clientHeight;
      var k = Math.min(cw / d[0], ch / d[1], 1);
      media.style.width = Math.max(120, Math.floor(d[0] * k)) + 'px';
      media.style.height = Math.max(80, Math.floor(d[1] * k)) + 'px';
      img.width = d[0]; img.height = d[1];
      img.alt = f.alt || f.titulo || '';
      img.src = src(f, false);
      activarFundido(media);
      $('[data-gx-lb-titulo]', lb).textContent = f.titulo || '';
      $('[data-gx-lb-desc]', lb).innerHTML = esc(f.zona || '') +
        (f.provisoria ? '<span class="gx-lb-ilus">Foto ilustrativa</span>' : '');
      $('[data-gx-lb-contador]', lb).textContent = (lbPos + 1) + ' / ' + lbLista.length;
      var una = lbLista.length < 2;
      $('[data-gx-lb-prev]', lb).hidden = una;
      $('[data-gx-lb-next]', lb).hidden = una;
      // precarga de las vecinas
      [lbPos + 1, lbPos - 1].forEach(function (p) {
        var v = porId[lbLista[(p + lbLista.length) % lbLista.length]];
        if (v) { var pre = new Image(); pre.src = src(v, false); }
      });
    };
    if (dir && !reducido) {
      media.classList.add(dir > 0 ? 'gx-sale-izq' : 'gx-sale-der');
      setTimeout(function () {
        poner();
        media.classList.remove('gx-sale-izq', 'gx-sale-der');
      }, 160);
    } else poner();
  }

  function lbMover(dir) {
    if (!lbLista.length) return;
    lbPos = (lbPos + dir + lbLista.length) % lbLista.length;
    lbMostrar(dir);
  }

  function abrirLightbox(id, origen) {
    if (!lb || !porId[id]) return;
    if (lbCerrando) { clearTimeout(lbCerrando); lbCerrando = null; }
    lbLista = listaVisible();
    if (lbLista.indexOf(id) < 0) lbLista = fotos.map(function (f) { return f.id; });
    lbPos = Math.max(0, lbLista.indexOf(id));
    lbOrigen = origen || document.activeElement;
    lb.hidden = false;
    document.documentElement.classList.add('gx-lb-on');
    try { if (window.lenis && window.lenis.stop) window.lenis.stop(); } catch (e) { /* sin Lenis */ }
    lbMostrar(0);
    requestAnimationFrame(function () { lb.classList.add('is-abierto'); });
    var cerrar = $('[data-gx-lb-cerrar]', lb);
    if (cerrar) cerrar.focus({ preventScroll: true });
  }

  function cerrarLightbox() {
    if (!lb || lb.hidden) return;
    lb.classList.remove('is-abierto');
    document.documentElement.classList.remove('gx-lb-on');
    try { if (window.lenis && window.lenis.start) window.lenis.start(); } catch (e) { /* sin Lenis */ }
    lbCerrando = setTimeout(function () { lb.hidden = true; lbCerrando = null; }, reducido ? 0 : 250);
    if (lbOrigen && lbOrigen.focus) lbOrigen.focus({ preventScroll: true });
  }

  function iniciarLightbox() {
    if (!lb) return;
    $('[data-gx-lb-cerrar]', lb).addEventListener('click', cerrarLightbox);
    $('[data-gx-lb-prev]', lb).addEventListener('click', function () { lbMover(-1); });
    $('[data-gx-lb-next]', lb).addEventListener('click', function () { lbMover(1); });

    // clic en el fondo (fuera de la foto y de los botones) = cerrar
    $('[data-gx-lb-escena]', lb).addEventListener('click', function (e) {
      if (e.target === e.currentTarget && !arrastro) cerrarLightbox();
    });

    lb.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); cerrarLightbox(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); lbMover(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); lbMover(-1); }
      else if (e.key === 'Tab') {
        // foco atrapado dentro del diálogo
        var f = lbFoco();
        if (!f.length) return;
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
      }
    });

    // Deslizar con el dedo (pointer events; también funciona con mouse)
    var escena = $('[data-gx-lb-escena]', lb);
    var x0 = null, y0 = 0, arrastro = false;
    escena.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      x0 = e.clientX; y0 = e.clientY; arrastro = false;
    });
    escena.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        arrastro = true;
        lbMover(dx < 0 ? 1 : -1);
        setTimeout(function () { arrastro = false; }, 50);
      }
    });
    escena.addEventListener('pointercancel', function () { x0 = null; });

    window.addEventListener('resize', function () { if (!lb.hidden) lbMostrar(0); });
  }

  /* =================================================================
     3. CINTA DE FOTOS (carrusel infinito, solo CSS para moverse)
     ================================================================= */
  function armarCinta() {
    var pista = $('[data-gx-cinta-pista]');
    if (!pista || !fotos.length) return;
    var ids = (C.carrusel && C.carrusel.length) ? C.carrusel : fotos.map(function (f) { return f.id; });
    var lista = ids.map(function (id) { return porId[id]; }).filter(Boolean);
    var grupo = lista.map(function (f) {
      return '<div class="gx-cinta-item">' + htmlMedia(f, { alt: '' }) + '</div>';
    }).join('');
    // dos copias idénticas: la animación mueve -50% y vuelve sin salto
    pista.innerHTML = '<div class="gx-cinta-grupo">' + grupo + '</div><div class="gx-cinta-grupo">' + grupo + '</div>';
    // velocidad pareja (~45 px/s) sin importar cuántas fotos haya
    var ancho = lista.reduce(function (a, f) { var d = dim(f); return a + 210 * d[0] / d[1] + 16; }, 0);
    pista.style.setProperty('--gx-dur', Math.max(30, Math.round(ancho / 45)) + 's');
    activarFundido(pista);
  }

  /* =================================================================
     4. ANTES / DESPUÉS
     ================================================================= */
  function iniciarAntesDespues() {
    var marco = $('[data-gx-ad]');
    if (!marco) return;
    var par = (C.antesDespues || [])[0];
    if (par) {
      var a = $('[data-gx-ad-antes]', marco), d = $('[data-gx-ad-despues]', marco);
      if (par.antes && a) a.src = RUTA + par.antes + '.webp';
      if (par.despues && d) d.src = RUTA + par.despues + '.webp';
      var t = $('[data-gx-ad-titulo]');
      if (t && par.titulo) t.textContent = par.titulo;
      var ilus = $('[data-gx-ad-ilus]');
      if (ilus) ilus.hidden = par.provisoria === false;
    }
    var manija = $('[data-gx-ad-manija]', marco);
    var pos = 50;
    var poner = function (p) {
      pos = Math.max(0, Math.min(100, p));
      marco.style.setProperty('--gx-pos', pos + '%');
      if (manija) {
        var r = Math.round(pos);
        manija.setAttribute('aria-valuenow', String(r));
        manija.setAttribute('aria-valuetext', r + ' % antes, ' + (100 - r) + ' % después');
      }
    };
    var desdeEvento = function (e) {
      var r = marco.getBoundingClientRect();
      poner((e.clientX - r.left) / r.width * 100);
    };
    var activo = false, xIni = 0, yIni = 0, decidido = false;
    marco.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      activo = true; decidido = e.pointerType === 'mouse'; xIni = e.clientX; yIni = e.clientY;
      if (decidido) {
        marco.classList.add('is-arrastrando');
        try { marco.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
        desdeEvento(e);
      }
    });
    marco.addEventListener('pointermove', function (e) {
      if (!activo) return;
      if (!decidido) {
        // en pantallas táctiles: si el gesto es horizontal, arrastra; si es vertical, deja scrollear
        var dx = Math.abs(e.clientX - xIni), dy = Math.abs(e.clientY - yIni);
        if (dx < 6 && dy < 6) return;
        if (dy > dx) { activo = false; return; }
        decidido = true;
        marco.classList.add('is-arrastrando');
        try { marco.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
      }
      desdeEvento(e);
    });
    var soltar = function (e) {
      if (activo && !decidido && e.type === 'pointerup') desdeEvento(e); // toque simple = saltar ahí
      activo = false; decidido = false; marco.classList.remove('is-arrastrando');
    };
    marco.addEventListener('pointerup', soltar);
    marco.addEventListener('pointercancel', soltar);
    if (manija) {
      manija.addEventListener('keydown', function (e) {
        var paso = e.shiftKey ? 10 : 5, n = null;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') n = pos - paso;
        else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') n = pos + paso;
        else if (e.key === 'PageDown') n = pos - 20;
        else if (e.key === 'PageUp') n = pos + 20;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = 100;
        if (n !== null) { e.preventDefault(); poner(n); }
      });
    }
    poner(50);
  }

  /* =================================================================
     5. INSTAGRAM 3×3
     ================================================================= */
  function armarInstagram() {
    var box = $('[data-gx-ig]');
    var m = C.marca || {};
    var url = m.instagramUrl || 'https://www.instagram.com/palserseguridad';
    var usuario = '@' + (m.instagram || 'palserseguridad');
    var link = $('[data-gx-ig-link]');
    if (link) link.href = url;
    var u = $('[data-gx-ig-usuario]');
    if (u) u.textContent = usuario;
    if (!box || !fotos.length) return;
    // fotos elegidas en config (instagramFotos) o 9 variadas por defecto
    var ids = (C.instagramFotos && C.instagramFotos.length) ? C.instagramFotos : ['f01', 'f13', 'f17', 'f02', 'f15', 'f22', 'f06', 'f12', 'f19'];
    var lista = ids.map(function (id) { return porId[id]; }).filter(Boolean).slice(0, 9);
    box.innerHTML = lista.map(function (f) {
      return '<a class="gx-ig-tile" href="' + esc(url) + '" target="_blank" rel="noopener" aria-label="' +
        esc(f.titulo) + ' — ver ' + esc(usuario) + ' en Instagram (se abre en otra pestaña)">' +
        htmlMedia(f, { alt: '' }) +
        '<svg class="gx-ig-ico" aria-hidden="true"><use href="assets/icons.svg#instagram"/></svg></a>';
    }).join('');
    activarFundido(box);
  }

  /* ---------- Arranque ---------- */
  function iniciar() {
    armarFiltros();
    armarGaleria();
    iniciarLightbox();
    armarCinta();
    iniciarAntesDespues();
    armarInstagram();
    // API mínima por si otra sección quiere abrir una foto en grande
    window.abrirFotoPalser = function (id) { abrirLightbox(id); };
  }

  // fotos-blur.js trae los placeholders y las medidas; si no está, se carga acá
  if (window.PALSER_BLUR) iniciar();
  else {
    var s = document.createElement('script');
    s.src = 'assets/js/fotos-blur.js';
    s.onload = iniciar;
    s.onerror = iniciar;
    document.head.appendChild(s);
  }
})();
