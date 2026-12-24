{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pesos = (n) => "$" + Math.round(n).toLocaleString("es-AR");
  const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Cada presentación (unidad, caja) se maneja como un artículo propio: "derby~1"
  const ARTICULOS = {};
  for (const p of PRODUCTOS) {
    if (p.opciones) p.opciones.forEach(([nombre, precio], i) => ARTICULOS[`${p.id}~${i}`] = { ...p, id: `${p.id}~${i}`, nombre: `${p.nombre} (${nombre.toLowerCase()})`, precios: [[1, precio]] });
    else ARTICULOS[p.id] = { ...p, precios: p.precio == null ? [] : [[1, p.precio], ...(p.porCantidad || [])] };
  }
  const prod = (id) => ARTICULOS[id];
  const unitario = (p, n) => p.precios.reduce((v, [desde, precio]) => n >= desde ? precio : v, p.precios[0]?.[1] ?? null);
  const imagen = (p) => p.foto ? `<img src="${p.foto}" alt="${p.nombre.replace(/"/g, "&quot;")}" loading="lazy">` : DIBUJOS[p.dibujo] || "";

  /* ---------- enlaces ---------- */
  const IG = "https://www.instagram.com/" + NEGOCIO.instagram + "/", DM = "https://ig.me/m/" + NEGOCIO.instagram;
  const chat = (t) => NEGOCIO.whatsapp ? `https://wa.me/${NEGOCIO.whatsapp}` + (t ? "?text=" + encodeURIComponent(t) : "") : DM;
  $$("[data-chat]").forEach(a => a.href = chat());
  $$("[data-ig]").forEach(a => { a.href = IG; a.textContent = "@" + NEGOCIO.instagram; });
  if (NEGOCIO.whatsapp) { $("#fila-wa").hidden = false; const a = $("[data-wa]"); a.href = chat(); a.textContent = "+" + NEGOCIO.whatsapp; }
  $("#muestra").hidden = !NEGOCIO.muestra;

  /* ---------- escena ---------- */
  $$(".palmera").forEach(e => e.innerHTML = DIBUJOS.palmera());
  $$("[data-dibujo]").forEach(e => e.innerHTML = DIBUJOS[e.dataset.dibujo]);
  $("#camion").innerHTML = DIBUJOS.camion;
  $("#m-efectivo").innerHTML = DIBUJOS.efectivo + "<b>Efectivo</b>";
  $("#m-transfer").innerHTML = DIBUJOS.transfer + "<b>Transferencia</b>";
  let giro = null, freno;
  if (!quieto) giro = $(".rayas").animate([{ transform: "translateY(0)" }, { transform: "translateY(-195.32px)" }], { duration: 4200, iterations: Infinity });
  const acelerar = (v) => { if (!giro) return; giro.updatePlaybackRate(v); clearTimeout(freno); freno = setTimeout(() => giro.updatePlaybackRate(1), 700); };
  let antes = scrollY;
  const alMover = () => {
    const total = document.documentElement.scrollHeight - innerHeight;
    $(".avance i").style.transform = `scaleX(${total > 0 ? Math.min(1, scrollY / total) : 0})`;
    if (scrollY < innerHeight && Math.abs(scrollY - antes) > 6) acelerar(4);
    antes = scrollY;
  };
  addEventListener("scroll", alMover, { passive: true });
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("llega"); o.disconnect(); } }), { threshold: .4 }).observe($(".ruta"));

  /* ---------- pedido ---------- */
  let pedido = leer("pedido", {});
  for (const id in pedido) if (!prod(id) || !(pedido[id] > 0)) delete pedido[id];
  let ultimo;
  const avisar = (t) => { const a = $("#aviso"); a.textContent = t; a.classList.add("on"); clearTimeout(ultimo); ultimo = setTimeout(() => a.classList.remove("on"), 2200); };
  const cuentas = () => {
    let total = 0, lista = 0, unidades = 0, consultar = false;
    for (const [id, n] of Object.entries(pedido)) { const p = prod(id), u = unitario(p, n); unidades += n; if (u == null) consultar = true; else { total += u * n; lista += p.precios[0][1] * n; } }
    return { total, ahorro: lista - total, unidades, consultar };
  };
  const pintar = () => {
    guardar("pedido", pedido);
    const c = cuentas(), hay = c.unidades > 0;
    $$("[data-cuenta]").forEach(e => e.textContent = c.unidades);
    $$("[data-total]").forEach(e => e.textContent = c.total ? pesos(c.total) + (c.consultar ? " + a consultar" : "") : "A consultar");
    $("#ahorro").textContent = c.ahorro > 0 ? `Ahorrás ${pesos(c.ahorro)} por cantidad` : "";
    $("#flotante").hidden = !hay; $("#vacio").hidden = hay; $("#datos").hidden = !hay; $("#dp").hidden = !hay;
    $("#lineas").innerHTML = Object.entries(pedido).map(([id, n]) => {
      const p = prod(id), u = unitario(p, n), sig = p.precios.find(([d]) => d > n);
      return `<div class="linea-p"><div class="mini" >${imagen(p)}</div><div><b>${p.nombre}</b><small>${u == null ? "Precio a consultar" : pesos(u) + " c/u"}${sig ? `. Desde ${sig[0]}: ${pesos(sig[1])}` : ""}</small>${contador(n, id, p.nombre)}</div><div class="der"><b>${u == null ? "" : pesos(u * n)}</b><button type="button" class="quitar" data-quitar="${id}" aria-label="Quitar ${p.nombre}">Quitar</button></div></div>`;
    }).join("");
  };
  const contador = (n, id, nombre) => `<div class="contador" data-id="${id}"><button type="button" data-d="-1" aria-label="Una unidad menos de ${nombre}">−</button><output>${n}</output><button type="button" data-d="1" aria-label="Una unidad más de ${nombre}">+</button></div>`;
  const sumar = (id, n) => { pedido[id] = Math.min(999, (pedido[id] || 0) + n); pintar(); acelerar(9); avisar(`${prod(id).nombre}: ${pedido[id]} en tu pedido`); $$(".ver-pedido b, #flotante").forEach(e => { if (!quieto) e.animate([{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], 320); }); };

  $("#lineas").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const id = b.dataset.quitar || b.parentElement.dataset.id, d = b.dataset.d;
    if (d) { pedido[id] = Math.min(999, pedido[id] + +d); if (pedido[id] < 1) delete pedido[id]; } else delete pedido[id];
    pintar();
    (d && $(`#lineas [data-id="${id}"] [data-d="${d}"]`) || $("#pedido [data-cerrar]")).focus();
  });

  /* ---------- catálogo ---------- */
  const elegidas = {}, opcion = {}, tipos = ["Todos", ...new Set(PRODUCTOS.map(p => p.tipo))];
  let tipo = "Todos";
  const boton = (attr, arriba, precio) => `<button type="button" ${attr}><span>${arriba}</span><b>${pesos(precio)}</b></button>`;
  const precios = (p) => {
    if (p.opciones) return `<div class="escala">${p.opciones.map(([n, v], i) => boton(`data-opcion="${i}"`, n, v)).join("")}</div>`;
    const a = prod(p.id);
    if (!a.precios.length) return `<p class="precio">Precio a consultar</p>`;
    if (a.precios.length === 1) return `<p class="precio">${pesos(p.precio)}${p.antes ? ` <s>${pesos(p.antes)}</s>` : ""}</p>`;
    return `<div class="escala">${a.precios.map(([d, v]) => boton(`data-desde="${d}"`, d > 1 ? `Desde ${d}` : "1 unidad", v)).join("")}</div>`;
  };
  $("#filtros").innerHTML = tipos.map(t => `<button type="button" aria-pressed="${t === tipo}">${t}</button>`).join("");
  $("#grilla").innerHTML = PRODUCTOS.map(p => `<article data-prod="${p.id}"><div class="foto">${imagen(p)}</div><div class="info"><h3>${p.nombre}</h3><p>${p.detalle}</p>${precios(p)}<div class="sumar">${contador(1, p.id, p.nombre)}<button type="button" class="btn rojo" data-sumar aria-label="Agregar ${p.nombre}">Agregar</button></div></div></article>`).join("");
  const articulo = (art) => { const id = art.dataset.prod; return $("[data-opcion]", art) ? `${id}~${opcion[id] ||= 0}` : id; };
  const tarjeta = (art) => {
    const id = art.dataset.prod, n = elegidas[id] ||= 1, a = prod(articulo(art)), u = unitario(a, n);
    $("output", art).textContent = n;
    $$("[data-desde]", art).forEach((b, i) => b.setAttribute("aria-pressed", a.precios[i][1] === u));
    $$("[data-opcion]", art).forEach((b, i) => b.setAttribute("aria-pressed", i === opcion[id]));
  };
  $$("#grilla article").forEach(tarjeta);
  $("#grilla").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const art = b.closest("article"), id = art.dataset.prod;
    if (b.dataset.d) elegidas[id] = Math.min(999, Math.max(1, elegidas[id] + +b.dataset.d));
    else if (b.dataset.desde) elegidas[id] = +b.dataset.desde;
    else if (b.dataset.opcion) opcion[id] = +b.dataset.opcion;
    else { sumar(articulo(art), elegidas[id]); elegidas[id] = 1; }
    tarjeta(art);
  });
  $("#sumar-polo")?.addEventListener("click", () => sumar("polo-led", 1));
  const llano = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const PRIMEROS = 12; let todo = false;
  $("#ver-todo").addEventListener("click", () => { todo = true; filtrar(); $(`#grilla article:nth-child(${PRIMEROS + 1}) button`).focus({ preventScroll: true }); });
  const filtrar = () => {
    const q = llano($("#buscar").value.trim()); let hay = 0; const corto = !todo && !q && tipo === "Todos";
    $$("#grilla article").forEach(a => { const p = PRODUCTOS.find(x => x.id === a.dataset.prod), ok = (tipo === "Todos" || p.tipo === tipo) && llano(p.nombre + p.detalle + p.tipo).includes(q); hay += ok; a.hidden = !ok || (corto && hay > PRIMEROS); });
    $("#ver-todo").hidden = !corto || hay <= PRIMEROS; $("#ver-todo").textContent = `Ver los ${hay} productos`;
    $("#nada").hidden = hay > 0;
  };
  $("#buscar").addEventListener("input", filtrar);
  $("#filtros").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; tipo = b.textContent; $$("#filtros button").forEach(x => x.setAttribute("aria-pressed", x === b)); filtrar(); });

  filtrar();

  $$("[data-filtro]").forEach(b => b.addEventListener("click", () => {
    $("#buscar").value = "";
    $$("#filtros button").find(x => x.textContent === b.dataset.filtro).click();
    $("#productos").scrollIntoView();
  }));

  /* ---------- videos: se reproducen solo mientras se ven ---------- */
  const visor = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => isIntersecting ? v.play().catch(() => { v.controls = true; }) : v.pause()), { threshold: .3 });
  $$("video").forEach(v => { if (quieto) v.controls = true; else visor.observe(v); });

  /* ---------- precio por cantidad ---------- */
  $("#calc-prod").innerHTML = Object.values(ARTICULOS).sort((a, b) => b.precios.length - a.precios.length).map(p => `<option value="${p.id}">${p.nombre}</option>`).join("");
  const calcular = () => {
    const p = prod($("#calc-prod").value); if (!p) return;
    const n = +$("#calc-cant").value, u = unitario(p, n), base = p.precios[0]?.[1];
    $("#calc-n").textContent = n;
    $("#calc-foto").innerHTML = imagen(p);
    $("#barras").innerHTML = p.precios.length < 2 ? "" : p.precios.map(([d, v]) => `<div class="${v === u ? "on" : ""}"><span>${d > 1 ? `Desde ${d} unidades` : "1 unidad"}</span><i style="width:${v / base * 100}%"><b>${pesos(v)}</b></i></div>`).join("");
    $("#calc-pedir").hidden = p.precios.length > 1;
    $("#calc-total").textContent = u == null ? "A consultar" : pesos(u * n);
    $("#calc-ahorro").textContent = u < base ? `Ahorrás ${pesos((base - u) * n)}` : u == null ? "" : `Precio de lista por ${n} ${n > 1 ? "unidades" : "unidad"}`;
  };
  $("#calc-prod").addEventListener("change", calcular); $("#calc-cant").addEventListener("input", calcular);
  $("#calc-sumar").addEventListener("click", () => sumar($("#calc-prod").value, +$("#calc-cant").value));
  $("#calc-pedir").addEventListener("click", () => preparar(`Hola, ¿qué precio me hacés por ${$("#calc-cant").value} x ${prod($("#calc-prod").value).nombre}?`));

  /* ---------- mensajes ---------- */
  const abrir = (d) => { if (!d.open) d.showModal(); };
  $$("[data-abrir]").forEach(b => b.addEventListener("click", () => abrir($("#pedido"))));
  $$("[data-cerrar]").forEach(b => b.addEventListener("click", () => b.closest("dialog").close()));
  $$("dialog").forEach(d => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));
  let texto = "";
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); avisar("Mensaje copiado"); }
    catch { getSelection().selectAllChildren($("#texto")); avisar("Mantené apretado el texto para copiarlo"); }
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
    preparar(["Hola, quiero hacer este pedido:\n", ...Object.entries(pedido).map(([id, n]) => { const p = prod(id), u = unitario(p, n); return `- ${n} x ${p.nombre}: ${u == null ? "a consultar" : pesos(u * n)}`; }), " ",
      c.total && `Total sin envío: ${pesos(c.total)}${c.consultar ? " + productos a consultar" : ""}`, `Pago: ${$("[name=pago]:checked").value}`, Object.entries(pedido).some(([id, n]) => n > 2 && prod(id).precios.length < 2) && "¿Me pasás el precio por cantidad?", v("#p-zona") && `Zona: ${v("#p-zona")}`, v("#p-nombre") && `Nombre: ${v("#p-nombre")}`, v("#p-nota") && `Aclaraciones: ${v("#p-nota")}`].filter(Boolean).join("\n"));
  });
  $("#datos").addEventListener("submit", (e) => { e.preventDefault(); $("#enviar").click(); });
  $("#form-zona").addEventListener("submit", (e) => { e.preventDefault(); preparar(`Hola, ¿hacen envíos a ${$("#zona").value.trim()}? ¿Qué costo y horario tendría?`); });
  $("#form-contacto").addEventListener("submit", (e) => { e.preventDefault(); preparar(`Hola, soy ${$("#c-nombre").value.trim()}. ${$("#c-texto").value.trim()}`); });

  /* lo escrito se conserva si se recarga la página */
  const campos = $$("input:not([type=radio]):not([type=search]),textarea,select"), previos = leer("datos", {});
  campos.forEach(c => { if (previos[c.id] != null) c.value = previos[c.id]; });
  if (!$("#calc-prod").value) $("#calc-prod").selectedIndex = 0;
  if (previos.pago) $(`[name=pago][value="${previos.pago}"]`)?.click();
  addEventListener("input", () => guardar("datos", { ...Object.fromEntries(campos.map(c => [c.id, c.value])), pago: $("[name=pago]:checked").value }));
  pintar(); calcular(); alMover();
}
