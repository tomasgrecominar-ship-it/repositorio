# Plantillas de mail del formulario

| Archivo | Para | Remitente | Asunto sugerido |
|---|---|---|---|
| `autorespuesta.html` / `.txt` | El cliente que completó el formulario | `Kila Estudio <hola@kilaestudio.com.ar>` | `Recibimos tu consulta — Kila Estudio` |
| `aviso-interno.html` / `.txt` | `proyectos@kilaestudio.com.ar` (variable `MAIL_TO`) | el mismo, con **Reply-To = email del cliente** | `Nueva consulta: {{nombre}} · {{plan}}` |

| `aviso-simple.html` | Botón de arrepentimiento: aviso interno (a `MAIL_TO` + `soporte@`) y confirmación al cliente con su código de trámite | el mismo | `Arrepentimiento ARR-…` |

Las envían las funciones `src/pages/api/contacto.ts` y `src/pages/api/arrepentimiento.ts`.
Se manda siempre la versión HTML **y** la de texto (mejora la entrega y se lee en cualquier cliente).

## Variables

| Variable | Contenido | Notas |
|---|---|---|
| `{{nombre}}` | Nombre que escribió | |
| `{{email}}` | Email del cliente | Validado con zod |
| `{{telefono}}` | Teléfono o "No indicado" | Opcional en el formulario |
| `{{negocio}}` | Negocio / empresa o "No indicado" | Opcional |
| `{{plan}}` | Presencia · Profesional · Empresa / E-commerce · Todavía no sé | Lista cerrada (no texto libre) |
| `{{mensaje}}` | Mensaje completo | En HTML: escapado y saltos de línea → `<br>` |
| `{{mensaje_corto}}` | Primeros ~90 caracteres del mensaje | Solo para el preheader |
| `{{pagina}}` | Página desde donde se envió | Ej.: `/planes` |
| `{{fecha}}` | Fecha y hora en `America/Argentina/Buenos_Aires` | Ej.: `1/12/2026 15:42` |
| `{{whatsapp_url}}` | `https://wa.me/<número de Kila>` | Sale de `src/data/site.json` |
| `{{telefono_wa_url}}` | `https://wa.me/<teléfono del cliente>` | Si no dejó teléfono, `mailto:` del cliente |

## Seguridad

- **Todo** lo que escribe el usuario se escapa (`& < > " '`) antes de reemplazar en el HTML.
  Nunca se inserta HTML del usuario sin escapar.
- Los valores se reemplazan una sola vez y no se vuelven a procesar (un `{{...}}` escrito por el usuario queda como texto).
- Asunto: se quitan saltos de línea del nombre para evitar inyección de cabeceras.
- Las imágenes se cargan desde `https://kilaestudio.com.ar/email/` (archivos en `public/email/`).
  Se regeneran con `node scripts/exportar-png-email.cjs`.
