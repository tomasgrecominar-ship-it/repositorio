/* =====================================================================
   Palser Seguridad — Secciones nuevas (AGENTE 3)
   Cotizador "Armá tu kit" + JS de: alerta, servicios, monitoreo, marcas,
   reel, testimonios, tips (modal), cobertura, garantía y CTA final.
   Todos los datos salen de window.PALSER_CONFIG (assets/js/config.js).
   Cada bloque se activa solo si su sección existe en la página.
   ===================================================================== */
(function () {
  'use strict';

  /* =================================================================
     0. UTILIDADES COMUNES
     ================================================================= */
  const C = window.PALSER_CONFIG || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const raiz = document.documentElement;

  const reducido = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const conexion = navigator.connection || {};
  const gamaBaja = reducido || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory && navigator.deviceMemory <= 2) || !!conexion.saveData;
  const punteroFino = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (gamaBaja) raiz.classList.add('sx-lite');

  /** Escapa texto para meterlo en HTML generado. */
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Datos de una foto de config por id ("f01"): rutas grande/chica y alt. */
  function foto(id) {
    const f = (C.fotos || []).find((x) => x.id === id);
    if (!f) return null;
    const base = 'public/fotos/web/' + f.archivo;
    return { grande: base + '.webp', chica: base + '-600.webp', alt: f.alt || f.titulo || '' };
  }

  /** Si una imagen falla, se oculta y queda el fondo degradado del contenedor. */
  function vigilarImg(img) {
    if (!img) return;
    const fallo = () => { img.classList.add('sx-img-error'); };
    img.addEventListener('error', fallo);
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fallo();
  }

  /** Link de WhatsApp (usa analytics.js si está). */
  const linkWA = (msg) => (window.linkWhatsApp ? window.linkWhatsApp(msg)
    : 'https://wa.me/' + (C.whatsapp || '') + '?text=' + encodeURIComponent(msg || C.mensajeBase || ''));
  const lead = (etiqueta, extra) => { try { window.registrarLead && window.registrarLead(etiqueta, extra); } catch (e) { /* nunca rompe */ } };
  const activarWA = (el) => { window.activarBotonesWA && window.activarBotonesWA(el); };

  const svgIco = (nombre, clase) => `<svg class="ico${clase ? ' ' + clase : ''}" aria-hidden="true"><use href="assets/icons.svg#${esc(nombre)}"/></svg>`;

  /** Aparición al hacer scroll para lo que se genera con JS (main.js ya leyó sus .reveal). */
  const ioAparece = ('IntersectionObserver' in window && !reducido)
    ? new IntersectionObserver((ents) => ents.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('sx-visible'); ioAparece.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    : null;
  function aparecer(els) {
    els.forEach((el) => { if (ioAparece) ioAparece.observe(el); else el.classList.add('sx-visible'); });
  }

  /** Pausa animaciones CSS de una sección cuando no está en pantalla (clase .sx-pausa). */
  function pausarFueraDePantalla(el, alCambiar) {
    if (!el || !('IntersectionObserver' in window)) { if (alCambiar) alCambiar(true); return; }
    new IntersectionObserver((ents) => ents.forEach((e) => {
      el.classList.toggle('sx-pausa', !e.isIntersecting);
      if (alCambiar) alCambiar(e.isIntersecting);
    }), { rootMargin: '100px 0px' }).observe(el);
  }

  /* =================================================================
     1. BARRA DE ALERTA SUPERIOR
     (el arranque está inline en parts/alerta.html; acá: cerrar,
      ocultar al bajar y mantener --alerta-h actualizada)
     ================================================================= */
  (function alerta() {
    const el = $('#sx-alerta');
    if (!el) { raiz.style.setProperty('--alerta-h', '0px'); return; }
    let oculta = false;
    const fijarAltura = () => raiz.style.setProperty('--alerta-h', oculta ? '0px' : el.offsetHeight + 'px');
    fijarAltura();
    if ('ResizeObserver' in window) new ResizeObserver(fijarAltura).observe(el);
    else window.addEventListener('resize', fijarAltura);

    // Al bajar se esconde (deja más lugar en el celular); vuelve arriba de todo.
    const alScroll = () => {
      const debe = window.scrollY > 80;
      if (debe !== oculta) {
        oculta = debe;
        el.classList.toggle('sx-alerta--oculta', oculta);
        el.toggleAttribute('inert', oculta);
        fijarAltura();
      }
    };
    window.addEventListener('scroll', alScroll, { passive: true });
    alScroll();

    const btn = $('#sx-alerta-cerrar');
    if (btn) btn.addEventListener('click', () => {
      try { sessionStorage.setItem('palser_alerta_cerrada', '1'); } catch (e) { /* modo privado */ }
      raiz.style.setProperty('--alerta-h', '0px');
      el.classList.add('sx-alerta--cerrada');
      window.removeEventListener('scroll', alScroll);
      // pasar el foco a algo lógico (el contenido) para no perderlo
      const destino = $('#navbar a, #navbar button') || $('#contenido');
      setTimeout(() => {
        el.remove();
        if (destino && destino.focus) destino.focus({ preventScroll: true });
      }, reducido ? 0 : 320);
    });
  })();

  /* =================================================================
     2. SERVICIOS EN DETALLE (tarjetas desde config + tilt 3D)
     ================================================================= */
  (function servicios() {
    const grid = $('[data-sx-servicios]');
    const lista = C.servicios || [];
    if (!grid || !lista.length) return;

    grid.innerHTML = lista.map((s, i) => {
      const f = foto(s.foto);
      const img = f ? `<img class="sx-img" src="${esc(f.chica)}" srcset="${esc(f.chica)} 600w, ${esc(f.grande)} 1600w" sizes="(min-width: 1280px) 400px, (min-width: 768px) 50vw, 100vw" width="600" height="400" alt="${esc(f.alt)}" loading="lazy" decoding="async">` : '';
      const incluye = (s.incluye || []).map((t) => `<li>${svgIco('check')}<span>${esc(t)}</span></li>`).join('');
      return `<article class="sx-serv sx-aparece" style="--d:${(i % 3) * 90}ms" id="servicio-${esc(s.id)}">
        <div class="sx-serv-in">
          <div class="sx-serv-media">${img}<!-- REEMPLAZAR por foto real -->
            <span class="sx-serv-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
            <span class="sx-serv-ico">${svgIco(s.icono || 'shield-check')}</span>
          </div>
          <div class="sx-serv-body">
            <h3 class="sx-serv-nombre">${esc(s.nombre)}</h3>
            <p class="sx-serv-resumen">${esc(s.resumen)}</p>
            ${incluye ? `<p class="sx-serv-incl-t">Qué incluye</p><ul class="sx-serv-incl">${incluye}</ul>` : ''}
            <a class="btn btn-primary sx-serv-btn" href="${esc(linkWA(s.mensaje))}" data-wa="${esc(s.mensaje || C.mensajeBase || '')}" data-wa-label="Servicio: ${esc(s.nombre)}">
              ${svgIco('whatsapp', 'h-5 w-5')} Consultar por WhatsApp
            </a>
          </div>
          <span class="sx-serv-brillo" aria-hidden="true"></span>
        </div>
      </article>`;
    }).join('');
    $$('img', grid).forEach(vigilarImg);
    activarWA(grid);
    aparecer($$('.sx-aparece', grid));

    // Tilt 3D sutil: solo escritorio con mouse y sin reduced-motion
    if (!punteroFino || reducido) return;
    $$('.sx-serv', grid).forEach((card) => {
      const inner = $('.sx-serv-in', card);
      let raf = 0;
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;   // 0..1
        const y = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          inner.style.transform = `rotateX(${((0.5 - y) * 7).toFixed(2)}deg) rotateY(${((x - 0.5) * 9).toFixed(2)}deg) translateZ(0)`;
          inner.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
          inner.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        });
      });
      card.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); inner.style.transform = ''; });
    });
  })();

  /* =================================================================
     3. MAPA ESTILIZADO DE ZONA NORTE (SVG propio, sin Google)
     Lo usan "monitoreo" (mini) y la fachada de "cobertura" (grande).
     Coordenadas aproximadas de cada localidad (solo para dibujar).
     ================================================================= */
  const COORDS = {
    'Vicente López': [-34.527, -58.475], 'Olivos': [-34.510, -58.490], 'Martínez': [-34.490, -58.502],
    'San Isidro': [-34.471, -58.513], 'San Fernando': [-34.442, -58.558], 'Tigre': [-34.426, -58.580],
    'Nordelta': [-34.405, -58.640], 'Benavídez': [-34.412, -58.690], 'Escobar': [-34.348, -58.794],
    'Garín': [-34.420, -58.760], 'Ingeniero Maschwitz': [-34.380, -58.740], 'Pilar': [-34.458, -58.914],
    'Del Viso': [-34.450, -58.800], 'San Martín': [-34.575, -58.537], 'Malvinas Argentinas': [-34.495, -58.700],
    'San Miguel': [-34.543, -58.712], 'José C. Paz': [-34.515, -58.768], 'Tres de Febrero': [-34.600, -58.565],
  };
  // dónde va el nombre de cada punto para que no se pisen (por defecto arriba)
  const ETIQUETAS = { 'San Fernando': 'izq', 'San Isidro': 'izq', 'Vicente López': 'izq', 'Olivos': 'izq', 'Martínez': 'izq', 'San Martín': 'abajo', 'San Miguel': 'abajo' };
  const MAPA = { lngMin: -58.98, lngMax: -58.40, latMax: -34.30, latMin: -34.62, w: 600, h: 380 };
  const px = (lat, lng) => [
    +((lng - MAPA.lngMin) / (MAPA.lngMax - MAPA.lngMin) * MAPA.w).toFixed(1),
    +((MAPA.latMax - lat) / (MAPA.latMax - MAPA.latMin) * MAPA.h).toFixed(1),
  ];
  const linea = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + px(p[0], p[1]).join(' ')).join(' ');

  function dibujarMapa(cont, grande) {
    const costa = [[-34.62, -58.40], [-34.56, -58.43], [-34.53, -58.462], [-34.50, -58.49], [-34.47, -58.52], [-34.445, -58.55], [-34.415, -58.575], [-34.39, -58.62], [-34.36, -58.70], [-34.33, -58.77], [-34.30, -58.82]];
    const agua = linea(costa) + ` L${MAPA.w} 0 L${MAPA.w} ${MAPA.h} Z`;
    const rutas = [
      [[-34.62, -58.50], [-34.55, -58.54], [-34.49, -58.63], [-34.45, -58.72], [-34.44, -58.78], [-34.46, -58.92]], // Panamericana ramal Pilar
      [[-34.45, -58.72], [-34.40, -58.76], [-34.34, -58.80]], // ramal Escobar
      [[-34.62, -58.60], [-34.55, -58.68], [-34.52, -58.77]],  // hacia San Miguel / J. C. Paz
    ];
    const locs = (C.zona && C.zona.localidades) || Object.keys(COORDS).slice(0, 9);
    const puntos = locs.filter((n) => COORDS[n]).map((n, i) => {
      const [x, y] = px(COORDS[n][0], COORDS[n][1]);
      const lado = ETIQUETAS[n] || 'arriba';
      const [tx, ty, ta] = lado === 'izq' ? [x - 11, y + 4, 'end'] : lado === 'abajo' ? [x, y + 22, 'middle'] : [x, y - 14, 'middle'];
      const etiqueta = grande ? `<text x="${tx}" y="${ty}" text-anchor="${ta}" class="sx-mapa-txt">${esc(n)}</text>` : '';
      return `<g class="sx-mapa-punto" style="--d:${(i * 0.37).toFixed(2)}s"><circle class="sx-mapa-onda" cx="${x}" cy="${y}" r="${grande ? 5 : 8}"/><circle class="sx-mapa-nucleo" cx="${x}" cy="${y}" r="${grande ? 5 : 9}"/>${etiqueta}</g>`;
    }).join('');
    cont.innerHTML = `<svg viewBox="0 0 ${MAPA.w} ${MAPA.h}" preserveAspectRatio="xMidYMid slice" class="sx-mapa" focusable="false">
      <defs>
        <pattern id="sx-grid-${grande ? 'g' : 'm'}" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="rgba(199,203,209,.07)" stroke-width="1"/></pattern>
        <radialGradient id="sx-halo-${grande ? 'g' : 'm'}" cx="55%" cy="55%" r="60%"><stop offset="0" stop-color="rgba(227,16,27,.20)"/><stop offset="1" stop-color="rgba(227,16,27,0)"/></radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="#0d0f14"/>
      <rect width="100%" height="100%" fill="url(#sx-grid-${grande ? 'g' : 'm'})"/>
      <rect width="100%" height="100%" fill="url(#sx-halo-${grande ? 'g' : 'm'})"/>
      <path d="${agua}" class="sx-mapa-agua"/>
      <path d="${linea(costa)}" class="sx-mapa-costa"/>
      ${grande ? `<text x="${MAPA.w - 24}" y="${MAPA.h * 0.38}" text-anchor="end" class="sx-mapa-rio">Río de la Plata</text><text x="${px(-34.33, -58.62)[0]}" y="${px(-34.33, -58.62)[1]}" class="sx-mapa-rio">Delta</text>` : ''}
      ${rutas.map((r) => `<path d="${linea(r)}" class="sx-mapa-ruta"/>`).join('')}
      ${puntos}
      ${grande ? `<text x="${px(-34.605, -58.43)[0]}" y="${px(-34.605, -58.43)[1]}" text-anchor="end" class="sx-mapa-caba">CABA ↓</text>` : ''}
    </svg>`;
  }
  $$('[data-sx-mapa]').forEach((el) => dibujarMapa(el, el.dataset.sxMapa === 'grande'));

  /* =================================================================
     4. CENTRO DE MONITOREO (ilustrativo): pantallas, reloj en vivo
     ================================================================= */
  (function monitoreo() {
    const sec = $('#monitoreo');
    if (!sec) return;
    $$('.sx-cam[data-sx-foto]', sec).forEach((cam) => {
      const f = foto(cam.dataset.sxFoto);
      if (!f) return;
      const img = document.createElement('img');
      img.className = 'sx-img sx-cam-img';
      img.src = f.chica; img.alt = ''; img.width = 600; img.height = 400;
      img.loading = 'lazy'; img.decoding = 'async';
      cam.prepend(img);
      vigilarImg(img);
    });

    const relojes = $$('[data-sx-reloj]', sec);
    const fechas = $$('[data-sx-reloj-fecha]', sec);
    const dos = (n) => String(n).padStart(2, '0');
    const tic = () => {
      const d = new Date();
      const hora = `${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
      relojes.forEach((r) => { r.textContent = hora; });
      const f = `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} ${hora}`;
      fechas.forEach((r) => { r.textContent = f; });
    };
    let intervalo = 0;
    tic();
    pausarFueraDePantalla(sec, (visible) => {
      clearInterval(intervalo);
      if (visible) { tic(); intervalo = setInterval(tic, 1000); }
    });
  })();
  pausarFueraDePantalla($('#cta-final'));
  pausarFueraDePantalla($('#garantia'));
  pausarFueraDePantalla($('#cobertura'));

  /* =================================================================
     5. COTIZADOR "ARMÁ TU KIT" (sin precios → mensaje de WhatsApp)
     ================================================================= */
  (function cotizador() {
    const form = $('#sx-coti-form');
    if (!form) return;
    const K = C.cotizador || {};
    const lugares = K.lugares && K.lugares.length ? K.lugares : ['Casa', 'Comercio', 'Oficina / empresa'];
    const min = Number(K.camarasMin) || 1;
    const max = Number(K.camarasMax) || 16;
    const def = Math.min(max, Math.max(min, Number(K.camarasDefault) || 4));
    const iconosLugar = [['depar', 'building-2'], ['comerc', 'store'], ['oficina', 'building-2'], ['empresa', 'building-2'], ['barrio', 'users'], ['consorcio', 'users'], ['casa', 'house']];
    const icoLugar = (t) => { const k = iconosLugar.find((p) => t.toLowerCase().includes(p[0])); return k ? k[1] : 'map-pin'; };

    // Chips de lugar
    const cajaLugares = $('[data-sx-lugares]', form);
    cajaLugares.innerHTML = lugares.map((l, i) => `<label class="sx-chip"><input type="radio" name="lugar" value="${esc(l)}"${i === 0 ? ' checked' : ''}><span>${svgIco(icoLugar(l))}${esc(l)}</span></label>`).join('');

    // Slider de cámaras
    const slider = $('#sx-coti-camaras');
    const num = $('#sx-coti-camaras-num');
    slider.min = min; slider.max = max; slider.value = def;
    $('#sx-coti-min').textContent = min;
    $('#sx-coti-max').textContent = max + '+';

    // Localidades
    const sel = $('#sx-coti-localidad');
    const otra = $('#sx-coti-otra');
    const locs = (C.zona && C.zona.localidades) || [];
    sel.insertAdjacentHTML('beforeend', locs.map((l) => `<option value="${esc(l)}">${esc(l)}</option>`).join('') + '<option value="__otra">Otra localidad</option>');

    // Mini grilla de cámaras del resumen
    const camgrid = $('#sx-coti-camgrid');
    camgrid.innerHTML = Array.from({ length: max }, () => `<span>${svgIco('cctv')}</span>`).join('');
    const camIcos = $$('span', camgrid);

    const resumen = $('#sx-coti-resumen');
    const enviar = $('#sx-coti-enviar');
    const respaldo = $('#sx-coti-respaldo');
    const respaldoLink = $('#sx-coti-respaldo-link');

    function leer() {
      const fd = new FormData(form);
      const n = Number(slider.value);
      let loc = fd.get('localidad') || '';
      if (loc === '__otra') loc = (fd.get('otra') || '').toString().trim();
      return {
        lugar: fd.get('lugar') || lugares[0],
        camarasN: n,
        camaras: n >= max ? `${max} o más` : String(n),
        alarma: fd.get('alarma') || 'Sí',
        celular: fd.get('celular') || 'Sí',
        localidad: loc,
      };
    }

    function mensaje(d) {
      const lineas = [
        'Hola Palser, armé mi kit en la web:',
        `• Lugar: ${d.lugar}`,
        `• Cámaras: ${d.camaras}`,
        `• Alarma: ${d.alarma}`,
        `• Ver desde el celular: ${d.celular}`,
      ];
      if (d.localidad) lineas.push(`• Localidad: ${d.localidad}`);
      lineas.push('¿Me pasan un presupuesto?');
      return lineas.join('\n');
    }

    function actualizar() {
      const d = leer();
      // número grande + relleno del slider
      num.textContent = d.camarasN >= max ? max + '+' : d.camarasN;
      slider.setAttribute('aria-valuetext', d.camaras + (d.camarasN === 1 ? ' cámara' : ' cámaras'));
      slider.style.setProperty('--p', ((d.camarasN - min) / Math.max(1, max - min) * 100).toFixed(1) + '%');
      camIcos.forEach((s, i) => s.classList.toggle('on', i < d.camarasN));
      // resumen
      const set = (k, v) => { const dd = $(`[data-r="${k}"]`, resumen); if (dd && dd.textContent !== v) dd.textContent = v; };
      set('lugar', d.lugar);
      set('camaras', d.camaras);
      set('alarma', d.alarma);
      set('celular', d.celular);
      set('localidad', d.localidad || 'A definir');
      // link siempre listo (el botón es un <a> real: funciona aunque window.open esté bloqueado)
      const url = linkWA(mensaje(d));
      enviar.href = url;
      respaldoLink.href = url;
      return d;
    }

    sel.addEventListener('change', () => {
      const esOtra = sel.value === '__otra';
      otra.hidden = !esOtra;
      if (esOtra) otra.focus();
    });
    form.addEventListener('input', actualizar);
    form.addEventListener('change', actualizar);
    form.addEventListener('submit', (e) => e.preventDefault());

    enviar.addEventListener('click', () => {
      const d = actualizar();
      lead('Cotizador', { lugar: d.lugar, camaras: d.camarasN, alarma: d.alarma, celular: d.celular, localidad: d.localidad || '' });
      respaldo.hidden = false;
    });
    actualizar();
  })();

  /* =================================================================
     6. MARCAS (solo si hay marcas confirmadas en config)
     ================================================================= */
  (function marcas() {
    const sec = $('#marcas');
    const lista = (C.marcas || []).map((m) => (typeof m === 'string' ? m : m && m.nombre)).filter(Boolean);
    if (!sec || !lista.length) return;
    const ul = $('[data-sx-marcas]', sec);
    const items = lista.map((m) => `<li>${esc(m)}</li>`).join('');
    const animar = lista.length > 3 && !reducido;
    ul.innerHTML = items + (animar ? items.replace(/<li>/g, '<li aria-hidden="true">') : '');
    ul.classList.toggle('sx-marcas-lista--anim', animar);
    sec.hidden = false;
  })();

  /* =================================================================
     7. REEL DESTACADO (video local o foto + play → Instagram)
     ================================================================= */
  (function reel() {
    const pant = $('[data-sx-reel]');
    if (!pant) return;
    const R = C.reel || {};
    const M = C.marca || {};
    const url = R.url || M.instagramUrl || 'https://www.instagram.com/';
    const f = foto(R.foto || 'f20') || foto('f12');
    const poster = R.poster || (f ? f.chica : '');
    $$('[data-sx-ig]').forEach((a) => { a.href = M.instagramUrl || url; });
    if (M.instagram) $$('[data-sx-ig-user]').forEach((s) => { s.textContent = '@' + M.instagram; });

    const icoPlay = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
    if (R.video) {
      pant.innerHTML = `<video class="sx-reel-video" preload="none" playsinline loop ${poster ? `poster="${esc(poster)}"` : ''} src="${esc(R.video)}" aria-label="Reel de trabajos de Palser"></video>
        <button type="button" class="sx-reel-play" aria-label="Reproducir el reel">${icoPlay}</button>`;
      const v = $('video', pant);
      const b = $('button', pant);
      b.addEventListener('click', () => {
        v.controls = true;
        const p = v.play();
        b.hidden = true;
        if (p && p.catch) p.catch(() => { b.hidden = false; });
      });
      v.addEventListener('pause', () => { if (!v.seeking) b.hidden = false; });
      v.addEventListener('play', () => { b.hidden = true; });
      // si sale de pantalla, se pausa
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((e) => { if (!e[0].isIntersecting && !v.paused) v.pause(); }, { threshold: 0.1 }).observe(v);
      }
    } else {
      pant.innerHTML = `${poster ? `<img class="sx-img sx-reel-img" src="${esc(poster)}" width="600" height="1067" alt="${esc(f ? f.alt : 'Trabajo de Palser Seguridad')}" loading="lazy" decoding="async">` : ''}
        <!-- REEMPLAZAR por un reel real -->
        <a class="sx-reel-play" href="${esc(url)}" target="_blank" rel="noopener" aria-label="Ver el reel en Instagram (se abre en otra pestaña)">${icoPlay}</a>`;
      vigilarImg($('img', pant));
    }
  })();

  /* =================================================================
     8. TESTIMONIOS (carrusel con scroll-snap, flechas y teclado)
     ================================================================= */
  (function testimonios() {
    const car = $('[data-sx-carrusel]');
    if (!car) return;
    const pista = $('[data-sx-pista]', car);
    const lista = (C.testimonios || []).filter((t) => t && t.texto);

    // Si hay reseñas reales en config, reemplazan a los marcadores.
    if (lista.length) {
      pista.innerHTML = lista.map((t) => {
        const n = Math.max(0, Math.min(5, Math.round(Number(t.estrellas) || 5)));
        const estrellas = Array.from({ length: 5 }, (_, i) => `<svg class="${i < n ? 'on' : ''}"><use href="#sx-star"/></svg>`).join('');
        const inicial = (t.nombre || '?').trim().charAt(0).toUpperCase();
        return `<li class="sx-testi-card">
          <div class="sx-estrellas" role="img" aria-label="${n} de 5 estrellas">${estrellas}</div>
          <blockquote class="sx-testi-texto">“${esc(t.texto)}”</blockquote>
          <p class="sx-testi-autor"><span class="sx-testi-avatar" aria-hidden="true">${esc(inicial)}</span><span>${esc(t.nombre || 'Cliente')}${t.localidad ? `<small>${esc(t.localidad)}</small>` : ''}</span></p>
        </li>`;
      }).join('');
      const sub = $('#testimonios .section-sub');
      if (sub) sub.textContent = 'Experiencias de vecinos y comercios de Zona Norte que ya trabajaron con nosotros.';
    }

    const prev = $('[data-sx-prev]', car);
    const next = $('[data-sx-next]', car);
    const pos = $('[data-sx-pos]', car);
    const comportamiento = reducido ? 'auto' : 'smooth';
    const paso = () => {
      const card = pista.firstElementChild;
      if (!card) return pista.clientWidth;
      const gap = parseFloat(getComputedStyle(pista).columnGap) || 0;
      return card.getBoundingClientRect().width + gap;
    };
    const mover = (dir) => pista.scrollBy({ left: dir * paso(), behavior: comportamiento });

    let raf = 0;
    const estado = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const maxScroll = pista.scrollWidth - pista.clientWidth;
        const todoVisible = maxScroll <= 2;
        car.classList.toggle('sx-car--estatico', todoVisible);
        prev.disabled = pista.scrollLeft <= 2;
        next.disabled = pista.scrollLeft >= maxScroll - 2;
        const total = pista.children.length;
        const i = Math.min(total, Math.round(pista.scrollLeft / paso()) + 1);
        if (pos) pos.textContent = todoVisible ? '' : `${i} / ${total}`;
      });
    };
    prev.addEventListener('click', () => mover(-1));
    next.addEventListener('click', () => mover(1));
    pista.addEventListener('scroll', estado, { passive: true });
    window.addEventListener('resize', estado);
    pista.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); mover(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); mover(-1); }
      else if (e.key === 'Home') { e.preventDefault(); pista.scrollTo({ left: 0, behavior: comportamiento }); }
      else if (e.key === 'End') { e.preventDefault(); pista.scrollTo({ left: pista.scrollWidth, behavior: comportamiento }); }
    });
    estado();
  })();

  /* =================================================================
     9. TIPS DE SEGURIDAD + MODAL ACCESIBLE
     ================================================================= */
  (function tips() {
    const grid = $('[data-sx-tips]');
    const modal = $('#sx-modal-tips');
    if (!grid) return;

    // Config manda: si hay tips en config, se regeneran las tarjetas (el HTML estático es respaldo/SEO).
    const lista = C.tips || [];
    if (lista.length) {
      const icos = { vacaciones: 'house', camaras: 'cctv', comercio: 'store' };
      grid.innerHTML = lista.map((t, i) => `<article class="sx-tip sx-aparece" style="--d:${i * 90}ms" data-tip="${esc(t.id)}">
          <span class="sx-tip-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
          <div class="sx-tip-ico">${svgIco(t.icono || icos[t.id] || 'lightbulb')}</div>
          <h3 class="sx-tip-titulo">${esc(t.titulo)}</h3>
          <p class="sx-tip-resumen">${esc(t.resumen)}</p>
          <ul class="sx-tip-puntos">${(t.puntos || []).map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
          <button type="button" class="sx-tip-btn" data-sx-tip-abrir>Leer el tip completo ${svgIco('arrow-right')}</button>
        </article>`).join('');
      aparecer($$('.sx-aparece', grid));
    }
    if (!modal) return;

    const titulo = $('#sx-modal-titulo', modal);
    const resumen = $('#sx-modal-resumen', modal);
    const puntos = $('#sx-modal-puntos', modal);
    const wa = $('#sx-modal-wa', modal);
    const panel = $('.sx-modal-panel', modal);
    panel.setAttribute('data-lenis-prevent', ''); // que la rueda del mouse funcione dentro con Lenis
    let origen = null;
    let tipActual = '';

    const focoables = () => $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', panel).filter((el) => el.offsetParent !== null);

    function abrir(art, boton) {
      origen = boton || document.activeElement;
      tipActual = art.dataset.tip || '';
      const t = $('.sx-tip-titulo', art).textContent.trim();
      titulo.textContent = t;
      resumen.textContent = ($('.sx-tip-resumen', art) || {}).textContent || '';
      puntos.innerHTML = $$('.sx-tip-puntos li', art).map((li) => `<li>${esc(li.textContent.trim())}</li>`).join('');
      wa.href = linkWA(`Hola Palser, leí el tip "${t}" y quiero asesoramiento`);
      modal.hidden = false;
      raiz.classList.add('sx-modal-abierto');
      if (window.lenis && window.lenis.stop) window.lenis.stop();
      requestAnimationFrame(() => {
        modal.classList.add('sx-modal--abierto');
        titulo.focus();
      });
      document.addEventListener('keydown', teclado);
    }

    function cerrar() {
      if (modal.hidden) return;
      modal.classList.remove('sx-modal--abierto');
      document.removeEventListener('keydown', teclado);
      raiz.classList.remove('sx-modal-abierto');
      if (window.lenis && window.lenis.start) window.lenis.start();
      setTimeout(() => { modal.hidden = true; }, reducido ? 0 : 220);
      if (origen && origen.focus) origen.focus();
    }

    function teclado(e) {
      if (e.key === 'Escape') { e.preventDefault(); cerrar(); return; }
      if (e.key !== 'Tab') return;
      const f = focoables();
      if (!f.length) return;
      const primero = f[0];
      const ultimo = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === primero || document.activeElement === titulo)) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
      else if (!panel.contains(document.activeElement)) { e.preventDefault(); primero.focus(); }
    }

    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sx-tip-abrir]');
      if (btn) abrir(btn.closest('.sx-tip'), btn);
    });
    $$('[data-sx-modal-cerrar]', modal).forEach((b) => b.addEventListener('click', cerrar));
    wa.addEventListener('click', () => lead('Tip: ' + tipActual));
  })();

  /* =================================================================
     10. ZONA DE COBERTURA (lista + fachada del mapa de Google)
     ================================================================= */
  (function cobertura() {
    const sec = $('#cobertura');
    if (!sec) return;
    const Z = C.zona || {};
    const ul = $('[data-sx-localidades]', sec);
    if (ul && Z.localidades && Z.localidades.length) {
      ul.innerHTML = Z.localidades.map((l) => `<li>${svgIco('map-pin')}${esc(l)}</li>`).join('');
    } else if (ul) {
      $$('li', ul).forEach((li) => li.insertAdjacentHTML('afterbegin', svgIco('map-pin')));
    }
    if (Z.nombre) $$('[data-sx-zona-nombre]', sec).forEach((s) => { s.textContent = Z.nombre; });

    const caja = $('[data-sx-mapa-google]', sec);
    const btn = $('[data-sx-ver-mapa]', sec);
    if (!caja || !btn) return;
    btn.addEventListener('click', () => {
      const lugar = `${Z.nombre || 'Zona Norte'}, Buenos Aires`;
      const q = encodeURIComponent(lugar).replace(/%20/g, '+').replace(/%2C/g, ',');
      caja.innerHTML = `<iframe class="sx-cob-iframe" src="https://www.google.com/maps?q=${q}&amp;output=embed" title="Mapa de ${esc(lugar)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
        <a class="sx-cob-abrir" href="https://www.google.com/maps?q=${q}" target="_blank" rel="noopener">Abrir en Google Maps ${svgIco('arrow-right')}</a>`;
      caja.classList.add('sx-cob-mapa--activo');
      const ifr = $('iframe', caja);
      if (ifr) ifr.focus();
    });
  })();

  /* =================================================================
     11. GARANTÍA y CTA FINAL (textos desde config + fotos)
     ================================================================= */
  (function garantiaYCta() {
    const G = C.garantia || {};
    $$('[data-sx-gar]').forEach((p) => { const v = G[p.dataset.sxGar]; if (v) p.textContent = v; });
    if (C.experienciaAnios) $$('[data-sx-anios]').forEach((s) => { s.textContent = C.experienciaAnios; });
    if (C.whatsappVisible) $$('[data-sx-wa-visible]').forEach((s) => { s.textContent = C.whatsappVisible; });

    // Imágenes estáticas con data-sx-foto: rutas desde config + respaldo si fallan
    $$('img.sx-img[data-sx-foto]').forEach((img) => {
      const f = foto(img.dataset.sxFoto);
      if (f && img.getAttribute('src') !== f.chica) {
        img.src = f.chica;
        img.srcset = `${f.chica} 600w, ${f.grande} 1600w`;
      }
      vigilarImg(img);
    });
  })();
})();
