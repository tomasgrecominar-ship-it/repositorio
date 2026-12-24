# El Paraíso del Barbero: manual de la página

Página de venta de insumos de barbería. No tiene instalación: se abre `index.html` y funciona.

## Cambiar precios y productos

Todo está en `productos.js`. Cada producto es un renglón:

    { id: "filos", nombre: "Filos Treet", detalle: "...", tipo: "Filos y navajas",
      dibujo: "filos", color: "#8fd6dc", precios: [[1, 9500], [5, 8500], [10, 7400]] }

- **Precio por cantidad:** `[5, 8500]` significa "desde 5 unidades, $8.500 cada una". Van de menor a mayor.
- **Sin precio todavía:** poner `precios: []` y la página muestra "Precio a consultar".
- **Foto real:** guardar la foto en `img/` y agregar `foto: "img/filos.jpg"`. Reemplaza al dibujo.
- **Producto nuevo:** copiar un renglón y cambiarle el `id` (no se puede repetir).
- **Sacar un producto:** borrar su renglón.

## Recibir pedidos por WhatsApp

Arriba de todo en `productos.js`, completar `whatsapp: "54911XXXXXXXX"`. El pedido se abre ya escrito en WhatsApp.
Si queda vacío, se copia el pedido y se abre el chat de Instagram para pegarlo.

## Antes de publicarla

1. Cargar los precios y productos reales.
2. Poner el WhatsApp.
3. Cambiar `muestra: true` por `muestra: false` para sacar el aviso de arriba.
4. Leer en `index.html` los textos de envíos, pagos y preguntas frecuentes y confirmar que sean ciertos.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `productos.js` | Productos, precios y contacto |
| `index.html` | Textos |
| `estilos.css` | Colores y diseño |
| `dibujos.js` | Ilustraciones |
| `app.js` | Carrito, buscador y mensajes |
