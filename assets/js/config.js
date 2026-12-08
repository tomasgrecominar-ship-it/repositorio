/* =====================================================================
   PALSER SEGURIDAD — CONFIGURACIÓN CENTRAL
   ---------------------------------------------------------------------
   Este es el ÚNICO archivo que hace falta tocar para cambiar datos:
   WhatsApp, zona, servicios, textos del hero, fotos, tips, etc.
   Todas las páginas lo leen como  window.PALSER_CONFIG
   Lo marcado con "REEMPLAZAR" hay que confirmarlo con el cliente.
   ===================================================================== */
window.PALSER_CONFIG = {

  /* ---------- Marca y contacto ---------- */
  marca: {
    nombre: 'Palser Seguridad',
    subtitulo: 'Servicios Integrales',
    email: 'palserseguridad@gmail.com',
    instagram: 'palserseguridad',
    instagramUrl: 'https://www.instagram.com/palserseguridad',
    dominio: 'https://palserseguridad.com.ar', // REEMPLAZAR cuando esté el dominio
    anioCopyright: 2026,
  },

  /* ---------- Medición (vacío = desactivado) ----------
     REEMPLAZAR con los IDs reales cuando estén. */
  medicion: {
    metaPixelId: '',   // ej.: '123456789012345'
    ga4Id: '',         // ej.: 'G-XXXXXXXXXX'
    gtmId: '',         // ej.: 'GTM-XXXXXXX' (opcional, en vez de GA4 directo)
  },

  /* WhatsApp: 54 + 9 + número sin el 15 */
  whatsapp: '5491165870522',
  whatsappVisible: '11 6587-0522',
  mensajeBase: 'Hola Palser, quiero una cotización',

  /* Nombres para cada utm_source (lo que va entre paréntesis en el mensaje) */
  fuentesUTM: { ig: 'Instagram', instagram: 'Instagram', fb: 'Facebook', facebook: 'Facebook', google: 'Google', tiktok: 'TikTok', qr: 'QR' },

  /* ---------- Zona ---------- */
  zona: {
    nombre: 'Zona Norte',
    region: 'Gran Buenos Aires',
    // REEMPLAZAR: confirmar localidades reales
    localidades: ['Vicente López', 'San Isidro', 'San Fernando', 'Tigre', 'Escobar', 'Pilar', 'San Martín', 'Malvinas Argentinas', 'San Miguel'],
    // Centro aproximado para el mapa (Zona Norte GBA)
    mapa: { lat: -34.47, lng: -58.60, zoom: 10 },
  },

  /* ---------- Datos reales confirmados ---------- */
  experienciaAnios: 20, // "más de 20 años" — REEMPLAZAR si eran instalaciones y no años
  // REEMPLAZAR: solo completar con datos reales. null = no se muestra.
  instalaciones: null,
  clientes: null,

  /* ---------- Intro animada ---------- */
  intro: {
    activa: true,
    // "PROTECCIÓN TOTAL" en vez de "24/7" porque Palser no confirmó monitoreo 24 h
    texto: 'SISTEMA ACTIVADO · PROTECCIÓN TOTAL',
    duracionMs: 2600,
  },

  /* ---------- Barra de alerta superior ---------- */
  alerta: {
    mostrar: true,
    texto: 'Relevamiento sin cargo en Zona Norte', // REEMPLAZAR: confirmar que es sin cargo
    cta: 'Pedilo por WhatsApp',
    mensaje: 'Hola Palser, quiero pedir un relevamiento sin cargo',
  },

  /* ---------- Hero ---------- */
  hero: {
    etiqueta: 'Zona Norte · Gran Buenos Aires',
    titular: 'Protegemos lo que más te importa',
    // Texto rotativo debajo del titular: "Expertos en [cámaras de seguridad]"
    rotativoPrefijo: 'Expertos en',
    rotativo: ['cámaras de seguridad', 'alarmas', 'control de acceso', 'aire acondicionado', 'electricidad'],
    subtitulo: 'Seguridad electrónica, refrigeración y electricidad para hogares y comercios. Un solo equipo, más de 20 años de experiencia.',
    camEtiqueta: 'CAM 01 – PALSER',
    botonPrincipal: 'Cotizá gratis por WhatsApp',
    botonSecundario: 'Ver trabajos',
    video: 'public/videos/hero.mp4',          // video de stock provisorio (Mixkit) — REEMPLAZAR por video real
    poster: 'public/videos/hero-poster.webp',
    // Fotos del slideshow (si el video no carga o en celulares de gama baja): ids de "fotos"
    slides: ['f01', 'f05', 'f09', 'f13', 'f17'],
  },

  /* ---------- Servicios ---------- */
  // icono = id del sprite assets/icons.svg ; foto = id de "fotos"
  servicios: [
    { id: 'camaras', nombre: 'Cámaras de seguridad', icono: 'cctv', foto: 'f01',
      resumen: 'Sistemas CCTV e IP para interior y exterior, con visión desde el celular.',
      incluye: ['Relevamiento del lugar', 'Cámaras HD interior y exterior', 'Grabador y disco', 'App configurada en tu celular'],
      mensaje: 'Hola Palser, quiero consultar por cámaras de seguridad' },
    { id: 'alarmas', nombre: 'Alarmas', icono: 'bell-ring', foto: 'f05',
      resumen: 'Alarmas con sensores y aviso al celular para casas y comercios.',
      incluye: ['Sensores de movimiento y apertura', 'Sirena interior/exterior', 'Aviso al celular', 'Capacitación de uso'],
      mensaje: 'Hola Palser, quiero consultar por alarmas' },
    { id: 'acceso', nombre: 'Control de acceso y porteros', icono: 'fingerprint', foto: 'f09',
      // REEMPLAZAR: confirmar que ofrecen este servicio
      resumen: 'Porteros, cerraduras electrónicas y control de ingreso.',
      incluye: ['Porteros eléctricos y visores', 'Cerraduras electrónicas', 'Lectores de tarjeta o huella', 'Instalación y puesta en marcha'],
      mensaje: 'Hola Palser, quiero consultar por control de acceso' },
    { id: 'aire', nombre: 'Aire acondicionado', icono: 'air-vent', foto: 'f13',
      resumen: 'Instalación, limpieza, carga de gas y service de equipos split.',
      incluye: ['Instalación de equipos split', 'Limpieza y mantenimiento', 'Carga de gas', 'Diagnóstico y reparación'],
      mensaje: 'Hola Palser, quiero consultar por aire acondicionado' },
    { id: 'refrigeracion', nombre: 'Refrigeración comercial', icono: 'snowflake', foto: 'f15',
      // REEMPLAZAR: confirmar alcance
      resumen: 'Reparación y mantenimiento de heladeras, exhibidoras y equipos de frío.',
      incluye: ['Heladeras y exhibidoras', 'Equipos de frío comercial', 'Mantenimiento preventivo', 'Reparación'],
      mensaje: 'Hola Palser, quiero consultar por refrigeración comercial' },
    { id: 'electricidad', nombre: 'Electricidad', icono: 'zap', foto: 'f17',
      resumen: 'Instalaciones nuevas, tableros, térmicas, iluminación y reparaciones.',
      incluye: ['Tableros, térmicas y disyuntores', 'Instalaciones nuevas', 'Iluminación interior y exterior', 'Reparaciones'],
      mensaje: 'Hola Palser, quiero consultar por un trabajo de electricidad' },
  ],

  /* ---------- Categorías de la galería ---------- */
  categorias: [
    { id: 'todos', nombre: 'Todos' },
    { id: 'camaras', nombre: 'Cámaras' },
    { id: 'alarmas', nombre: 'Alarmas' },
    { id: 'clima', nombre: 'Aire y refrigeración' },
    { id: 'electricidad', nombre: 'Electricidad' },
    { id: 'hogares', nombre: 'Hogares' },
    { id: 'comercios', nombre: 'Comercios' },
    { id: 'empresas', nombre: 'Empresas' },
  ],

  /* ---------- Fotos ----------
     Archivos en public/fotos/web/<archivo>.webp (1600 px) y <archivo>-600.webp (miniatura).
     provisoria: true = foto de stock, REEMPLAZAR por foto real de un trabajo de Palser.
     credito: autor y licencia de la foto provisoria (se lista en el README). */
  fotos: [
    { id: 'f01', archivo: 'foto-01', categorias: ['camaras', 'hogares'],   titulo: 'Cámara exterior en vivienda',        zona: 'Zona Norte', alt: 'Cámara de seguridad instalada en el frente de una casa', provisoria: true, credito: '' },
    { id: 'f02', archivo: 'foto-02', categorias: ['camaras', 'comercios'], titulo: 'Cámaras en local comercial',          zona: 'Zona Norte', alt: 'Cámaras de seguridad en el techo de un local', provisoria: true, credito: '' },
    { id: 'f03', archivo: 'foto-03', categorias: ['camaras', 'empresas'],  titulo: 'Domo en oficina',                     zona: 'Zona Norte', alt: 'Cámara domo instalada en el techo de una oficina', provisoria: true, credito: '' },
    { id: 'f04', archivo: 'foto-04', categorias: ['camaras', 'hogares'],   titulo: 'Monitoreo desde el celular',          zona: 'Zona Norte', alt: 'Celular mostrando las cámaras de seguridad en vivo', provisoria: true, credito: '' },
    { id: 'f05', archivo: 'foto-05', categorias: ['alarmas', 'hogares'],   titulo: 'Teclado con código',                   zona: 'Zona Norte', alt: 'Mano marcando un código en un teclado iluminado junto a la puerta', provisoria: true, credito: '' },
    { id: 'f06', archivo: 'foto-06', categorias: ['alarmas', 'comercios'], titulo: 'Sensor de movimiento',                zona: 'Zona Norte', alt: 'Sensor de movimiento instalado en una esquina', provisoria: true, credito: '' },
    { id: 'f07', archivo: 'foto-07', categorias: ['alarmas', 'hogares'],   titulo: 'Sirena exterior',                     zona: 'Zona Norte', alt: 'Sirena de alarma en la fachada de una casa', provisoria: true, credito: '' },
    { id: 'f08', archivo: 'foto-08', categorias: ['camaras', 'empresas'],  titulo: 'Grabador y cableado',                 zona: 'Zona Norte', alt: 'Grabador de video y cableado prolijo en un rack', provisoria: true, credito: '' },
    { id: 'f09', archivo: 'foto-09', categorias: ['empresas'],             titulo: 'Control de acceso',                   zona: 'Zona Norte', alt: 'Cerradura electrónica con teclado y lector de tarjeta en una puerta', provisoria: true, credito: '' },
    { id: 'f10', archivo: 'foto-10', categorias: ['hogares'],              titulo: 'Videoportero',                   zona: 'Zona Norte', alt: 'Videoportero con pantalla táctil junto a una puerta', provisoria: true, credito: '' },
    { id: 'f11', archivo: 'foto-11', categorias: ['camaras', 'comercios'], titulo: 'Cámara en estacionamiento',           zona: 'Zona Norte', alt: 'Cámara de seguridad vigilando un estacionamiento', provisoria: true, credito: '' },
    { id: 'f12', archivo: 'foto-12', categorias: ['camaras', 'hogares'],   titulo: 'Vigilancia nocturna',                 zona: 'Zona Norte', alt: 'Cámara domo con luz roja encendida en un ambiente oscuro', provisoria: true, credito: '' },
    { id: 'f13', archivo: 'foto-13', categorias: ['clima', 'hogares'],     titulo: 'Instalación de aire split',           zona: 'Zona Norte', alt: 'Equipo de aire acondicionado split instalado en una pared', provisoria: true, credito: '' },
    { id: 'f14', archivo: 'foto-14', categorias: ['clima', 'hogares'],     titulo: 'Unidad exterior de aire',             zona: 'Zona Norte', alt: 'Unidad exterior de aire acondicionado en un balcón', provisoria: true, credito: '' },
    { id: 'f15', archivo: 'foto-15', categorias: ['clima', 'comercios'],   titulo: 'Refrigeración comercial',             zona: 'Zona Norte', alt: 'Heladeras exhibidoras en un supermercado', provisoria: true, credito: '' },
    { id: 'f16', archivo: 'foto-16', categorias: ['clima', 'empresas'],    titulo: 'Instalación de aire acondicionado',       zona: 'Zona Norte', alt: 'Técnico instalando la cañería de un equipo de aire', provisoria: true, credito: '' },
    { id: 'f17', archivo: 'foto-17', categorias: ['electricidad', 'hogares'],   titulo: 'Tablero eléctrico',              zona: 'Zona Norte', alt: 'Tablero eléctrico con térmicas y disyuntor ordenados', provisoria: true, credito: '' },
    { id: 'f18', archivo: 'foto-18', categorias: ['electricidad', 'empresas'],  titulo: 'Cableado y canalización',        zona: 'Zona Norte', alt: 'Cableado eléctrico prolijo en bandeja portacables', provisoria: true, credito: '' },
    { id: 'f19', archivo: 'foto-19', categorias: ['electricidad', 'hogares'],   titulo: 'Iluminación exterior',           zona: 'Zona Norte', alt: 'Casa con iluminación exterior al anochecer', provisoria: true, credito: '' },
    { id: 'f20', archivo: 'foto-20', categorias: ['camaras', 'empresas'], titulo: 'Instalación de cámara',        zona: 'Zona Norte', alt: 'Técnico instalando una cámara con atornillador', provisoria: true, credito: '' },
    { id: 'f21', archivo: 'foto-21', categorias: ['comercios'],            titulo: 'Seguridad para comercios',            zona: 'Zona Norte', alt: 'Cartel de abierto en la puerta de un comercio', provisoria: true, credito: '' },
    { id: 'f22', archivo: 'foto-22', categorias: ['hogares'],              titulo: 'Casa protegida',                      zona: 'Zona Norte', alt: 'Frente de una casa de barrio', provisoria: true, credito: '' },
    { id: 'f23', archivo: 'foto-23', categorias: ['empresas'],             titulo: 'Edificio de oficinas',                zona: 'Zona Norte', alt: 'Edificio de oficinas con accesos controlados', provisoria: true, credito: '' },
    { id: 'f24', archivo: 'foto-24', categorias: ['camaras', 'empresas'],  titulo: 'Pantallas de monitoreo',              zona: 'Zona Norte', alt: 'Pantallas mostrando cámaras de seguridad', provisoria: true, credito: '' },
  ],

  /* ---------- Antes / Después ----------
     REEMPLAZAR: idealmente dos fotos reales del mismo lugar. */
  antesDespues: [
    { antes: 'antes-01', despues: 'despues-01', titulo: 'Tablero eléctrico renovado', provisoria: true },
  ],

  /* ---------- Cotizador "Armá tu kit" (sin precios) ---------- */
  cotizador: {
    lugares: ['Casa', 'Departamento', 'Comercio', 'Oficina / empresa', 'Barrio / consorcio'],
    camarasMin: 1, camarasMax: 16, camarasDefault: 4,
  },

  /* ---------- Tips de seguridad (modal) ---------- */
  tips: [
    { id: 'vacaciones', titulo: 'Cómo dejar tu casa segura en vacaciones', resumen: 'Cinco cosas para revisar antes de irte.',
      puntos: ['Simulá presencia con luces programadas.', 'Pedí a alguien de confianza que retire la correspondencia.', 'No publiques el viaje en redes mientras estás afuera.', 'Revisá que la alarma y las cámaras funcionen y que el aviso llegue al celular.', 'Cortá el gas y desenchufá lo que no sea necesario.'] },
    { id: 'camaras', titulo: 'Dónde poner las cámaras de tu casa', resumen: 'Los puntos que más conviene cubrir.',
      puntos: ['Puerta de entrada y portón: es por donde entra la mayoría.', 'Patio trasero y accesos laterales.', 'Altura de 2,5 a 3 m, fuera del alcance de la mano.', 'Evitá apuntar directo al sol o a luces fuertes.', 'Una cámara que vea el exterior desde adentro también suma.'] },
    { id: 'comercio', titulo: '5 errores de seguridad en comercios', resumen: 'Lo que más vemos al hacer relevamientos.',
      puntos: ['Cámaras que no cubren la caja ni la puerta.', 'Grabador a la vista y sin protección.', 'Alarma instalada pero sin uso diario.', 'Contraseñas de fábrica en cámaras y grabador.', 'Nadie revisa si las cámaras siguen grabando.'] },
  ],

  /* ---------- Testimonios ----------
     REEMPLAZAR: dejar vacío hasta tener reseñas REALES con permiso.
     Formato: { texto: '...', nombre: 'Nombre', localidad: 'San Isidro', estrellas: 5 } */
  testimonios: [],

  /* ---------- Marcas con las que trabajan ----------
     REEMPLAZAR: solo marcas que el cliente confirme. Vacío = la sección no se muestra. */
  marcas: [],

  /* ---------- Reel destacado ----------
     REEMPLAZAR: link a un reel real de @palserseguridad y video local opcional. */
  reel: {
    url: 'https://www.instagram.com/palserseguridad',
    video: '',  // ej.: 'public/videos/reel.mp4'
    poster: '', // si no hay video se usa una foto
    foto: 'f20', // id de "fotos" que se muestra si no hay video ni poster
  },

  /* ---------- Garantía ---------- */
  // REEMPLAZAR: plazos reales de garantía
  garantia: {
    equipos: 'Garantía oficial del fabricante en todos los equipos.',
    manoDeObra: 'Garantía sobre nuestra mano de obra.',
  },
};
