# Datos pendientes del sitio de Kila Estudio

Todo el contenido editable está en `src/data/*.json`. Regla del sitio: **mientras un dato
esté en `"TODO"` o vacío, el bloque que lo usa no se publica** (en desarrollo se ve un
recuadro "TODO" para encontrarlo; en producción no aparece nada). Nunca se inventan datos.

Al compilar (`npm run build`) la consola lista los pendientes que quedan.

| Dato | Dónde | Qué se oculta mientras falte |
| --- | --- | --- |
| Número de WhatsApp (formato `5491112345678`) | `site.json` → `whatsapp.numero` | Botón flotante, botones "Escribinos por WhatsApp", link del footer |
| Instagram y LinkedIn (URL completa) | `site.json` → `redes[].url` | Íconos de redes en el footer y `sameAs` en los datos estructurados |
| Razón social, CUIT y QR de Data Fiscal (ARCA) | `site.json` → `fiscal` | Línea fiscal del footer |
| Dominio de Plausible | `site.json` → `analytics.plausibleDomain` | Script de estadísticas |
| Testimonios reales con permiso escrito | `site.json` → `testimonios` (`enabled: true` + `items`) | Sección de testimonios |
| Plan, desafío y link en vivo de Nexa Salud y Neumáticos Ader | `portfolio.json` → `trabajos[0..1]` | "El problema", plan y botón "Abrir el sitio" del caso |
| Resultados medibles de cada caso | `portfolio.json` → `resultados` | Sección "Resultado" del caso |
| Leyenda de IVA | `planes.json` → `leyendaIva` | Aclaración de IVA en precios |
| Respuesta de la quinta pregunta frecuente | `faq.json` → `preguntas[4].respuesta` | Esa pregunta |
| Precios y planes nuevos de diseño y mantenimiento | `planes.json` | (pendiente de definir: ver las 8 preguntas de precios) |

## Fotos reales

Hay espacios marcados en el código con `FOTO REAL:` para sumar fotos propias
(por ejemplo, un retrato de Tomás para "Por qué Kila"). Buscalos con:

```bash
grep -rn "FOTO REAL" src
```

## Cuando tengas dominio propio

Cambiá `https://kila-estudio.vercel.app` por el dominio en `astro.config.mjs` (`site`),
`src/data/site.json` (`url`) y `public/.well-known/security.txt`.
