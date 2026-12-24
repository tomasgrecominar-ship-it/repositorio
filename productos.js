/* ============================================================
   ESTE ES EL ÚNICO ARCHIVO QUE HAY QUE TOCAR PARA EL DÍA A DÍA
   ============================================================ */
const NEGOCIO = {
  instagram: "elparaiso.delbarbero",
  // Número con código de país y sin signos. Ej: "5491122334455".
  // Vacío = los pedidos salen por Instagram. Con número = salen por WhatsApp.
  whatsapp: ""
};

/* Categorías: el orden de acá es el orden en la página.
   tapa = id del producto que ilustra la categoría */
const CATEGORIAS = [
  { id: "navajas", nombre: "Filos y navajas", frase: "Filos de las marcas que ya conocés, por unidad o por caja, y portanavajas para todos los días.", tapa: "portanavaja-dorado" },
  { id: "maquinas", nombre: "Máquinas", frase: "Lubricantes, repuestos y accesorios para que tu máquina corte como el primer día.", tapa: "coolcare" },
  { id: "color", nombre: "Color y lavado", frase: "Decoloración, oxidantes, matizadores y cuidado del cabello.", tapa: "issue" },
  { id: "afeitado", nombre: "Peinado y afeitado", frase: "El toque final: textura, volumen y colonia para después de afeitar.", tapa: "aftershave" },
  { id: "peines", nombre: "Peines y cepillos", frase: "Peines, cepillos fade y sacapelos.", tapa: "peine-speed" },
  { id: "capas", nombre: "Capas y cuellos", frase: "Capas para el corte y papel de cuello.", tapa: "capa-rayada" },
  { id: "local", nombre: "Para el local", frase: "Rociadores, toallas, espejos y todo lo que viste tu barbería.", tapa: "rociador-aluminio" },
  { id: "combos", nombre: "Combos", frase: "Productos que van juntos, a un precio mejor que por separado.", tapa: "combo-desinfectante" }
];

/* Productos que aparecen en la portada, por id */
const DESTACADOS = ["shampoo-violeta", "portanavaja-dorado", "coolcare", "rociador", "primont", "capa-rayada", "aceite", "peine-speed"];

/* precio: 6000                      un solo precio
   precio: null                      la página muestra "Precio a consultar"
   porCantidad: [[3, 5500], [6, 5000]]   desde 3 unidades $5.500 c/u, desde 6 $5.000 c/u
   antes: 58000                      precio anterior tachado, para ofertas
   opciones: [["Por unidad", 2000], ["Caja", 23000]]   distintas presentaciones (en lugar de precio)
   foto: la foto común.   recorte: la misma foto sin fondo (opcional).
   borde: "abajo" o "arriba" cuando el recorte llega cortado hasta ese lado
   video: un video del producto (opcional)
   datos: la tabla de características */
const PRODUCTOS = [
  /* ---------- Filos y navajas ---------- */
  { id: "portanavaja-dorado", tipo: "navajas", marca: "Zatys", nombre: "Portanavaja dorado", detalle: "Dorado con mango negro", precio: 8000,
    texto: "Portanavaja para filos descartables, con cuerpo dorado y mango negro calado. Para contornos, nuca y barba.",
    datos: [["Marca", "Zatys"], ["Color", "Dorado y negro"], ["Usa", "Filos descartables"]],
    foto: "img/portanavaja-dorado.jpg", recorte: "img/estudio/portanavaja-dorado.webp", borde: "abajo", video: "video/navajas" },
  { id: "portanavaja-negro", tipo: "navajas", marca: "Zatys", nombre: "Portanavaja negro", detalle: "Todo negro", precio: 7000,
    texto: "El mismo portanavaja Zatys en negro completo. Para filos descartables.",
    datos: [["Marca", "Zatys"], ["Color", "Negro"], ["Usa", "Filos descartables"]],
    foto: "img/portanavaja-negro.jpg", recorte: "img/estudio/portanavaja-negro.webp", borde: "arriba", video: "video/navajas" },
  { id: "derby", tipo: "navajas", marca: "Derby", nombre: "Filos Derby Premium", detalle: "Acero sueco", opciones: [["Por unidad", 2000], ["Caja", 23000]],
    texto: "Filos de acero sueco. La caja rinde 100 servicios.",
    datos: [["Marca", "Derby"], ["Material", "Acero sueco"], ["Rinde", "100 servicios por caja"]],
    foto: "img/derby.jpg" },
  { id: "treet", tipo: "navajas", marca: "Treet", nombre: "Filos Treet Platinum", detalle: "Super stainless", opciones: [["Por caja", 3500], ["Blister", 30000]],
    texto: "Hojas de acero inoxidable. El blister trae 200 hojas y rinde 400 servicios.",
    datos: [["Marca", "Treet"], ["Línea", "Platinum"], ["Blister", "200 hojas"], ["Rinde", "400 servicios por blister"]],
    foto: "img/treet.jpg", recorte: "img/estudio/treet.webp", borde: "abajo" },
  { id: "dorco", tipo: "navajas", marca: "Dorco", nombre: "Filos Dorco", detalle: "Acero inoxidable, 10 hojas por caja", opciones: [["Por caja", 1500], ["Blister", 18000]],
    texto: "Hojas de acero inoxidable en cajitas de 10. También se vende el blister completo.",
    datos: [["Marca", "Dorco"], ["Material", "Acero inoxidable"], ["Contenido", "10 hojas por caja"]],
    foto: "img/dorco.jpg" },
  { id: "navajin", tipo: "navajas", nombre: "Navajín", detalle: "Con anillo para el dedo", precio: 9000,
    texto: "Navajín corto con anillo para el dedo, pensado para tener más control en contornos y detalles.",
    datos: [["Color", "Rojo y negro"], ["Agarre", "Anillo para el dedo"]],
    foto: "img/navajin.jpg", recorte: "img/estudio/navajin.webp" },

  /* ---------- Máquinas ---------- */
  { id: "coolcare", tipo: "maquinas", marca: "Andis", nombre: "Cool Care Plus", detalle: "Aerosol 5 en 1 para cuchillas", precio: 30000,
    texto: "Un solo aerosol para el cuidado de las cuchillas: enfría, desinfecta, lubrica, limpia y previene el óxido.",
    datos: [["Marca", "Andis"], ["Uso", "Cuchillas de máquina"], ["Funciones", "Enfría, desinfecta, lubrica, limpia y previene el óxido"]],
    foto: "img/coolcare.jpg", recorte: "img/estudio/coolcare.webp", borde: "abajo" },
  { id: "aceite", tipo: "maquinas", marca: "Wahl", nombre: "Aceite para cortadoras", detalle: "59 ml", precio: 9000,
    texto: "Aceite lubricante para cuchillas. Unas gotas antes y después de cada jornada cuidan el corte y el motor.",
    datos: [["Marca", "Wahl"], ["Contenido", "59 ml"], ["Uso", "Cuchillas de cortadora"]],
    foto: "img/aceite.jpg", recorte: "img/estudio/aceite.webp" },
  { id: "spray-opcion", tipo: "maquinas", marca: "Opción", nombre: "Spray Navajas All in One", detalle: "Para máquinas de corte, 380 ml", precio: null,
    texto: "Aerosol para máquinas de corte: lubrica, limpia, desinfecta y refresca. Anticorrosivo.",
    datos: [["Marca", "Opción"], ["Contenido", "231 g / 380 ml"], ["Funciones", "Lubrica, limpia, desinfecta y refresca"]],
    foto: "img/spray-opcion.jpg", recorte: "img/estudio/spray-opcion.webp" },
  { id: "vgr", tipo: "maquinas", marca: "VGR", nombre: "Repuesto de cabezal", detalle: "Cabezal triple para afeitadora", precio: 16000,
    texto: "Cabezal de tres cuchillas rotativas para afeitadora VGR. Antes de comprar, pasanos el modelo de tu máquina y te confirmamos si va.",
    datos: [["Marca", "VGR"], ["Tipo", "Cabezal rotativo triple"]],
    foto: "img/vgr.jpg", recorte: "img/estudio/vgr.webp" },
  { id: "guias", tipo: "maquinas", marca: "Wahl", nombre: "Peines guía", detalle: "Para máquina de corte", precio: null,
    texto: "Peines guía Wahl para máquina de corte. Consultanos las medidas disponibles.",
    datos: [["Marca", "Wahl"], ["Uso", "Máquina de corte"]],
    foto: "img/guias.jpg", video: "video/guias" },
  { id: "switch", tipo: "maquinas", nombre: "Switch de encendido", detalle: "Repuesto para máquina", precio: 4500,
    texto: "Repuesto de la llave de encendido. Pasanos el modelo de tu máquina y te confirmamos si es compatible.",
    datos: [["Tipo", "Repuesto"], ["Uso", "Encendido de máquina"]],
    foto: "img/switch.jpg" },

  /* ---------- Color y lavado ---------- */
  { id: "issue", tipo: "color", marca: "Issue Professional", nombre: "Polvo decolorante Aclaro", detalle: "Con keratina, 700 g", precio: 23700, porCantidad: [[6, 19520]],
    texto: "Polvo decolorante con keratina para lograr la máxima aclaración. Llevando 6 o más, cada uno te queda a mejor precio.",
    datos: [["Marca", "Issue Professional"], ["Contenido", "700 g"], ["Con", "Keratina"]],
    foto: "img/issue.jpg", recorte: "img/estudio/issue.webp" },
  { id: "shampoo-violeta", tipo: "color", marca: "Opción", nombre: "Shampoo violeta", detalle: "Neutraliza reflejos amarillos, 900 ml", precio: 18000,
    texto: "Shampoo matizador para neutralizar reflejos amarillos en rubios fríos o grises.",
    datos: [["Marca", "Opción"], ["Contenido", "900 ml"], ["Para", "Rubios fríos o grises"]],
    foto: "img/shampoo-violeta.jpg", recorte: "img/estudio/shampoo-violeta.webp" },
  { id: "matizador", tipo: "color", marca: "Opción", nombre: "Matizador", detalle: "Shampoo violeta, 225 ml", precio: 7500, porCantidad: [[12, 6000]],
    texto: "El shampoo violeta en tamaño chico, práctico para el puesto o para revender. Desde 12 unidades baja el precio.",
    datos: [["Marca", "Opción"], ["Contenido", "225 ml"], ["Para", "Rubios fríos o grises"]],
    foto: "img/matizador.jpg", recorte: "img/estudio/matizador.webp" },
  { id: "oxidantes", tipo: "color", marca: "Fidelité", nombre: "Oxidante en crema", detalle: "Color Master, de 10 a 40 volúmenes", opciones: [["10 vol", 6900], ["20 vol", 7300], ["30 vol", 7900], ["40 vol", 8400]],
    texto: "Revelador en crema para coloración y decoloración, en cuatro volúmenes.",
    datos: [["Marca", "Fidelité"], ["Línea", "Color Master"], ["Volúmenes", "10, 20, 30 y 40"]],
    foto: "img/oxidantes.jpg", recorte: "img/estudio/oxidantes.webp", borde: "arriba" },
  { id: "shampoo", tipo: "color", marca: "Fidelité", nombre: "Shampoo extra ácido", detalle: "Color Master, 1 litro", precio: 7350,
    texto: "Shampoo de pH 3,5 para usar después de la coloración o la decoloración.",
    datos: [["Marca", "Fidelité"], ["Contenido", "1 litro"], ["pH", "3,5"]],
    foto: "img/shampoo.jpg", recorte: "img/estudio/shampoo.webp" },
  { id: "crema", tipo: "color", marca: "Fidelité", nombre: "Crema extra ácida", detalle: "Color Master, 1 kg", precio: 10700,
    texto: "Crema de pH 3,5 para usar después de la coloración o la decoloración. Va bien con el shampoo de la misma línea.",
    datos: [["Marca", "Fidelité"], ["Contenido", "1 kg"], ["pH", "3,5"]],
    foto: "img/crema.jpg", recorte: "img/estudio/crema.webp" },
  { id: "gorro", tipo: "color", nombre: "Gorro para claritos", detalle: "De látex", precio: 6000,
    texto: "Gorro de látex para hacer claritos.",
    datos: [["Material", "Látex"], ["Uso", "Claritos y mechas"]],
    foto: "img/gorro.jpg", recorte: "img/estudio/gorro.webp" },
  { id: "gorro-silicona", tipo: "color", marca: "Dompel", nombre: "Gorro de silicona", detalle: "Para mechas, con aguja", precio: 9600,
    texto: "Gorro de silicona ajustable, con agujeros prehechos y aguja incluida.",
    datos: [["Marca", "Dompel"], ["Material", "Silicona"], ["Incluye", "Aguja"]],
    foto: "img/gorro-silicona.jpg" },

  /* ---------- Peinado y afeitado ---------- */
  { id: "aftershave", tipo: "afeitado", marca: "Original Black", nombre: "After shave", detalle: "Colonia, 400 ml", precio: 9500,
    texto: "Colonia para después del afeitado, en varias fragancias. Decinos cuál preferís en las aclaraciones del pedido.",
    datos: [["Marca", "Original Black"], ["Contenido", "400 ml"], ["Uso", "Después del afeitado"]],
    foto: "img/aftershave.jpg", recorte: "img/estudio/aftershave.webp" },
  { id: "primont", tipo: "afeitado", marca: "Primont", nombre: "Polvo texturizador mate", detalle: "Volumen y efecto mate, 5 g", precio: 9000,
    texto: "Polvo ultra ligero que da volumen y textura con terminación mate.",
    datos: [["Marca", "Primont"], ["Contenido", "5 g"], ["Terminación", "Mate"]],
    foto: "img/primont.jpg", recorte: "img/estudio/primont.webp" },

  /* ---------- Peines y cepillos ---------- */
  { id: "peine-speed", tipo: "peines", marca: "Everest", nombre: "Peine Speed", detalle: "Con mango, negro o rosa", precio: 5000,
    texto: "Peine ancho con mango para trabajar con máquina sobre peine.",
    datos: [["Marca", "Everest"], ["Colores", "Negro o rosa"]],
    foto: "img/peine-speed.jpg", recorte: "img/estudio/peine-speed.webp", borde: "arriba" },
  { id: "peine-mozku", tipo: "peines", marca: "Mozku", nombre: "Peine de carbono", detalle: "Antiestático, blanco o negro", precio: 4000,
    texto: "Peine de carbono antiestático.",
    datos: [["Marca", "Mozku"], ["Material", "Carbono antiestático"], ["Colores", "Blanco o negro"]],
    foto: "img/peine-mozku.jpg", recorte: "img/estudio/peine-mozku.webp" },
  { id: "cepillo", tipo: "peines", marca: "Ragnar", nombre: "Cepillo fade", detalle: "Línea barber", precio: 4500,
    texto: "Cepillo chico para limpiar el degradé mientras trabajás.",
    datos: [["Marca", "Ragnar"], ["Uso", "Degradé"]],
    foto: "img/cepillo.jpg" },
  { id: "sacapelo", tipo: "peines", marca: "Eloise", nombre: "Sacapelo con talquera", detalle: "Con depósito de talco", precio: 7500,
    texto: "Cepillo sacapelo con depósito para talco en el mango.",
    datos: [["Marca", "Eloise"], ["Incluye", "Depósito para talco"]],
    foto: "img/sacapelo.jpg", recorte: "img/estudio/sacapelo.webp" },

  /* ---------- Capas y cuellos ---------- */
  { id: "capa-rayada", tipo: "capas", nombre: "Capa Barbershop", detalle: "Rayada blanca y negra", precio: 11000,
    texto: "Capa de corte rayada con estampa Barbershop en el frente.",
    datos: [["Color", "Blanco y negro"], ["Diseño", "Rayada con estampa"]],
    foto: "img/capa-rayada.jpg", recorte: "img/estudio/capa-rayada.webp" },
  { id: "capa-negra", tipo: "capas", nombre: "Capa negra lisa", detalle: "Cuello elastizado", precio: 11000,
    texto: "Capa de corte negra, lisa, con cuello elastizado.",
    datos: [["Color", "Negro"], ["Cuello", "Elastizado"]],
    foto: "img/capa-negra.jpg", recorte: "img/estudio/capa-negra.webp" },
  { id: "cuellos", tipo: "capas", nombre: "Tubo de cuellos negro", detalle: "Tiras de papel", precio: 14000,
    texto: "Tubo de tiras de papel negras para proteger el cuello del cliente.",
    datos: [["Color", "Negro"], ["Material", "Papel"]],
    foto: "img/cuellos.jpg" },
  { id: "cuellos-blanco", tipo: "capas", marca: "Viggo", nombre: "Papel de cuello blanco", detalle: "Classic, pack de 5 rollos", precio: 12000,
    texto: "Pack de 5 rollos de papel blanco para el cuello.",
    datos: [["Marca", "Viggo"], ["Contenido", "5 rollos"], ["Color", "Blanco"]],
    foto: "img/cuellos-blanco.jpg", recorte: "img/estudio/cuellos-blanco.webp" },

  /* ---------- Para el local ---------- */
  { id: "polo-led", tipo: "local", nombre: "Polo LED", detalle: "15 x 90 cm", precio: 110000,
    texto: "El clásico poste de barbería, con luces LED. Para que te vean desde la esquina, también de noche.",
    datos: [["Medidas", "15 x 90 cm"], ["Luz", "LED roja, blanca y azul"]],
    foto: "img/polo-led.jpg" },
  { id: "rociador-aluminio", tipo: "local", marca: "Toni&Guy", nombre: "Rociador metalizado", detalle: "Rojo o azul", precio: null,
    texto: "Rociador con botella metalizada, en rojo o azul.",
    datos: [["Marca", "Toni&Guy"], ["Colores", "Rojo o azul"]],
    foto: "img/rociador-aluminio.jpg", recorte: "img/estudio/rociador-aluminio.webp" },
  { id: "rociador", tipo: "local", nombre: "Rociador whisky", detalle: "Con forma de botella", precio: 6500,
    texto: "Rociador de agua con forma de botella de whisky. Útil y decorativo.",
    datos: [["Diseño", "Botella de whisky"]],
    foto: "img/rociador.jpg", recorte: "img/estudio/rociador.webp" },
  { id: "pulverizador", tipo: "local", nombre: "Pulverizador continuo", detalle: "200 ml", precio: 9000,
    texto: "Pulverizador de rocío continuo y parejo, de 200 ml.",
    datos: [["Capacidad", "200 ml"], ["Rocío", "Continuo"]],
    foto: "img/pulverizador.jpg", recorte: "img/estudio/pulverizador.webp" },
  { id: "toalla", tipo: "local", marca: "Wmark", nombre: "Toalla de microfibra", detalle: "Gris o negra", precio: 9000,
    texto: "Toalla de microfibra para la barbería, en gris o negro.",
    datos: [["Marca", "Wmark"], ["Material", "Microfibra"], ["Colores", "Gris o negro"]],
    foto: "img/toalla.jpg" },
  { id: "espejo", tipo: "local", nombre: "Espejo de goma", detalle: "Con marco de goma negro", precio: 16000,
    texto: "Espejo con marco de goma para mostrar el corte terminado.",
    datos: [["Marco", "Goma negra"]],
    foto: "img/espejo.jpg", recorte: "img/estudio/espejo.webp" },
  { id: "alfombra", tipo: "local", nombre: "Alfombra para herramientas", detalle: "De goma, chica", precio: 11000,
    texto: "Alfombra de goma para apoyar máquinas y herramientas sin que se deslicen.",
    datos: [["Material", "Goma"], ["Tamaño", "Chica"]],
    foto: "img/alfombra.jpg" },

  /* ---------- Combos ---------- */
  { id: "combo-desinfectante", tipo: "combos", nombre: "Combo desinfectante", detalle: "Cool Care Plus y after shave Original Black", precio: 35000, antes: 38000,
    texto: "El aerosol 5 en 1 para tus cuchillas y la colonia para después del afeitado, juntos.",
    datos: [["Incluye", "Cool Care Plus Andis"], ["Incluye", "After shave Original Black"]],
    foto: "img/combo-desinfectante.jpg", recorte: "img/estudio/combo-desinfectante.webp" },
  { id: "combo", tipo: "combos", nombre: "Combo desinfectante II", detalle: "Cool Care Plus y after shave Level3", precio: 55000, antes: 58000,
    texto: "El aerosol 5 en 1 para tus cuchillas con la colonia after shave de Level3.",
    datos: [["Incluye", "Cool Care Plus Andis"], ["Incluye", "After shave Level3"]],
    foto: "img/combo.jpg", recorte: "img/estudio/combo.webp", borde: "abajo" },
  { id: "combo-color", tipo: "combos", nombre: "Combo color", detalle: "Decoloración completa, con toalla de regalo", precio: null,
    texto: "Todo para un trabajo de color: dos oxidantes, polvo decolorante y matizador. Con una toalla de regalo.",
    datos: [["Incluye", "Oxidantes de 20 y 40 vol"], ["Incluye", "Polvo decolorante Issue"], ["Incluye", "Matizador Opción 225 ml"], ["De regalo", "Toalla de microfibra"]],
    foto: "img/combo-color.jpg", recorte: "img/estudio/combo-color.webp" }
];
