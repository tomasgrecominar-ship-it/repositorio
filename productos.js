/* ============================================================
   ESTE ES EL ÚNICO ARCHIVO QUE HAY QUE TOCAR PARA EL DÍA A DÍA
   ============================================================ */
const NEGOCIO = {
  instagram: "elparaiso.delbarbero",
  // Número con código de país y sin signos. Ej: "5491122334455".
  // Vacío = los pedidos salen por Instagram. Con número = salen por WhatsApp.
  whatsapp: "",
  zona: "Ituzaingó, Udaondo",
  // true muestra el aviso "versión de muestra". Pasar a false con los precios reales.
  muestra: true
};

/* precios: [desde cuántas unidades, precio por unidad]
   Sin precio todavía:  precios: []   (la página muestra "Consultar")
   foto: "img/mi-foto.jpg"  reemplaza el dibujo por una foto real           */
const PRODUCTOS = [
  { id: "spray", nombre: "Spray Andis para máquinas", detalle: "Enfría, limpia y lubrica las cuchillas", tipo: "Máquinas", dibujo: "spray", color: "#f6d58f", precios: [[1, 24000], [3, 22000], [6, 19900]] },
  { id: "filos", nombre: "Filos Treet", detalle: "Caja de hojas para navaja", tipo: "Filos y navajas", dibujo: "filos", color: "#8fd6dc", precios: [[1, 9500], [5, 8500], [10, 7400]] },
  { id: "alfombra", nombre: "Alfombra de goma", detalle: "Antideslizante, para apoyar herramientas", tipo: "Puesto de trabajo", dibujo: "alfombra", color: "#f0a79a", precios: [[1, 18000], [2, 16500], [4, 14900]] },
  { id: "navaja", nombre: "Navaja con porta filo", detalle: "Acero, para contornos y barba", tipo: "Filos y navajas", dibujo: "navaja", color: "#f6d58f", precios: [[1, 12000], [3, 10800], [6, 9600]] },
  { id: "tijera", nombre: "Tijera de corte 6\"", detalle: "Acero inoxidable, con apoyadedo", tipo: "Corte", dibujo: "tijera", color: "#a9cdf2", precios: [[1, 28000], [2, 26000], [4, 23500]] },
  { id: "peines", nombre: "Set de peines", detalle: "Para fade, corte y barba", tipo: "Corte", dibujo: "peines", color: "#f0a79a", precios: [[1, 8000], [3, 7200], [6, 6300]] },
  { id: "capa", nombre: "Capa de corte", detalle: "Impermeable, con cierre regulable", tipo: "Puesto de trabajo", dibujo: "capa", color: "#8fd6dc", precios: [[1, 15000], [3, 13500], [6, 11900]] },
  { id: "pomada", nombre: "Pomada para peinar", detalle: "Fijación fuerte, base al agua", tipo: "Terminación", dibujo: "pomada", color: "#a9cdf2", precios: [[1, 11000], [6, 9600], [12, 8300]] },
  { id: "rociador", nombre: "Rociador de agua", detalle: "Bruma fina y continua", tipo: "Terminación", dibujo: "rociador", color: "#f6d58f", precios: [[1, 9000], [3, 8100], [6, 7200]] }
];
