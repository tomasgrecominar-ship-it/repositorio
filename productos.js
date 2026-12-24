/* ============================================================
   ESTE ES EL ÚNICO ARCHIVO QUE HAY QUE TOCAR PARA EL DÍA A DÍA
   ============================================================ */
const NEGOCIO = {
  instagram: "elparaiso.delbarbero",
  // Número con código de país y sin signos. Ej: "5491122334455".
  // Vacío = los pedidos salen por Instagram. Con número = salen por WhatsApp.
  whatsapp: "",
  // true muestra arriba un aviso de "versión de muestra"
  muestra: false
};

/* precio: 6000                      un solo precio
   precio: null                      la página muestra "Precio a consultar"
   porCantidad: [[3, 5500], [6, 5000]]   desde 3 unidades $5.500 c/u, desde 6 $5.000 c/u
   antes: 58000                      precio anterior tachado, para ofertas
   opciones: [["Por unidad", 2000], ["Caja", 23000]]   distintas presentaciones (en lugar de precio) */
const PRODUCTOS = [
  { id: "combo-desinfectante", nombre: "Combo desinfectante", detalle: "Cool Care Plus más after shave Original Black", tipo: "Combos", foto: "img/combo-desinfectante.jpg", precio: 35000, antes: 38000 },
  { id: "combo-color", nombre: "Combo color", detalle: "2 oxidantes, polvo decolorante y matizador 225 ml. Toalla de regalo", tipo: "Combos", foto: "img/combo-color.jpg", precio: null },
  { id: "combo", nombre: "Combo desinfectante II", detalle: "After shave Level3 más Cool Care Plus", tipo: "Combos", foto: "img/combo.jpg", precio: 55000, antes: 58000 },
  { id: "derby", nombre: "Filos Derby Premium", detalle: "Acero sueco. La caja rinde 100 servicios", tipo: "Filos y navajas", foto: "img/derby.jpg", opciones: [["Por unidad", 2000], ["Caja", 23000]] },
  { id: "issue", nombre: "Polvo decolorante Issue", detalle: "Aclaro con keratina, 700 g", tipo: "Color y lavado", foto: "img/issue.jpg", precio: 23700, porCantidad: [[6, 19520]] },
  { id: "navajin", nombre: "Navajín", detalle: "Con anillo para el dedo, rojo y negro", tipo: "Filos y navajas", foto: "img/navajin.jpg", precio: 9000 },
  { id: "coolcare", nombre: "Cool Care Plus Andis", detalle: "5 en 1 para cuchillas: enfría, desinfecta, lubrica, limpia y evita el óxido", tipo: "Máquinas", foto: "img/coolcare.jpg", precio: 30000 },
  { id: "capa-rayada", nombre: "Capa Barbershop", detalle: "Rayada blanca y negra", tipo: "Capas y cuellos", foto: "img/capa-rayada.jpg", precio: 11000 },
  { id: "aftershave", nombre: "After shave Original Black", detalle: "Colonia para después del afeitado, 400 ml", tipo: "Peinado y afeitado", foto: "img/aftershave.jpg", precio: 9500 },
  { id: "rociador", nombre: "Rociador whisky", detalle: "Con forma de botella", tipo: "Para el local", foto: "img/rociador.jpg", precio: 6500 },
  { id: "matizador", nombre: "Matizador Opción", detalle: "Shampoo violeta, 225 ml", tipo: "Color y lavado", foto: "img/matizador.jpg", precio: 7500, porCantidad: [[12, 6000]] },
  { id: "peine-speed", nombre: "Peine Speed Everest", detalle: "Con mango, negro o rosa", tipo: "Peines y cepillos", foto: "img/peine-speed.jpg", precio: 5000 },
  { id: "toalla", nombre: "Toalla de microfibra Wmark", detalle: "Gris o negra", tipo: "Para el local", foto: "img/toalla.jpg", precio: 9000 },
  { id: "treet", nombre: "Filos Treet Platinum", detalle: "El blister trae 200 hojas y rinde 400 servicios", tipo: "Filos y navajas", foto: "img/treet.jpg", opciones: [["Por caja", 3500], ["Blister", 30000]] },
  { id: "primont", nombre: "Polvo texturizador Primont", detalle: "Volumen y efecto mate, 5 g", tipo: "Peinado y afeitado", foto: "img/primont.jpg", precio: 9000 },
  { id: "dorco", nombre: "Filos Dorco", detalle: "Acero inoxidable, cajitas de 10 hojas", tipo: "Filos y navajas", foto: "img/dorco.jpg", opciones: [["Por caja", 1500], ["Blister", 18000]] },
  { id: "portanavaja-dorado", nombre: "Portanavaja dorado", detalle: "Zatys, dorado con mango negro", tipo: "Filos y navajas", foto: "img/portanavaja-dorado.jpg", precio: 8000 },
  { id: "portanavaja-negro", nombre: "Portanavaja negro", detalle: "Zatys, todo negro", tipo: "Filos y navajas", foto: "img/portanavaja-negro.jpg", precio: 7000 },
  { id: "spray-opcion", nombre: "Spray Opción Navajas", detalle: "Lubrica, limpia, desinfecta y refresca, 380 ml", tipo: "Máquinas", foto: "img/spray-opcion.jpg", precio: null },
  { id: "guias", nombre: "Peines guía Wahl", detalle: "Para máquina de corte", tipo: "Máquinas", foto: "img/guias.jpg", precio: null },
  { id: "pulverizador", nombre: "Pulverizador continuo", detalle: "200 ml", tipo: "Para el local", foto: "img/pulverizador.jpg", precio: 9000 },
  { id: "rociador-aluminio", nombre: "Rociador Toni&Guy", detalle: "Rojo o azul", tipo: "Para el local", foto: "img/rociador-aluminio.jpg", precio: null },
  { id: "aceite", nombre: "Aceite Wahl", detalle: "Para cortadoras, 59 ml", tipo: "Máquinas", foto: "img/aceite.jpg", precio: 9000 },
  { id: "vgr", nombre: "Repuesto VGR", detalle: "Cabezal triple para afeitadora", tipo: "Máquinas", foto: "img/vgr.jpg", precio: 16000 },
  { id: "switch", nombre: "Switch de encendido", detalle: "Repuesto para máquina", tipo: "Máquinas", foto: "img/switch.jpg", precio: 4500 },
  { id: "cepillo", nombre: "Cepillo fade", detalle: "Ragnar, línea barber", tipo: "Peines y cepillos", foto: "img/cepillo.jpg", precio: 4500 },
  { id: "peine-mozku", nombre: "Peine Mozku", detalle: "Carbono antiestático, blanco o negro", tipo: "Peines y cepillos", foto: "img/peine-mozku.jpg", precio: 4000 },
  { id: "sacapelo", nombre: "Sacapelo con talquera", detalle: "Eloise, cepillo con depósito de talco", tipo: "Peines y cepillos", foto: "img/sacapelo.jpg", precio: 7500 },
  { id: "capa-negra", nombre: "Capa negra lisa", detalle: "Cuello elastizado", tipo: "Capas y cuellos", foto: "img/capa-negra.jpg", precio: 11000 },
  { id: "cuellos", nombre: "Tubo de cuellos negro", detalle: "Tiras de papel para el cuello", tipo: "Capas y cuellos", foto: "img/cuellos.jpg", precio: 14000 },
  { id: "cuellos-blanco", nombre: "Papel de cuello blanco", detalle: "Viggo Classic, pack de 5 rollos", tipo: "Capas y cuellos", foto: "img/cuellos-blanco.jpg", precio: 12000 },
  { id: "oxidantes", nombre: "Oxidantes Fidelité", detalle: "Color Master, revelador en crema", tipo: "Color y lavado", foto: "img/oxidantes.jpg", opciones: [["10 vol", 6900], ["20 vol", 7300], ["30 vol", 7900], ["40 vol", 8400]] },
  { id: "shampoo", nombre: "Shampoo ácido Fidelité", detalle: "Color Master, pH 3,5, 1 litro", tipo: "Color y lavado", foto: "img/shampoo.jpg", precio: 7350 },
  { id: "shampoo-violeta", nombre: "Shampoo violeta Opción", detalle: "Neutraliza reflejos amarillos, 900 ml", tipo: "Color y lavado", foto: "img/shampoo-violeta.jpg", precio: 18000 },
  { id: "crema", nombre: "Crema ácida Fidelité", detalle: "Color Master, pH 3,5, 1 kg", tipo: "Color y lavado", foto: "img/crema.jpg", precio: 10700 },
  { id: "gorro", nombre: "Gorro para claritos", detalle: "De látex", tipo: "Color y lavado", foto: "img/gorro.jpg", precio: 6000 },
  { id: "gorro-silicona", nombre: "Gorro Dompel silicona", detalle: "Para mechas, ajustable y con aguja", tipo: "Color y lavado", foto: "img/gorro-silicona.jpg", precio: 9600 },
  { id: "alfombra", nombre: "Alfombra chica", detalle: "De goma, para apoyar herramientas", tipo: "Para el local", foto: "img/alfombra.jpg", precio: 11000 },
  { id: "espejo", nombre: "Espejo de goma", detalle: "Con marco de goma negro", tipo: "Para el local", foto: "img/espejo.jpg", precio: 16000 },
  { id: "polo-led", nombre: "Polo LED", detalle: "15 x 90 cm", tipo: "Para el local", foto: "img/polo-led.jpg", precio: 110000 }
];
