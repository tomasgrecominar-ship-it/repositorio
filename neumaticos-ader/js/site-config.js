/*!
 * Neumáticos Ader: DATOS DEL SITIO
 * ---------------------------------------------------------------
 * Este es el ÚNICO archivo que hay que tocar para completar datos.
 * Regla: mientras un dato esté vacío ('' o [] o null), el bloque que lo usa
 * NO se muestra en el sitio. Nunca se publica "[COMPLETAR]" ni "EJEMPLO".
 * No inventar datos: cargá solo información real y verificada.
 */
window.ADER_CONFIG = {
  /* WhatsApp en formato internacional, solo números: 549 + código de área sin 0 + número sin 15.
     Ejemplo de formato: 5491112345678. Mientras esté vacío, los botones de WhatsApp llaman por teléfono. */
  whatsapp: '',

  /* Teléfono fijo (ya confirmado). */
  telefono: '+541147636436',
  telefonoVisible: '011 4763-6436',

  /* Calificación de Google. Verificá los números en el perfil de Google antes de publicar.
     Si dejás rating en null, se ocultan las estadísticas y el sello del hero. */
  google: {
    rating: 4.5, // ej.: 4.5
    opiniones: 250, // cantidad de opiniones (se muestra como "+250")
    url: 'https://www.google.com/maps/search/?api=1&query=Neum%C3%A1ticos+Ader+Villa+Adelina',
  },

  /* Años de trayectoria (número). Vacío = se oculta la cifra. */
  aniosTrayectoria: null,

  /* Marcas con las que trabajan. Podés poner solo el nombre o nombre + logo:
     { nombre: 'Marca', logo: 'assets/marcas/marca.svg' }. Vacío = se oculta la sección. */
  marcas: [],

  /* Reseñas REALES de Google, copiadas textual y con permiso de uso.
     { nombre: 'Juan P.', texto: '...', estrellas: 5, fecha: 'hace 2 meses' }. Vacío = se oculta la sección. */
  resenas: [],

  /* Redes sociales (URL completa). Vacío = no se muestra el ícono. */
  instagram: '',
  facebook: '',

  /* Horarios por día (0 = domingo … 6 = sábado): [abre, cierra] en horas (8.5 = 8:30).
     null = cerrado. El sábado queda sin mostrar mientras sea undefined. */
  horarios: {
    1: [8, 18],
    2: [8, 18],
    3: [8, 18],
    4: [8, 18],
    5: [8, 18],
    6: undefined, // SÁBADO: completar con [8, 13] (por ejemplo) o null si está cerrado
    0: null,
  },

  /* Servicios a confirmar: true = lo ofrecen (se muestra), false o null = se oculta. */
  servicios: {
    frenos: null,
    amortiguadores: null,
    aceite: null,
  },
};
