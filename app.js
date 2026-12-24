{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const pesos = (n) => "$" + Math.round(n).toLocaleString("es-AR");
  const llano = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const buscarProd = (id) => PRODUCTOS.find(p => p.id === id), cat = (id) => CATEGORIAS.find(c => c.id === id);

  // Cada presentación (unidad, caja) se maneja como un artículo propio: "derby~1"
  const ARTICULOS = {};
  for (const p of PRODUCTOS) {
    const completo = p.nombre + (p.marca && !p.nombre.includes(p.marca) ? " " + p.marca : "");
    if (p.opciones) p.opciones.forEach(([n, v], i) => ARTICULOS[`${p.id}~${i}`] = { p, nombre: `${completo} (${n.toLowerCase()})`, precios: [[1, v]] });
    else ARTICULOS[p.id] = { p, nombre: completo, precios: p.precio == null ? [] : [[1, p.precio], ...(p.porCantidad || [])] };
  }
  const unitario = (a, n) => a.precios.reduce((v, [d, precio]) => n >= d ? precio : v, a.precios[0]?.[1] ?? null);

  /* ---------- piezas ---------- */
  const plato = (p) => `<div class="plato ${p.recorte ? p.borde || "" : "foto"}"><img src="${p.recorte || p.foto}" alt="${esc(p.nombre)}" loading="lazy"></div>`;
  const precioCorto = (p) => p.opciones ? "Desde " + pesos(Math.min(...p.opciones.map(o => o[1]))) : p.precio == null ? "A consultar" : pesos(p.precio);
  const ficha = (p) => `<a class="ficha" href="#/p/${p.id}">${plato(p)}<p class="marca-p">${esc(p.marca || cat(p.tipo).nombre)}</p><h3>${esc(p.nombre)}</h3><p class="det">${esc(p.detalle)}</p><p class="precio">${precioCorto(p)}${p.antes ? `<s>${pesos(p.antes)}</s>` : ""}${p.porCantidad ? `<small>${pesos(p.porCantidad.at(-1)[1])} c/u llevando ${p.porCantidad.at(-1)[0]}</small>` : ""}</p></a>`;
  const contador = (n, id, nombre) => `<div class="contador" data-id="${id}"><button type="button" data-d="-1" aria-label="Una unidad menos de ${esc(nombre)}">−</button><output>${n}</output><button type="button" data-d="1" aria-label="Una unidad más de ${esc(nombre)}">+</button></div>`;

  /* ---------- enlaces de contacto ---------- */
  const IG = "https://www.instagram.com/" + NEGOCIO.instagram + "/";
  const chat = (t) => NEGOCIO.whatsapp ? `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(t)}` : "https://ig.me/m/" + NEGOCIO.instagram;
  const contactos = (r) => {
    $$("[data-ig]", r).forEach(a => { a.href = IG; a.textContent = "@" + NEGOCIO.instagram; });
    if (NEGOCIO.whatsapp) $$("[data-fila-wa]", r).forEach(f => { f.hidden = false; const a = $("a", f); a.href = chat("Hola"); a.textContent = "+" + NEGOCIO.whatsapp; });
  };

  /* ---------- ventanas ---------- */
  const abrir = (d) => { if (!d.open) d.showModal(); };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-abrir]"), c = e.target.closest("[data-cerrar], dialog a[href^='#/']");
    if (a) abrir($("#" + a.dataset.abrir));
    if (c) c.closest("dialog")?.close();
    if (e.target.matches("dialog")) e.target.close();
  });

  /* ---------- pedido ---------- */
  let pedido = leer("pedido", {});
  for (const id in pedido) if (!ARTICULOS[id] || !(pedido[id] > 0)) delete pedido[id];
  let reloj;
  const avisar = (html) => { const a = $("#aviso"); a.innerHTML = html; a.classList.add("on"); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove("on"), 3200); };
  const cuentas = () => {
    let total = 0, lista = 0, unidades = 0, consultar = false;
    for (const [id, n] of Object.entries(pedido)) { const a = ARTICULOS[id], u = unitario(a, n); unidades += n; if (u == null) consultar = true; else { total += u * n; lista += a.precios[0][1] * n; } }
    return { total, ahorro: lista - total, unidades, consultar };
  };
  const pintar = () => {
    guardar("pedido", pedido);
    const c = cuentas(), hay = c.unidades > 0;
    $$("[data-cuenta]").forEach(e => { e.textContent = c.unidades; e.hidden = !hay; });
    $("[data-total]").textContent = c.total ? pesos(c.total) : "A consultar";
    $("#ahorro").textContent = [c.ahorro > 0 && `Ahorrás ${pesos(c.ahorro)} por cantidad.`, c.total && c.consultar && "Falta sumar los productos a consultar."].filter(Boolean).join(" ");
    $("#vacio").hidden = hay; $("#datos").hidden = !hay; $("#dp").hidden = !hay;
    $("#lineas").innerHTML = Object.entries(pedido).map(([id, n]) => {
      const a = ARTICULOS[id], u = unitario(a, n), sig = a.precios.find(([d]) => d > n);
      return `<div class="linea-p"><a href="#/p/${a.p.id}" aria-label="Ver ${esc(a.nombre)}">${plato(a.p)}</a><div><b>${esc(a.nombre)}</b><small>${u == null ? "Precio a consultar" : pesos(u) + " cada uno"}${sig ? `. Desde ${sig[0]}: ${pesos(sig[1])}` : ""}</small><div class="pie">${contador(n, id, a.nombre)}<button type="button" class="quitar" data-quitar="${id}" aria-label="Quitar ${esc(a.nombre)}">Quitar</button><b>${u == null ? "" : pesos(u * n)}</b></div></div></div>`;
    }).join("");
  };
  const sumar = (id, n) => {
    pedido[id] = Math.min(999, (pedido[id] || 0) + n); pintar();
    const a = ARTICULOS[id];
    avisar(`${plato(a.p)}<div>${esc(a.nombre)}. Llevás ${pedido[id]}.<br><button type="button" data-abrir="pedido">Ver mi pedido</button></div>`);
  };
  $("#lineas").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const id = b.dataset.quitar || b.parentElement.dataset.id, d = b.dataset.d;
    if (d) { pedido[id] = Math.min(999, pedido[id] + +d); if (pedido[id] < 1) delete pedido[id]; } else delete pedido[id];
    pintar();
    (d && $(`#lineas [data-id="${id}"] [data-d="${d}"]`) || $("#pedido [data-cerrar]")).focus();
  });

  /* ---------- mensajes ---------- */
  let texto = "";
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); $("#guia").textContent = "Copiado. Pegalo en el chat y envialo."; }
    catch { getSelection().selectAllChildren($("#texto")); $("#guia").textContent = "Mantené apretado el texto para copiarlo."; }
  };
  const preparar = (t) => {
    texto = t; $("#texto").textContent = t; $("#pedido").close();
    const wa = !!NEGOCIO.whatsapp, a = $("#abrir-chat");
    a.href = chat(t); a.textContent = wa ? "Enviar por WhatsApp" : "Copiar y abrir Instagram";
    $("#guia").textContent = wa ? "Se abre WhatsApp con el texto escrito. Solo falta enviarlo." : "Copiamos el texto y abrimos el chat de Instagram. Pegalo ahí y envialo.";
    abrir($("#mensaje"));
  };
  $("#abrir-chat").addEventListener("click", () => { if (!NEGOCIO.whatsapp) copiar(); });
  $("#copiar").addEventListener("click", copiar);
  $("#enviar").addEventListener("click", () => {
    const c = cuentas(), v = (s) => $(s).value.trim();
    preparar(["Hola, quiero hacer este pedido:\n", ...Object.entries(pedido).map(([id, n]) => { const u = unitario(ARTICULOS[id], n); return `- ${n} x ${ARTICULOS[id].nombre}: ${u == null ? "a consultar" : pesos(u * n)}`; }), " ",
      c.total && `Total sin envío: ${pesos(c.total)}${c.consultar ? " + productos a consultar" : ""}`, `Pago: ${$("[name=pago]:checked").value}`, Object.entries(pedido).some(([id, n]) => n > 2 && ARTICULOS[id].precios.length < 2) && "¿Me pasás el precio por cantidad?", v("#p-zona") && `Zona: ${v("#p-zona")}`, v("#p-nombre") && `Nombre: ${v("#p-nombre")}`, v("#p-nota") && `Aclaraciones: ${v("#p-nota")}`].filter(Boolean).join("\n"));
  });
  $("#datos").addEventListener("submit", (e) => { e.preventDefault(); $("#enviar").click(); });
  const campos = ["p-nombre", "p-zona", "p-nota"], previos = leer("datos", {});
  campos.forEach(i => { if (previos[i]) $("#" + i).value = previos[i]; });
  if (previos.pago) $(`[name=pago][value="${previos.pago}"]`)?.click();
  $("#datos").addEventListener("input", () => guardar("datos", { ...Object.fromEntries(campos.map(i => [i, $("#" + i).value])), pago: $("[name=pago]:checked").value }));

  /* ---------- buscador ---------- */
  const buscar = () => {
    const q = llano($("#buscar").value.trim()).split(/\s+/).filter(Boolean);
    const r = PRODUCTOS.filter(p => { const t = llano([p.nombre, p.marca, p.detalle, p.texto, cat(p.tipo).nombre].join(" ")); return q.every(x => (" " + t).split(/[^a-z0-9]+/).some(w => w.startsWith(x))); });
    $("#resultados").innerHTML = !q.length ? CATEGORIAS.map(c => `<a class="res" href="#/c/${c.id}">${plato(buscarProd(c.tapa))}<span><b>${esc(c.nombre)}</b></span></a>`).join("")
      : r.map(p => `<a class="res" href="#/p/${p.id}">${plato(p)}<span><b>${esc(p.nombre)}</b><small>${esc([p.marca, p.detalle].filter(Boolean).join(", "))}</small></span><span>${precioCorto(p)}</span></a>`).join("")
      || `<p>No encontramos ese producto. <a class="enlace" href="#/contacto">Preguntanos</a> y te decimos si lo conseguimos.</p>`;
  };
  $("#buscar").addEventListener("input", buscar);
  $("#form-buscar").addEventListener("submit", (e) => { e.preventDefault(); $("#resultados a")?.click(); });
  $("#abrir-buscar").addEventListener("click", () => { $("#buscar").value = ""; buscar(); abrir($("#buscador")); $("#buscar").focus(); });

  /* ---------- vistas ---------- */
  const vista = $("#vista"), barra = $("#barra");
  let limpiar = [];
  const mientras = (obj, ev, fn) => { obj.addEventListener(ev, fn, { passive: true }); limpiar.push(() => obj.removeEventListener(ev, fn)); };
  const videos = () => {
    const o = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => isIntersecting ? v.play().catch(() => { v.controls = true; }) : v.pause()), { threshold: .25 });
    $$("video", vista).forEach(v => { if (quieto) v.controls = true; else o.observe(v); });
    limpiar.push(() => o.disconnect());
  };

  const inicio = () => {
    vista.replaceChildren($("#t-inicio").content.cloneNode(true));
    // alto relativo, cuánto se abre con el scroll y si se oculta en el celular
    $("#fila-hero").innerHTML = [["rociador", 43, -4, 1], ["shampoo-violeta", 50, -3], ["combo-desinfectante", 58, -1], ["aftershave", 44, 2, 1], ["issue", 38, 3, 1], ["aceite", 29, 4]]
      .map(([id, h, x, pc], i) => { const p = buscarProd(id); return p ? `<a href="#/p/${id}" ${pc ? 'class="solo-pc"' : ""} style="--h:${h};--x:${x};--i:${i}"><img src="${p.recorte}" alt="${esc(p.nombre)}"></a>` : ""; }).join("");
    $("#cats").innerHTML = CATEGORIAS.map(c => { const n = PRODUCTOS.filter(p => p.tipo === c.id).length; return `<a class="cat" href="#/c/${c.id}"><b>${esc(c.nombre)}</b><small>${n} productos</small>${plato(buscarProd(c.tapa))}</a>`; }).join("");
    $("#destacados").innerHTML = DESTACADOS.map(buscarProd).filter(Boolean).map(ficha).join("");
    $("#combos").innerHTML = PRODUCTOS.filter(p => p.tipo === "combos").map(ficha).join("");
    contactos(vista);
    $$("[data-n]", vista).forEach(e => { e.textContent = PRODUCTOS.length; });
    $$("[data-precio]", vista).forEach(e => { e.textContent = precioCorto(buscarProd(e.dataset.precio)); });

    const portada = $("#portada"), esc_ = $(".escenario");
    const mover = () => {
      const r = portada.getBoundingClientRect(), largo = r.height - innerHeight, p = quieto || largo <= 0 ? 0 : Math.min(1, Math.max(0, (-r.top / largo - .06) / .8));
      esc_.style.setProperty("--p", p.toFixed(4));
      barra.classList.toggle("noche", r.bottom > innerHeight * .9);
    };
    mientras(window, "scroll", mover); mientras(window, "resize", mover); mover();

    const a = ARTICULOS.issue, cant = $("#v-cant");
    const calcular = () => {
      const n = +cant.value, u = unitario(a, n), ah = (a.precios[0][1] - u) * n;
      $("#v-unit").textContent = pesos(u); $("#v-n").textContent = n === 1 ? "1 unidad" : n + " unidades";
      $("#v-ahorro").textContent = `por ${pesos(u * n)}${ah ? `. Ahorrás ${pesos(ah)}` : ""}`;
      cant.style.setProperty("--v", (n - 1) / 11 * 100 + "%");
    };
    cant.addEventListener("input", calcular); calcular();
    $("#v-sumar").addEventListener("click", () => sumar("issue", +cant.value));
    $("#v-otro").addEventListener("click", () => preparar("Hola, quiero consultar el precio por cantidad de: "));
    $("#form-zona").addEventListener("submit", (e) => { e.preventDefault(); preparar(`Hola, ¿hacen envíos a ${$("#zona").value.trim()}? ¿Qué costo y horario tendría?`); });
    $("#form-contacto").addEventListener("submit", (e) => { e.preventDefault(); preparar(`Hola, soy ${$("#c-nombre").value.trim()}. ${$("#c-texto").value.trim()}`); });
    videos();
  };

  const listado = (c) => {
    const tabs = `<nav class="tabs" aria-label="Categorías"><a href="#/productos" ${c ? "" : 'aria-current="page"'}>Todos</a>${CATEGORIAS.map(x => `<a href="#/c/${x.id}" ${x === c ? 'aria-current="page"' : ""}>${esc(x.nombre)}</a>`).join("")}</nav>`;
    const de = (x) => PRODUCTOS.filter(p => p.tipo === x.id).map(ficha).join("");
    vista.innerHTML = `<div class="lista"><h1>${c ? esc(c.nombre) : "Productos"}</h1><p>${c ? esc(c.frase) : "Tocá cualquier producto para ver las fotos, los detalles y el precio."}</p>${tabs}${c ? `<div class="grilla">${de(c)}</div>` : CATEGORIAS.map(x => `<section class="grupo"><h2>${esc(x.nombre)}</h2><div class="grilla">${de(x)}</div></section>`).join("")}</div>`;
    const t = $(".tabs", vista), act = $("[aria-current]", t); t.scrollLeft = act.offsetLeft - t.offsetLeft - 60;
  };

  const producto = (p) => {
    const c = cat(p.tipo), rel = [...PRODUCTOS.filter(x => x.tipo === p.tipo && x !== p), ...DESTACADOS.map(buscarProd).filter(x => x && x.tipo !== p.tipo)].slice(0, 4);
    const medios = [p.recorte && ["r", p.recorte], ["f", p.foto], p.video && ["v", p.video]].filter(Boolean);
    let n = 1, op = 0;
    const id = () => p.opciones ? `${p.id}~${op}` : p.id, art = () => ARTICULOS[id()];
    vista.innerHTML = `<nav class="migas" aria-label="Ubicación"><a href="#/productos">Productos</a><span>/</span><a href="#/c/${c.id}">${esc(c.nombre)}</a></nav>
    <article class="producto">
      <div class="galeria"><div class="plato"></div>${medios.length > 1 ? `<div class="vistas" role="group" aria-label="Fotos y video">${medios.map(([t, s], i) => `<button type="button" class="${t}" data-m="${i}" aria-label="${{ r: "Producto", f: "Foto real", v: "Video" }[t]}"><img src="${t === "v" ? s + ".jpg" : s}" alt=""></button>`).join("")}</div>` : ""}</div>
      <div class="compra">
        ${p.marca ? `<p class="mk">${esc(p.marca)}</p>` : ""}<h1>${esc(p.nombre)}</h1><p class="texto">${esc(p.texto || p.detalle)}</p>
        <p class="monto"></p><small id="nota-precio"></small>
        ${p.opciones ? `<fieldset class="ops"><legend>Presentación</legend>${p.opciones.map(([t, v], i) => `<button type="button" data-op="${i}"><b>${esc(t)}</b><span>${pesos(v)}</span></button>`).join("")}</fieldset>` : ""}
        ${p.porCantidad ? `<fieldset class="ops"><legend>Precio por cantidad</legend>${art().precios.map(([d, v]) => `<button type="button" data-desde="${d}"><b>${d > 1 ? `Desde ${d} unidades` : "1 unidad"}</b><span>${pesos(v)} c/u</span></button>`).join("")}</fieldset>` : ""}
        <div class="comprar">${contador(1, p.id, p.nombre)}<button type="button" class="btn" data-sumar>Agregar al pedido</button></div>
        <button type="button" class="btn linea" id="preguntar">${p.precio === null ? "Consultar precio" : p.porCantidad ? "Hacer una consulta" : "Pedir precio por cantidad"}</button>
        <ul class="garantias"><li><b>Envíos en el día</b> desde Ituzaingó, Udaondo</li><li><b>Efectivo o transferencia</b>, sin cargar tarjetas</li><li><b>Confirmás antes de pagar</b>, por chat</li></ul>
        ${p.datos ? `<dl class="datos"><h2>Características</h2>${p.datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
      </div>
    </article>
    <section class="banda relacionados"><h2>También te puede servir</h2><div class="grilla">${rel.map(ficha).join("")}</div></section>
    <div class="fija"><div><small>${esc(p.nombre)}</small><b></b></div><button type="button" class="btn" data-sumar>Agregar</button></div>`;

    const caja = $(".galeria .plato");
    const mostrar = (i) => {
      const [t, s] = medios[i];
      caja.className = "plato " + (t === "r" ? `zoom ${p.borde || ""}` : t === "f" ? `zoom foto ${p.recorte ? "" : "llena"}` : "foto");
      caja.innerHTML = t === "v" ? `<video src="${s}.mp4" poster="${s}.jpg" muted loop playsinline controls ${quieto ? "" : "autoplay"} aria-label="Video de ${esc(p.nombre)}"></video>` : `<img src="${s}" alt="${esc(p.nombre)}">`;
      $$(".vistas button").forEach((b, j) => b.setAttribute("aria-pressed", j === i));
    };
    mostrar(0);
    $(".vistas")?.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) mostrar(+b.dataset.m); });
    if (matchMedia("(hover:hover)").matches) {
      caja.addEventListener("pointermove", (e) => { const im = $("img", caja); if (!im) return; const r = caja.getBoundingClientRect(); im.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; im.style.transform = "scale(1.8)"; });
      caja.addEventListener("pointerleave", () => { const im = $("img", caja); if (im) im.style.transform = ""; });
    }
    const act = () => {
      const a = art(), u = unitario(a, n), monto = u == null ? "Precio a consultar" : pesos(u * n);
      $(".monto").innerHTML = monto + (p.antes ? `<s>${pesos(p.antes * n)}</s>` : "");
      const ah = u == null ? 0 : ((p.antes || a.precios[0][1]) - u) * n;
      $("#nota-precio").textContent = u == null ? "Agregalo al pedido o preguntanos por chat." : [n > 1 && `${pesos(u)} cada uno`, ah > 0 && `Ahorrás ${pesos(ah)}`].filter(Boolean).join(". ");
      $(".fija b").textContent = monto; $(".compra output").textContent = n;
      $$("[data-op]").forEach((b, i) => b.setAttribute("aria-pressed", i === op));
      $$("[data-desde]").forEach((b, i) => b.setAttribute("aria-pressed", a.precios[i][1] === u));
    };
    vista.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.d) n = Math.min(999, Math.max(1, n + +b.dataset.d));
      else if (b.dataset.op) op = +b.dataset.op;
      else if (b.dataset.desde) n = +b.dataset.desde;
      else if ("sumar" in b.dataset) { sumar(id(), n); n = 1; }
      else if (b.id === "preguntar") return preparar(p.precio === null ? `Hola, ¿qué precio tiene ${art().nombre}?` : p.porCantidad ? `Hola, quiero consultar por ${art().nombre}: ` : `Hola, ¿qué precio me hacés por varias unidades de ${art().nombre}?`);
      else return;
      act();
    };
    act();
    const o = new IntersectionObserver(([x]) => $(".fija").classList.toggle("on", !x.isIntersecting && x.boundingClientRect.top < 0 || !x.isIntersecting && x.boundingClientRect.top > innerHeight));
    o.observe($(".comprar")); limpiar.push(() => o.disconnect());
  };

  /* ---------- direcciones: #/  #/productos  #/c/navajas  #/p/derby  #/envios ---------- */
  const alturas = {};
  let actual = null, porClic = false;
  const pagina = (h) => /^#\/(p|c)\/|^#\/productos/.test(h) ? h : "#/";
  const dibujar = () => {
    const h = location.hash, [, a, b] = h.split("/"), p = a === "p" && buscarProd(b), c = a === "c" && cat(b);
    limpiar.forEach(f => f()); limpiar = []; vista.onclick = null; barra.classList.remove("noche");
    if (p) producto(p); else if (c || a === "productos" || a === "p" || a === "c") listado(c); else inicio();
    document.title = (p ? p.nombre + ", " : c ? c.nombre + ", " : "") + "El Paraíso del Barbero";
    $$(".barra nav a").forEach(x => x.toggleAttribute("aria-current", x.hash === h && h !== "#/"));
  };
  const ancla = (h) => { const e = h.startsWith("#/") && !pagina(h).slice(2) && h.length > 2 && document.getElementById(h.slice(2)); if (e) e.scrollIntoView({ behavior: "instant" }); return !!e; };
  const ir = () => {
    const h = location.hash || "#/"; if (h === "#vista") return vista.focus();
    const volver = !porClic; porClic = false;
    if (actual && pagina(h) === pagina(actual)) { actual = h; if (!ancla(h)) scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" }); return; }
    // la foto tocada viaja hasta la página del producto
    const idP = h.startsWith("#/p/") && h, origen = idP && actual && tocado?.isConnected ? $(".plato", tocado) : null; tocado = null;
    const hacer = () => { if (origen) origen.style.viewTransitionName = ""; dibujar(); if (volver && alturas[h] != null) scrollTo({ top: alturas[h], behavior: "instant" }); else if (!ancla(h)) scrollTo({ top: 0, behavior: "instant" }); if (actual) vista.focus({ preventScroll: true }); actual = h; };
    if (!document.startViewTransition || quieto || !actual) return hacer();
    if (origen) { const g = $(".galeria .plato"); if (g) g.style.viewTransitionName = "none"; origen.style.viewTransitionName = "producto"; }
    document.startViewTransition(hacer);
  };
  let tocado = null;
  document.addEventListener("click", (e) => { const a = e.target.closest("a[href^='#/']"); if (a) { if (actual) alturas[actual] = scrollY; tocado = vista.contains(a) ? a : null; porClic = true; if (a.hash === location.hash) ir(); } }, true);
  addEventListener("scroll", () => { if (actual === (location.hash || "#/")) alturas[actual] = scrollY; }, { passive: true });
  history.scrollRestoration = "manual";
  addEventListener("hashchange", ir);

  $("#pie-cats").innerHTML = CATEGORIAS.map(c => `<a href="#/c/${c.id}">${esc(c.nombre)}</a>`).join("");
  $("#menu-cats").innerHTML = `<a href="#/productos">Todos los productos</a><hr>${CATEGORIAS.map(c => `<a href="#/c/${c.id}">${esc(c.nombre)}</a>`).join("")}<hr><a href="#/envios">Envíos y pagos</a><a href="#/contacto">Contacto</a>`;
  contactos(document); pintar(); ir();
}
