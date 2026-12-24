# El Paraíso del Barbero: manual de la página

Página de venta de insumos de barbería. No tiene instalación: se abre `index.html` y funciona.

## Cambiar precios y productos

Todo está en `productos.js`. Cada producto es un renglón:

    { id: "gorro", nombre: "Gorro para claritos", detalle: "De látex",
      tipo: "Color y peinado", foto: "img/gorro.jpg", precio: 6000 }

- **Cambiar un precio:** cambiar el número de `precio`, sin puntos ni signo $.
- **Descuento por cantidad:** agregar `porCantidad: [[3, 5500], [6, 5000]]`. Significa desde 3 unidades $5.500 cada una, desde 6 $5.000. La página lo muestra y lo calcula sola.
- **Unidad y caja:** usar `opciones: [["Por unidad", 2000], ["Caja", 23000]]` en lugar de `precio`.
- **Oferta:** agregar `antes: 38000` para mostrar el precio anterior tachado.
- **Sin precio:** `precio: null` muestra "Precio a consultar".
- **Producto nuevo:** guardar la foto en `img/`, copiar un renglón y cambiarle el `id` (no se puede repetir).
- **Sacar un producto:** borrar su renglón.

El precio del Polo LED también figura en su sección destacada, en `index.html`.

## Recibir pedidos por WhatsApp

Arriba de todo en `productos.js`, completar `whatsapp: "54911XXXXXXXX"`. El pedido se abre ya escrito en WhatsApp.
Si queda vacío, se copia el pedido y se abre el chat de Instagram para pegarlo.

## Antes de publicarla

1. Confirmar que los precios estén al día y completar los que dicen `precio: null`.
2. Poner el WhatsApp.
3. Leer en `index.html` los textos de envíos, pagos y preguntas frecuentes y confirmar que sean ciertos.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `productos.js` | Productos, precios y contacto |
| `index.html` | Textos |
| `estilos.css` | Colores y diseño |
| `dibujos.js` | Ilustraciones |
| `app.js` | Carrito, buscador y mensajes |
