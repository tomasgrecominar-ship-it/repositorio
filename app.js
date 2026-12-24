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
  const plato = (p) => `<div class="plato ${p.recorte ? p.borde || "" : "foto"}"><img src="img/mini/${p.id}.webp" data-grande="${p.recorte || p.foto}" alt="${esc(p.nombre)}" loading="lazy" decoding="async"></div>`;
  // si un producto nuevo no tiene versión chica en img/mini, se usa la foto completa
  document.addEventListener("error", (e) => { const g = e.target.dataset?.grande; if (g) { delete e.target.dataset.grande; e.target.src = g; } }, true);
  const precioCorto = (p) => p.opciones ? "Desde " + pesos(Math.min(...p.opciones.map(o => o[1]))) : p.precio == null ? "A consultar" : pesos(p.precio);
  const ficha = (p) => `<div class="tarjeta"><a class="ficha" href="#/p/${p.id}">${plato(p)}<p class="marca-p">${esc(p.marca || cat(p.tipo).nombre)}</p><h3>${esc(p.nombre)}</h3><p class="det">${esc(p.detalle)}</p><p class="precio">${precioCorto(p)}${p.antes ? `<s>${pesos(p.antes)}</s>` : ""}${p.porCantidad ? `<small>${pesos(p.porCantidad.at(-1)[1])} c/u llevando ${p.porCantidad.at(-1)[0]}</small>` : ""}</p></a><button type="button" class="mas" data-mas="${p.id}" aria-label="Agregar ${esc(p.nombre)} al pedido"><svg viewBox="0 0 24 24"><path d="M12 5.500v13M5.500 12h13"/></svg><b hidden></b></button></div>`;
  const contador = (n, id, nombre) => `<div class="contador" data-id="${id}"><button type="button" data-d="-1" aria-label="Una unidad menos de ${esc(nombre)}">−</button><output>${n}</output><button type="button" data-d="1" aria-label="Una unidad más de ${esc(nombre)}">+</button></div>`;

  const eleccion = (p) => (p.opciones ? `<fieldset class="ops"><legend>Presentación</legend>${p.opciones.map(([t, v], i) => `<button type="button" data-op="${i}"><b>${esc(t)}</b><span>${pesos(v)}</span></button>`).join("")}</fieldset>` : "")
    + (p.porCantidad ? `<fieldset class="ops"><legend>Precio por cantidad</legend>${[[1, p.precio], ...p.porCantidad].map(([d, v]) => `<button type="button" data-desde="${d}"><b>${d > 1 ? `${d} o más` : "1 unidad"}</b><span>${pesos(v)} c/u</span></button>`).join("")}</fieldset>` : "");

  /* ---------- enlaces de contacto ---------- */
  const IG = "https://www.instagram.com/" + NEGOCIO.instagram + "/";
  const chat = (t) => NEGOCIO.whatsapp ? `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(t)}` : "https://ig.me/m/" + NEGOCIO.instagram;
  const contactos = (r) => {
    $$("[data-chat]", r).forEach(a => { a.href = chat("Hola"); a.textContent = NEGOCIO.whatsapp ? "Escribir por WhatsApp" : "Escribir por Instagram"; });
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
  // los paneles se cierran arrastrando la parte de arriba
  $$(".panel, #mensaje").forEach(d => {
    const h = $(".dh", d); let y0 = null, dy = 0;
    h.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" || innerWidth > 860 || e.target.closest("button")) return; y0 = e.clientY; dy = 0; h.setPointerCapture(e.pointerId); });
    h.addEventListener("pointermove", (e) => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); d.style.transform = `translateY(${dy}px)`; });
    const fin = () => { if (y0 == null) return; y0 = null; const cierra = dy > 90; d.style.transition = "transform .25s"; d.style.transform = cierra ? "translateY(100%)" : ""; setTimeout(() => { d.style.transition = ""; d.style.transform = ""; if (cierra) d.close(); }, 250); };
    h.addEventListener("pointerup", fin); h.addEventListener("pointercancel", fin);
  });

  /* ---------- pedido ---------- */
  let pedido = leer("pedido", {});
  for (const id in pedido) if (!ARTICULOS[id] || !(pedido[id] > 0)) delete pedido[id];
  let reloj;
  const avisar = (html) => { const a = $("#aviso"); a.innerHTML = html; a.classList.add("on"); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove("on"), innerWidth > 860 ? 3200 : 2200); };
  const cuentas = () => {
    let total = 0, lista = 0, unidades = 0, consultar = false;
    for (const [id, n] of Object.entries(pedido)) { const a = ARTICULOS[id], u = unitario(a, n); unidades += n; if (u == null) consultar = true; else { total += u * n; lista += a.precios[0][1] * n; } }
    return { total, ahorro: lista - total, unidades, consultar };
  };
  const enPedido = (id) => Object.entries(pedido).reduce((s, [k, n]) => k.split("~")[0] === id ? s + n : s, 0);
  const marcar = () => $$("[data-mas]").forEach(b => { const n = enPedido(b.dataset.mas), t = $("b", b); t.textContent = n; t.hidden = !n; b.classList.toggle("on", n > 0); });
  const pintar = () => {
    guardar("pedido", pedido); marcar();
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
    avisar(`${plato(a.p)}<div><span><i>${esc(a.nombre)}. </i>Llevás ${pedido[id]}</span><br><button type="button" data-abrir="pedido">Ver mi pedido</button></div>`);
  };
  // agregar desde el listado: directo, o con un panel si hay que elegir presentación o cantidad
  let rap = null;
  const pintarRapido = () => {
    const { p } = rap, a = ARTICULOS[p.opciones ? `${p.id}~${rap.op}` : p.id], u = unitario(a, rap.n);
    $("#r-total").textContent = pesos(u * rap.n); $("#r-cuerpo output").textContent = rap.n;
    $$("#r-cuerpo [data-op]").forEach((b, i) => b.setAttribute("aria-pressed", i === rap.op));
    $$("#r-cuerpo [data-desde]").forEach((b, i) => b.setAttribute("aria-pressed", a.precios[i][1] === u));
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mas]"); if (!b) return;
    const p = buscarProd(b.dataset.mas);
    if (!p.opciones && !p.porCantidad) { sumar(p.id, 1); if (!quieto) b.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], 300); return; }
    rap = { p, op: 0, n: 1 };
    $("#r-nombre").textContent = p.nombre;
    $("#r-cuerpo").innerHTML = `<div class="r-foto">${plato(p)}<p>${esc(p.texto || p.detalle)}</p></div>${eleccion(p)}<div class="cant"><span>Cantidad</span>${contador(1, p.id, p.nombre)}</div>`;
    pintarRapido(); abrir($("#rapido"));
  });
  $("#r-cuerpo").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.d) rap.n = Math.min(999, Math.max(1, rap.n + +b.dataset.d)); else if (b.dataset.op) rap.op = +b.dataset.op; else if (b.dataset.desde) rap.n = +b.dataset.desde;
    pintarRapido();
  });
  $("#r-sumar").addEventListener("click", () => { $("#rapido").close(); sumar(rap.p.opciones ? `${rap.p.id}~${rap.op}` : rap.p.id, rap.n); });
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
  $$("[data-buscar]").forEach(b => b.addEventListener("click", () => { $("#buscar").value = ""; buscar(); abrir($("#buscador")); $("#buscar").focus(); }));

  /* ---------- foto ampliada: dos dedos o doble toque ---------- */
  const ampliar = (src, alt) => {
    const l = $("#lienzo"), im = new Image(); im.src = src; im.alt = alt; l.replaceChildren(im); abrir($("#lupa"));
    let k = 1, x = 0, y = 0, prev = null, toque = 0; const dedos = new Map();
    const poner = () => { const mx = l.clientWidth * (k - 1) / 2, my = l.clientHeight * (k - 1) / 2; x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); im.style.transform = `translate(${x}px,${y}px) scale(${k})`; };
    const estado = () => { const d = [...dedos.values()]; return { n: d.length, x: d.reduce((s, p) => s + p[0], 0) / d.length, y: d.reduce((s, p) => s + p[1], 0) / d.length, r: d[1] ? Math.hypot(d[0][0] - d[1][0], d[0][1] - d[1][1]) : 0 }; };
    l.onpointerdown = (e) => {
      dedos.set(e.pointerId, [e.clientX, e.clientY]); l.setPointerCapture(e.pointerId); prev = estado(); im.style.transition = "";
      if (dedos.size === 1) { const t = Date.now(); if (t - toque < 300) { im.style.transition = "transform .3s"; if (k > 1) { k = 1; x = y = 0; } else { k = 2.6; x = (l.clientWidth / 2 - e.clientX) * 1.6; y = (l.clientHeight / 2 - e.clientY) * 1.6; } poner(); toque = 0; } else toque = t; }
    };
    l.onpointermove = (e) => {
      if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, [e.clientX, e.clientY]); const a = estado();
      if (prev.n === a.n) { if (a.r && prev.r) k = Math.min(5, Math.max(1, k * a.r / prev.r)); x += a.x - prev.x; y += a.y - prev.y; if (Math.hypot(a.x - prev.x, a.y - prev.y) > 6) toque = 0; poner(); } prev = a;
    };
    l.onpointerup = l.onpointercancel = (e) => { dedos.delete(e.pointerId); if (dedos.size) prev = estado(); };
  };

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
    const vis = leer("vistos", []).map(buscarProd).filter(Boolean);
    if (vis.length > 1) { $("#vistos").hidden = false; $("#vistos-lista").innerHTML = vis.slice(0, 4).map(ficha).join(""); }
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

  let orden = "";
  const listado = (c) => {
    const tabs = `<nav class="tabs" aria-label="Categorías"><a href="#/productos" ${c ? "" : 'aria-current="page"'}>Todos</a>${CATEGORIAS.map(x => `<a href="#/c/${x.id}" ${x === c ? 'aria-current="page"' : ""}>${esc(x.nombre)}</a>`).join("")}</nav>`;
    const sig = CATEGORIAS[(CATEGORIAS.indexOf(c) + 1) % CATEGORIAS.length], total = PRODUCTOS.filter(p => !c || p.tipo === c.id).length;
    vista.innerHTML = `<div class="lista"><h1>${c ? esc(c.nombre) : "Productos"}</h1><p>${c ? esc(c.frase) : "Tocá un producto para ver fotos y detalles, o sumalo directo con el botón +."}</p>${tabs}
      <div class="orden"><span>${total} productos</span><label>Ordenar <select id="orden"><option value="">Recomendados</option><option value="1">Menor precio</option><option value="-1">Mayor precio</option></select></label></div>
      <div id="grupos"></div>${c ? `<a class="siguiente" href="#/c/${sig.id}"><span><small>Seguí con</small><b>${esc(sig.nombre)}</b></span>${plato(buscarProd(sig.tapa))}</a>` : ""}</div>`;
    const vale = (p) => p.opciones ? Math.min(...p.opciones.map(o => o[1])) : p.precio;
    const llenar = () => {
      // los que no tienen precio cargado van siempre al final
      const ord = (l) => orden ? [...l].sort((a, b) => (vale(a) == null) - (vale(b) == null) || (vale(a) - vale(b)) * +orden) : l;
      $("#grupos").innerHTML = c ? `<div class="grilla">${ord(PRODUCTOS.filter(p => p.tipo === c.id)).map(ficha).join("")}</div>`
        : orden ? `<div class="grilla">${ord(PRODUCTOS).map(ficha).join("")}</div>`
        : CATEGORIAS.map(x => `<section class="grupo"><h2>${esc(x.nombre)}</h2><div class="grilla">${PRODUCTOS.filter(p => p.tipo === x.id).map(ficha).join("")}</div></section>`).join("");
      marcar();
    };
    $("#orden").value = orden; $("#orden").addEventListener("change", (e) => { orden = e.target.value; llenar(); }); llenar();
    const t = $(".tabs", vista), act = $("[aria-current]", t); t.scrollLeft = act.offsetLeft - (innerWidth - act.offsetWidth) / 2;
  };

  const producto = (p) => {
    const c = cat(p.tipo), rel = [...PRODUCTOS.filter(x => x.tipo === p.tipo && x !== p), ...DESTACADOS.map(buscarProd).filter(x => x && x.tipo !== p.tipo)].slice(0, 4);
    const medios = [p.recorte && ["r", p.recorte], ["f", p.foto], p.video && ["v", p.video]].filter(Boolean);
    let n = 1, op = 0;
    const id = () => p.opciones ? `${p.id}~${op}` : p.id, art = () => ARTICULOS[id()];
    vista.innerHTML = `<nav class="migas" aria-label="Ubicación"><a href="#/productos">Productos</a><span>/</span><a href="#/c/${c.id}">${esc(c.nombre)}</a></nav>
    <article class="producto">
      <div class="galeria"><div class="pista" tabindex="0" aria-label="Fotos de ${esc(p.nombre)}">${medios.map(([t, x], i) => t === "v" ? `<div class="plato foto"><video src="${x}.mp4" poster="${x}.jpg" muted loop playsinline preload="none" aria-label="Video de ${esc(p.nombre)}"></video></div>` : `<div class="plato ${t === "r" ? p.borde || "" : p.recorte ? "foto" : "foto llena"}"><img src="${x}" alt="${esc(p.nombre)}${t === "f" && p.recorte ? ", foto real" : ""}" ${i ? 'loading="lazy"' : ""}></div>`).join("")}</div>
        ${medios.length > 1 ? `<div class="vistas" role="group" aria-label="Fotos y video">${medios.map(([t, x], i) => `<button type="button" class="${t}" data-m="${i}" aria-label="${{ r: "Producto", f: "Foto real", v: "Video" }[t]}"><img src="${t === "v" ? x + ".jpg" : x}" alt=""></button>`).join("")}</div>` : ""}</div>
      <div class="compra">
        ${p.marca ? `<p class="mk">${esc(p.marca)}</p>` : ""}<h1>${esc(p.nombre)}</h1><p class="texto">${esc(p.texto || p.detalle)}</p>
        <p class="monto"></p><small id="nota-precio"></small>
        ${eleccion(p)}
        <div class="comprar"><span>Cantidad</span>${contador(1, p.id, p.nombre)}<button type="button" class="btn" data-sumar>Agregar al pedido</button></div>
        <button type="button" class="btn linea" id="preguntar">${p.precio === null ? "Consultar precio" : p.porCantidad ? "Hacer una consulta" : "Pedir precio por cantidad"}</button>
        <ul class="garantias"><li><b>Envíos en el día</b> desde Ituzaingó, Udaondo</li><li><b>Efectivo o transferencia</b>, sin cargar tarjetas</li><li><b>Confirmás antes de pagar</b>, por chat</li></ul>
        ${p.datos ? `<dl class="datos"><h2>Características</h2>${p.datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
      </div>
    </article>
    <section class="banda relacionados"><h2>También te puede servir</h2><div class="grilla carril">${rel.map(ficha).join("")}</div></section>
    <div class="fija"><div><small>${esc(p.nombre)}</small><b></b></div><button type="button" class="btn" data-sumar>Agregar</button></div>`;

    const pista = $(".pista"), placas = $$(".plato", pista);
    let ve = -1;
    const cual = () => { const i = Math.round(pista.scrollLeft / pista.clientWidth) || 0; if (i !== ve) { ve = i; $$(".vistas button").forEach((b, j) => b.setAttribute("aria-pressed", j === i)); } };
    pista.addEventListener("scroll", cual, { passive: true }); cual();
    $(".vistas")?.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pista.scrollTo({ left: b.dataset.m * pista.clientWidth, behavior: quieto ? "auto" : "smooth" }); });
    if (matchMedia("(hover:hover)").matches) placas.forEach(c => {
      const im = $("img", c); if (!im) return;
      c.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(); im.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; im.style.transform = "scale(1.8)"; });
      c.addEventListener("pointerleave", () => { im.style.transform = ""; });
    });
    else placas.forEach(c => { const im = $("img", c); if (im) im.addEventListener("click", () => ampliar(im.src, im.alt)); });
    videos();
    guardar("vistos", [p.id, ...leer("vistos", []).filter(x => x !== p.id)].slice(0, 8));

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
      const b = e.target.closest(".compra button, .fija button"); if (!b) return;
      if (b.dataset.d) n = Math.min(999, Math.max(1, n + +b.dataset.d));
      else if (b.dataset.op) op = +b.dataset.op;
      else if (b.dataset.desde) n = +b.dataset.desde;
      else if ("sumar" in b.dataset) { sumar(id(), n); n = 1; }
      else if (b.id === "preguntar") return preparar(p.precio === null ? `Hola, ¿qué precio tiene ${art().nombre}?` : p.porCantidad ? `Hola, quiero consultar por ${art().nombre}: ` : `Hola, ¿qué precio me hacés por varias unidades de ${art().nombre}?`);
      else return;
      act();
    };
    act();
  };

  /* ---------- direcciones: #/  #/productos  #/c/navajas  #/p/derby  #/envios ---------- */
  const alturas = {};
  let actual = null, porClic = false, pasos = 0;
  const raiz = document.documentElement;
  const pagina = (h) => /^#\/(p|c)\/|^#\/productos/.test(h) ? h : "#/";
  const dibujar = () => {
    const h = location.hash, [, a, b] = h.split("/"), p = a === "p" && buscarProd(b), c = a === "c" && cat(b);
    limpiar.forEach(f => f()); limpiar = []; vista.onclick = null; barra.classList.remove("noche");
    document.body.dataset.vista = p ? "producto" : c || /^[pc]/.test(a || "") && a !== "contacto" && a !== "cantidad" ? "listado" : "inicio";
    raiz.classList.remove("sube"); $("#aviso").classList.remove("on");
    if (p) producto(p); else if (c || a === "productos" || a === "p" || a === "c") listado(c); else inicio();
    document.title = (p ? p.nombre + ", " : c ? c.nombre + ", " : "") + "El Paraíso del Barbero";
    $$(".barra nav a").forEach(x => x.toggleAttribute("aria-current", x.hash === h && h !== "#/"));
    const v = document.body.dataset.vista; $$("#tabbar a").forEach((x, i) => x.toggleAttribute("aria-current", i ? v !== "inicio" : v === "inicio"));
    marcar();
  };
  const ancla = (h) => { const e = h.startsWith("#/") && !pagina(h).slice(2) && h.length > 2 && document.getElementById(h.slice(2)); if (e) e.scrollIntoView({ behavior: "instant" }); return !!e; };
  const ir = () => {
    const h = location.hash || "#/"; if (h === "#vista") return vista.focus();
    const volver = !porClic; porClic = false; if (actual) pasos = Math.max(0, pasos + (volver ? -1 : 1));
    if (actual && pagina(h) === pagina(actual)) { actual = h; if (!ancla(h)) scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" }); return; }
    // la foto tocada viaja hasta la página del producto
    const idP = h.startsWith("#/p/") && h, origen = idP && actual && tocado?.isConnected ? $(".plato", tocado) : null; tocado = null;
    const hacer = () => { if (origen) origen.style.viewTransitionName = ""; dibujar(); if (volver && alturas[h] != null) scrollTo({ top: alturas[h], behavior: "instant" }); else if (!ancla(h)) scrollTo({ top: 0, behavior: "instant" }); if (actual) vista.focus({ preventScroll: true }); actual = h; };
    if (!document.startViewTransition || quieto || !actual) return hacer();
    if (origen) { const g = $(".pista"); if (g) g.style.viewTransitionName = "none"; origen.style.viewTransitionName = "producto"; }
    document.startViewTransition(hacer);
  };
  let tocado = null;
  document.addEventListener("click", (e) => { const a = e.target.closest("a[href^='#/']"); if (a) { if (actual) alturas[actual] = scrollY; tocado = vista.contains(a) ? a : null; porClic = true; if (a.hash === location.hash) ir(); } }, true);
  addEventListener("scroll", () => { if (actual === (location.hash || "#/")) alturas[actual] = scrollY; }, { passive: true });
  $("#volver").addEventListener("click", () => {
    if (pasos) return history.back();
    const p = buscarProd(location.hash.split("/")[2]); porClic = true; location.hash = p ? "#/c/" + p.tipo : "#/";
  });
  // en el celular la barra se esconde al bajar y vuelve al subir
  let ultimaY = 0;
  addEventListener("scroll", () => { const y = scrollY, d = y - ultimaY; if (Math.abs(d) < 8) return; ultimaY = y; raiz.classList.toggle("sube", d > 0 && y > 160 && !barra.classList.contains("noche")); }, { passive: true });
  history.scrollRestoration = "manual";
  addEventListener("hashchange", ir);

  $("#pie-cats").innerHTML = CATEGORIAS.map(c => `<a href="#/c/${c.id}">${esc(c.nombre)}</a>`).join("");
  $("#menu-cats").innerHTML = `<a href="#/productos">Todos los productos</a><hr>${CATEGORIAS.map(c => `<a href="#/c/${c.id}">${esc(c.nombre)}</a>`).join("")}<hr><a href="#/envios">Envíos y pagos</a><a href="#/contacto">Contacto</a>`;
  contactos(document); pintar(); ir();
}
