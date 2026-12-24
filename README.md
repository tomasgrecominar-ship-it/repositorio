# El Paraíso del Barbero

Tienda web para tomar pedidos. Cada producto tiene su propia página, y el pedido sale como mensaje por Instagram o WhatsApp. No cobra en línea.

## Manual para Bruno

Todo lo del día a día está en un solo archivo: **`productos.js`**. Se abre con cualquier editor de texto, se cambia, se guarda y se vuelve a subir.

### Activar WhatsApp
En `NEGOCIO`, completar `whatsapp` con el número, código de país incluido y sin signos: `whatsapp: "5491122334455"`. Vacío, los pedidos salen por Instagram.

### Cambiar un precio
- **Un precio:** `precio: 9000`
- **Sin precio:** `precio: null` muestra "Precio a consultar".
- **Más barato por cantidad:** `precio: 7500, porCantidad: [[6, 7000], [12, 6000]]` (desde 6, $7.000 cada uno; desde 12, $6.000).
- **Oferta:** agregar `antes: 38000` para mostrar el precio anterior tachado.
- **Unidad, caja o variante:** `opciones: [["Por unidad", 2000], ["Caja", 23000]]` en lugar de `precio`.

Los números van sin puntos ni signo pesos.

### Agregar un producto
1. Guardar la foto en `img/`, sin espacios en el nombre. Mejor cuadrada y sin textos encima.
2. Copiar un producto completo, desde `{` hasta `},`, y pegarlo en su categoría.
3. Cambiar los datos. El `id` no se puede repetir.
4. Si no hay foto sin fondo, borrar `recorte` y `borde`. La página usa la foto común.

### Portada
- `DESTACADOS` es la lista de productos de "Selección de la casa".
- `CATEGORIAS` tiene el nombre, la frase y la foto de cada categoría.

### Quitar un producto
Borrar su bloque completo. Si estaba en `DESTACADOS`, se quita solo de la portada. No borrar un producto que sea `tapa` de una categoría sin poner otro.

## Antes de publicar
1. Confirmar los precios y completar los que dicen `precio: null`.
2. Cargar el WhatsApp.
3. Revisar los textos de envíos, pagos y preguntas frecuentes en `index.html`.

## Archivos
`index.html` textos de la portada, `estilos.css` diseño, `app.js` funcionamiento, `productos.js` catálogo, `img/` fotos, `img/estudio/` fotos sin fondo, `img/mini/` versiones livianas para el listado (si falta una, se usa la foto común), `video/` videos.
