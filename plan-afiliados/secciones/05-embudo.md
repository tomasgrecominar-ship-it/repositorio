# Área 5: Contenido y embudo

> Plan para una persona en **Argentina** que publica en **español** sobre **IA y automatización para freelancers y pymes hispanohablantes**. Investigación hecha en **diciembre de 2026** con búsquedas web.
>
> **Aviso de verificación.** Las páginas oficiales (Google Search Central, Kit, Make, n8n, FTC) se consultaron a través de los fragmentos que indexa el buscador. La apertura directa estaba bloqueada en el entorno de investigación. Cada dato lleva su fuente [n]. Los **benchmarks son de terceros y de otros mercados**, no de Argentina ni de este nicho: sirven de referencia y **no como promesa**. Los tiempos y metas internas marcados como *(estimación propia)* son supuestos para planificar.
>
> **Reglas de juego de toda esta sección:**
> - Se reseñan **solo productos usados de verdad**, con evidencia propia (capturas, grabación de pantalla, números reales).
> - Nada de reseñas falsas, testimonios inventados, ingresos prometidos ni "hacete rico con IA".
> - Divulgación de afiliado **siempre**: hablada en el video, escrita en la descripción, al comienzo del artículo y en cada email que tenga links.
> - Los emails van **solo** a quien se suscribió con doble opt-in.

---

## 5.1 Resumen ejecutivo

- **Embudo:** contenido gratuito (YouTube largo + Shorts, luego TikTok/IG) → **página propia con lead magnet** → **secuencia de bienvenida de 5 emails** → **link de afiliado** dentro de un contenido útil (tutorial, comparativa, reseña). El link de afiliado nunca es el primer contacto.
- **Lead magnet principal:** *"Pack de 10 automatizaciones listas para importar en Make y n8n"*. Make permite exportar e importar escenarios como archivo `.json` ("blueprint") [19], y n8n permite importar workflows desde un JSON [20]. En los dos casos las **credenciales no viajan** y el usuario tiene que conectar sus propias cuentas [19][20], así que el pack es seguro de compartir.
- **Benchmarks de referencia (no promesas):**
  - Páginas de captura: la mediana de conversión de landing pages es **6,6 %** en todas las industrias (Unbounce, datos de Q4 2024) [6]. Leadpages estima **5–20 %** para páginas de lead magnet u opt-in [7].
  - Emails de bienvenida: GetResponse informa **83,63 % de apertura y 16,6 % de clics** (informe 2024, emails de 2023) [9].
  - Promedio general de apertura: **35,63 %** en Mailchimp (datos actualizados a dic. 2023) [8]; **41,24 %** en beehiiv para 2025 [10].
  - Las aperturas están **infladas por Apple Mail Privacy Protection**. Por eso conviene medir **clics, clic/apertura y respuestas** [10][11].
- **Alerta sobre Kit:** según el centro de ayuda oficial, el **plan gratuito de Kit no incluye secuencias de email ni automatizaciones visuales**. Incluye hasta 10.000 suscriptores, formularios y landing pages ilimitados, broadcasts ilimitados y etiquetas [13]. El *incentive email*, que entrega el lead magnet con doble opt-in, sí funciona [14]. Más abajo se proponen dos salidas (§5.2.4).
- **Reseñas y comparativas** alineadas con la guía *"Write high quality reviews"* de Google: evidencia de prueba propia, mediciones, qué diferencia al producto, pros y contras, alternativas, links a más de un vendedor cuando aplique, y links de afiliado marcados con `rel="sponsored"` [1][2][5]. Tienen que evitar la "afiliación fina" (*thin affiliation*), que Google trata como spam [3][4].

---

## 5.2 Diseño del embudo

### 5.2.1 Diagrama

```mermaid
flowchart TD
    A["Descubrimiento<br/>YouTube Shorts · TikTok · Reels<br/>(alcance, sin link clicable)"] -->|"video relacionado / link del perfil"| B
    B["Consideración<br/>YouTube largo: tutorial, comparativa, reseña<br/>(link en descripción + divulgación)"] -->|"CTA: descargá el pack"| C
    S["Búsqueda en Google<br/>artículos del mini-sitio"] --> C
    C["Captura<br/>Landing del lead magnet en el mini-sitio<br/>formulario Kit + doble opt-in"] --> D
    D["Incentive email (Kit)<br/>confirma + entrega el pack"] --> E
    E["Secuencia de bienvenida<br/>5 emails en 10-12 días"] --> F
    F["Conversión<br/>link de afiliado dentro de un tutorial<br/>o en la página /recursos"] --> G
    G["Retención<br/>newsletter semanal + nuevos videos<br/>(comisión recurrente 12 meses o de por vida)"]
    B -->|"link directo de afiliado<br/>(minoría de clics)"| F
```

Versión en texto:

```
Shorts/TikTok/Reels ──► Video largo YouTube ──► Landing + lead magnet ──► Incentive email
   (alcance)             (confianza + demo)        (email con doble opt-in)    (entrega)
                                │                                                 │
                                └──► link afiliado (descripción)                  ▼
Google / blog ─────────────────────────────► Landing          Secuencia 5 emails ──► link afiliado
                                                               (valor primero)         en contexto
                                                                      │
                                                                      ▼
                                                       Newsletter semanal (retención)
```

### 5.2.2 Etapas, objetivo, métrica y herramientas gratuitas

| Etapa | Objetivo | Qué se publica | Métrica principal | Herramientas gratis (verificar límites vigentes) |
|---|---|---|---|---|
| **1. Descubrimiento** | Que te conozcan | 3–5 Shorts por semana salidos del video largo, y los mismos cortos en TikTok/Reels (fase 2 del plan de canales) | Vistas, % de visualización, seguidores | CapCut o DaVinci Resolve (edición), OBS Studio (grabar pantalla), Canva (miniaturas), subtítulos automáticos de YouTube |
| **2. Consideración** | Demostrar que sabés y que lo probaste | 1 video largo por semana: tutorial, comparativa o reseña | Retención media, clics en la descripción, comentarios | YouTube Studio (analíticas), capítulos en la descripción, **"video relacionado"** en cada Short que apunte al largo [25] |
| **3. Captura** | Convertir audiencia prestada en lista propia | Landing del lead magnet en el mini-sitio, con formulario de Kit | % de conversión de la landing (referencia: mediana 6,6 % [6]) | Kit gratis: formularios y landings ilimitados [13]; Google Drive o GitHub para alojar los JSON |
| **4. Entrega** | Cumplir la promesa al instante | Incentive email con doble opt-in y link de descarga [14] | % de confirmación del doble opt-in | Kit (incentive email) [14] |
| **5. Nutrición** | Primer resultado rápido y confianza | Secuencia de 5 emails (§5.3) | Clics, respuestas, bajas | Kit pago (secuencias) **o** Systeme.io gratis (ver §5.2.4) |
| **6. Conversión** | Que prueben la herramienta adecuada | Link de afiliado dentro de un tutorial, comparativa o la página `/recursos` | Clics → altas/trials (paneles de PartnerStack, Impact o propios) | Redirecciones propias (`tusitio.com/ir/make`) con UTM para saber qué contenido convierte |
| **7. Retención** | Que sigan pagando y abriendo | Newsletter semanal: 1 automatización nueva y 1 caso real | Clics por envío, bajas, respuestas | Kit broadcasts ilimitados [13] |

**Reglas de links por canal** (detalle en la sección 03): en los Shorts los links de la descripción y los comentarios **no son clicables** [26], así que se usa "video relacionado" [25]. En YouTube largo los links externos van en la descripción y respetan la política de links y spam [27]. En TikTok hay que activar la divulgación de contenido comercial [28]. Los links de afiliado en el sitio llevan `rel="sponsored"` [1].

### 5.2.3 Lead magnets propuestos

Los tres se construyen **con casos que efectivamente armaste y probaste**. Cada uno apunta a un producto distinto del portafolio.

**LM1 (principal): "Pack de 10 automatizaciones listas para importar en Make y n8n, para freelancers"**
- **Formato:** ZIP con 10 blueprints de Make (`.json`) y 10 workflows equivalentes de n8n (`.json`), más un PDF de 1 página por automatización: qué hace, apps que necesita, cuánto consume (operaciones o ejecuciones medidas por vos) y los pasos para conectar las credenciales.
- **Base técnica:** Make importa un blueprint desde el menú "⋯ → Import blueprint" de un escenario nuevo, y el usuario debe crear sus propias conexiones [19]. n8n importa con "Import from File" o pegando el JSON en el canvas. El JSON incluye nombres e IDs de credenciales pero no los secretos [20]. **Antes de exportar, renombrá las credenciales** con nombres genéricos ("Gmail-cliente") para no filtrar datos [20].
- **Contenido sugerido** (todo construido y probado antes de publicar):
  1. Formulario → Google Sheets → email de confirmación al cliente.
  2. Nuevo pago en Mercado Pago o Stripe → registro en planilla → aviso por email o Telegram.
  3. Email con adjunto (factura) → Google Drive en carpeta por mes.
  4. Recordatorio automático de facturas impagas.
  5. Resumen semanal de tareas (Trello/Notion) por email.
  6. Lead de formulario web → CRM simple en Sheets → respuesta con IA (borrador, revisado por humano).
  7. Transcripción de audio o reunión → resumen con IA → Notion.
  8. Publicación cruzada: nuevo video de YouTube → borrador de post para redes.
  9. Texto → locución con ElevenLabs → archivo en Drive (para Shorts o cursos).
  10. Backup semanal de una planilla.
- **Producto relacionado:** Make (35 % por 12 meses) y n8n Cloud (30 % por 12 meses).
- **Aviso honesto dentro del pack:** en la comunidad de Make se reportan errores de "Invalid JSON" al importar algunos blueprints, y los webhooks suelen requerir ajustes después de importar [19]. Incluí una sección "si falla la importación".

**LM2: "¿Make o n8n? Planilla calculadora de costo según tu volumen" (Google Sheets)**
- Vos cargás cuántas veces por mes corre cada automatización y cuántos pasos tiene. La planilla estima operaciones en Make y ejecuciones en n8n, y te deriva a la página oficial de precios. **Los precios no van fijos en la planilla**: hay una celda "precio vigente al [fecha]" que actualizás vos, porque las fuentes de terceros se contradicen (ver sección 02).
- Incluye la opción **n8n self-hosted**, que no genera comisión. Mostrarla es parte de la imparcialidad.
- **Producto relacionado:** Make, n8n Cloud, Hostinger (VPS para quien quiera self-host, si está en el programa).

**LM3: "Kit de voz IA para freelancers: 15 guiones de locución + checklist de uso responsable"**
- Plantillas para intros de video, audios de cursos y mensajes de bienvenida. Checklist: consentimiento para clonar voces, aviso de voz sintética, derechos de uso comercial según el plan.
- **Producto relacionado:** ElevenLabs (22 % por 12 meses). Complemento: Systeme.io para alojar el curso o el embudo donde se usa ese audio.

**Prioridad:** lanzar **LM1** primero (es el más alineado con el ángulo y el que más se puede demostrar en video). LM2 y LM3 funcionan como *content upgrades* dentro de videos o artículos puntuales. Kit permite una landing por lead magnet con su propio incentive email [14].

### 5.2.4 Kit gratis no trae secuencias: dos salidas

Según la ayuda oficial de Kit, las **secuencias y las automatizaciones visuales son de los planes Creator y Creator Pro**, no del Free [13]. Algunas páginas de terceros dicen que el plan gratis incluye "1 automatización", pero la página oficial no lo menciona [13]. Opciones:

| Opción | Cómo funciona | Pros | Contras |
|---|---|---|---|
| **A. Kit Free + "tandas semanales" (recomendada al inicio)** | El incentive email entrega el pack [14]. Cada suscriptor recibe una etiqueta con la semana de alta. Los 5 emails están guardados como borradores y cada lunes y jueves se mandan como **broadcast** al segmento de la tanda correspondiente (broadcasts y segmentación están en el plan gratis [13]) | $0. Mantiene la decisión de canal (Kit), que acepta links de afiliado marcados [15] | ~20–30 min por semana de trabajo manual *(estimación propia)*; el timing no es exacto |
| **B. Pasar a Kit Creator cuando la lista lo justifique** | Secuencia automática real | Cero trabajo manual | Costo: terceros informan ~USD 33/mes con 1.000 suscriptores en pago anual [16] (verificar en kit.com) |
| **C. Alternativa: Systeme.io gratis** | El plan free figura con hasta **2.000 contactos y envíos ilimitados** en la web oficial [17][18]. Terceros indican **1 regla de automatización y 1 campaña** (una secuencia), sin confirmación oficial [17] | La secuencia sale gratis, y además Systeme.io es producto afiliado (60 % de por vida): usarlo de verdad habilita una reseña honesta | Partís la herramienta de email en dos. Revisá su política sobre links de afiliado antes de usarlo |

**Criterio sugerido** *(estimación propia)*: empezar con la opción A. Pasar a B cuando las comisiones mensuales cubran el plan, o antes si el trabajo manual te come la grabación de videos.

---

## 5.3 Secuencia de bienvenida (5 emails)

**Configuración:** doble opt-in activado (Kit lo recomienda [14]). Remitente con tu nombre real. Texto plano o HTML simple. 1 CTA principal por email. **Divulgación en todo email que tenga links de afiliado.** Footer con la baja visible.

**Bloque de divulgación estándar** (va arriba del primer link de afiliado, no escondido en el footer; la FTC pide que sea "difícil de pasar por alto" [21][22]):
> *Transparencia: algunos links de este email son de afiliado. Si contratás un plan pago a través de ellos, recibo una comisión sin costo extra para vos. Solo recomiendo herramientas que uso en mi propio trabajo, y siempre te cuento la opción gratuita si existe.*

**Ritmo:** E1 inmediato (o con el incentive email) · E2 día 2 · E3 día 4 · E4 día 7 · E5 día 10 *(estimación propia; con la opción A queda aproximado)*.

---

**Email 1: "Tu pack de automatizaciones (y cómo importarlo en 5 minutos)"**
- **Objetivo:** entregar, lograr el primer uso y que el suscriptor responda (eso mejora la entregabilidad y te da información).
- **Cuerpo:**
  1. Link de descarga, aunque ya haya salido en el incentive email.
  2. "Empezá por la automatización #1": 3 pasos para importarla en Make o n8n, con un GIF de 20 segundos.
  3. Quién soy en 3 líneas: freelancer en Argentina, qué automaticé en mi propio negocio, sin cifras infladas.
  4. Pregunta para responder: *"¿A qué te dedicás y qué tarea repetitiva odiás más? Respondé con una línea."* (Usá las respuestas para etiquetar por profesión.)
- **Links de afiliado:** ninguno. El email 1 es pura entrega.

**Email 2: "La automatización que me ahorra [X] horas por semana (paso a paso)"**
- **Objetivo:** dar un *quick win* real y presentar Make como herramienta.
- **Cuerpo:**
  1. El problema concreto (por ejemplo, copiar a mano los datos de clientes del formulario a la planilla).
  2. La solución con la automatización #1 del pack, con capturas propias.
  3. **Número real medido por vos.** Si todavía no lo mediste, decí "en mi caso, unos minutos por cliente", sin redondear para arriba.
  4. "Para correrla necesitás una cuenta de Make; el plan gratuito alcanza para probar" (verificá que siga existiendo).
  5. Bloque de divulgación y link de afiliado a Make. Link al video tutorial de YouTube.
- **CTA:** "Mirá el tutorial de 9 minutos" (el video es el que convierte mejor a afiliado, porque muestra la herramienta).

**Email 3: "Make vs n8n: cuál te conviene a vos (sin vueltas)"**
- **Objetivo:** ayudar a decidir con criterios claros. Acá está la mayor intención de compra de la secuencia.
- **Cuerpo:**
  1. Tabla de 5 filas: curva de aprendizaje, modelo de precio (operaciones vs. ejecuciones), opción self-hosted, IA/agentes, comunidad en español.
  2. "Elegí Make si…" y "elegí n8n si…".
  3. Una opción **sin comisión**: n8n self-hosted si tenés perfil técnico.
  4. Link a la planilla LM2 (calculadora de costo).
  5. Bloque de divulgación y links de afiliado a Make y a n8n Cloud, más un link a la comparativa completa en el blog.
- **CTA:** "Calculá tu costo con la planilla".

**Email 4: "Caso real: así automaticé [proceso] en un negocio argentino"**
- **Objetivo:** prueba social **verificable**: tu propio negocio o un cliente que dio su permiso por escrito.
- **Cuerpo:**
  1. Contexto: qué hacía el negocio a mano, con nombre o anonimizado según el permiso.
  2. Apps locales en juego (Mercado Pago, WhatsApp, Tiendanube), lo que se automatizó y lo que **no** se pudo.
  3. Resultado medido antes/después (tiempo, errores), con fecha y método. Sin facturación inventada.
  4. Lo que costó en USD y cómo se pagó desde Argentina (tarjeta o cuenta en dólares; ver §5.4.1).
  5. Link al video del caso. El link de afiliado a la herramienta usada va con divulgación.
- **CTA:** "Respondé este email con tu proceso y lo uso de ejemplo en un video" (con permiso).

**Email 5: "Mi stack completo de IA para freelancers (y qué viene cada semana)"**
- **Objetivo:** presentar el resto del portafolio sin presionar y dejar claras las expectativas de la newsletter.
- **Cuerpo:**
  1. Stack por función: automatizar (Make/n8n), voz (ElevenLabs), embudos y cursos (Systeme.io), SEO (Semrush, solo si lo usás de verdad; tiene prueba), web (Hostinger).
  2. Una línea por herramienta: para qué la uso, cuándo **no** la recomiendo y si tiene plan gratis.
  3. Link a la página `/recursos`, con la divulgación arriba.
  4. "Desde la semana que viene recibís 1 email por semana: 1 automatización + 1 novedad de IA útil."
  5. Recordatorio de que se pueden dar de baja con un clic.
- **CTA:** "Mirá la página de recursos" y, de forma secundaria, "decime qué querés que automatice en el próximo video".

**Métricas a vigilar:** clics y clic/apertura por email, respuestas y bajas. **No optimizar por aperturas**, que están infladas por Apple MPP [10][11]. Referencias externas para comparar, no para prometer: bienvenida 83,63 % apertura / 16,6 % clic (GetResponse) [9]; promedio general ~35–41 % de apertura [8][10]; promedio de creadores en Kit 36 % (enero de 2022, dato viejo) [12].

---

## 5.4 Diez ideas de contenido

| # | Título | Formato / canal | Intención de búsqueda | Afiliado relacionado | Gancho (primeros 3 segundos) |
|---|---|---|---|---|---|
| 1 | **Make desde cero en español: tu primera automatización en 10 minutos (2027)** | YouTube largo + 3 Shorts | Informativa / "cómo empezar" | Make | *"Este formulario se pasa solo a una planilla y le contesta al cliente. Te muestro cómo, desde cero."* (pantalla con la automatización corriendo) |
| 2 | **Make vs n8n vs Zapier: los probé con la misma automatización** | YouTube largo + artículo comparativo | Comercial / comparación | Make, n8n Cloud | *"Misma tarea, tres herramientas, cronómetro en pantalla."* |
| 3 | **n8n Cloud o n8n en tu propio servidor: cuánto cuesta de verdad** | YouTube largo + artículo | Comercial / precio | n8n Cloud, Hostinger (VPS) | *"n8n es gratis… hasta que no lo es. Hagamos la cuenta."* |
| 4 | **Automaticé los cobros de Mercado Pago con Make (caso real)** | YouTube largo + Short | Transaccional-informativa / caso local | Make | *"Cada vez que me pagan por Mercado Pago, pasa esto solo."* (notificación + fila nueva en la planilla) |
| 5 | **Cloné mi voz con ElevenLabs para mis videos: lo bueno, lo malo y lo legal** | YouTube largo + Short comparando voz real vs IA | Reseña / evaluación | ElevenLabs | *"¿Cuál de estas dos voces es la mía?"* (dos audios, sin revelar) |
| 6 | **3 automatizaciones que todo freelancer debería tener (plantillas gratis)** | Short/TikTok/Reel + carrusel IG | Descubrimiento | Make, n8n (vía lead magnet) | *"Si todavía copiás y pegás datos de clientes, mirá esto."* |
| 7 | **Systeme.io: armé un embudo completo con el plan gratis (reseña honesta)** | YouTube largo + artículo de reseña | Reseña | Systeme.io | *"Landing, emails y curso: cero dólares. Veamos dónde está la trampa."* |
| 8 | **Cómo pagar herramientas en dólares desde Argentina sin morir en el intento (2027)** | YouTube largo + artículo pilar | Informativa local con mucha demanda | Todas (enlaza a reseñas) | *"Tu suscripción de USD 10 no te cuesta USD 10. Te muestro el resumen real."* (resumen de tarjeta, datos tapados) |
| 9 | **Agente de IA en n8n que responde consultas de clientes (y cuándo NO usarlo)** | YouTube largo (tutorial avanzado) | Informativa / tendencia | n8n Cloud | *"Este agente contestó esta consulta solo. Y esta otra la contestó mal: veamos por qué."* |
| 10 | **Semrush para freelancers: ¿vale USD 140 al mes o alcanza con lo gratis?** (solo si lo probaste durante el trial) | YouTube largo + artículo | Comercial / evaluación de precio | Semrush (Impact) | *"Usé Semrush 7 días con un cliente real. Esto es lo único que me sirvió."* |

Notas:
- La idea 10 cita el precio Pro de USD 139,95/mes informado en la sección 02. Hay que **reconfirmarlo el día de la grabación**.
- Las ideas 4 y 8 son el diferencial local: competidores con mucha autoridad no las cubren desde Argentina.
- Cada video largo genera 3–5 Shorts con "video relacionado" apuntando al largo [25].

---

## 5.5 Plantilla de reseña (un producto)

Basada en la guía *"Write high quality reviews"* de Google y en su sistema de reseñas [1][2]. Esa guía pide:
- evidencia de uso propio (fotos, audio, video, links);
- mediciones cuantitativas;
- qué distingue al producto de la competencia;
- comparación con alternativas;
- beneficios **y** desventajas;
- cómo evolucionó respecto de versiones anteriores;
- ayudar a decidir;
- links a más de un vendedor cuando tenga sentido [1][5];
- links de afiliado marcados con `rel="sponsored"` o `rel="nofollow"` [1].

También hay que evitar la "afiliación fina": páginas con links de afiliado y descripciones copiadas sin aporte propio [3][4][29].

```markdown
# [Producto] reseña [año]: lo usé [N semanas/meses] para [tarea concreta]

> **Divulgación:** este artículo tiene links de afiliado. Si contratás a través de ellos,
> recibo una comisión sin costo extra para vos. [Producto] no revisó ni aprobó este texto.
> Lo pagué yo / usé el plan gratis / usé el trial de N días [elegir lo que sea cierto].
> Última actualización: [fecha] · Versión probada: [versión/plan].

## Veredicto rápido (3–4 líneas)
- Para quién SÍ: …
- Para quién NO: …
- Nota/resumen en una frase (sin puntajes inventados; si ponés nota, explicá el criterio).

## Para quién es / para quién no es
| Es para vos si… | No es para vos si… |
|---|---|
| … | … |

## Cómo lo probé (la sección más importante)
- Período y frecuencia de uso: [fechas, horas aproximadas].
- Plan usado y costo real pagado.
- Casos de prueba: [ej.: 3 automatizaciones del pack, 2 proyectos de cliente].
- Evidencia: capturas propias, grabación de pantalla, link al video, archivos de ejemplo.
- Mediciones: [tiempo de configuración, operaciones consumidas, errores, tiempo de respuesta
  del soporte], con método y fecha.
- Qué NO probé (honestidad explícita).

## Qué lo diferencia de la competencia
2–3 puntos concretos, con evidencia.

## Funciones clave (solo las que usé)
### Función 1: qué hace, cómo me fue, captura.
### Función 2: …

## Pros
- … (con un ejemplo de uso real)

## Contras
- … (mínimo 2 contras reales; si no los encontrás, no usaste el producto lo suficiente)

## Cambios respecto de versiones anteriores (si aplica)

## Precios en USD y cómo pagar desde Argentina
| Plan | Precio USD/mes (anual / mensual) | Qué incluye | ¿Me alcanza para…? |
|---|---|---|---|
- Fuente: página oficial de precios, consultada el [fecha]. Los precios pueden cambiar.
- ¿Hay plan gratis o trial? Condiciones.
- **Pagar desde Argentina:** tarjeta de crédito internacional; consumos en moneda extranjera
  con percepción a cuenta de Ganancias, salvo que el resumen se cancele con dólares propios;
  sumar IVA de servicios digitales. Verificar normativa vigente con ARCA o un contador
  [ver 5.5.1].
- Cobros en otra moneda (EUR, por ejemplo): avisarlo.

## Alternativas
| Alternativa | Mejor para | Precio desde | ¿Tiene plan gratis? |
|---|---|---|---|
Incluí al menos una alternativa **sin** programa de afiliados si es buena opción.

## Veredicto final
Recomendación condicionada: "si sos X y necesitás Y, sí; si Z, mejor [alternativa]".
CTA: link de afiliado (rel="sponsored") + link a la página oficial / otro vendedor si aplica.

## Preguntas frecuentes (respuestas cortas, basadas en tu uso)

## Sobre el autor
Quién sos, qué hacés, por qué podés opinar de esto (experiencia real, no títulos inflados).
```

### 5.5.1 Nota para la sección de precios (Argentina, dic. 2026)

- Las notas de prensa de 2026 indican que **siguió vigente una percepción del 30 %** a cuenta de Ganancias sobre los consumos en moneda extranjera con tarjeta, incluidos los servicios digitales.
- Esa percepción **no corresponde si el resumen se paga con dólares propios**, por ejemplo desde una caja de ahorro en USD [24].
- Las fuentes tienen fechas y detalles inconsistentes. **Antes de publicar, confirmá con ARCA o con un contador.** No des esto como asesoramiento impositivo.

---

## 5.6 Plantilla de comparativa (2–4 productos)

```markdown
# [A] vs [B] (vs [C]) en [año]: los probé con [la misma tarea]

> **Divulgación:** contiene links de afiliado de [A] y [B] [aclarar si C no tiene].
> Que un producto tenga o no programa de afiliados NO cambió el veredicto.
> Última actualización: [fecha] · Versiones/planes probados: …

## Respuesta corta
- Elegí **A** si … · Elegí **B** si … · Elegí **C** si …

## Para quién es esta comparativa (y para quién no)

## Cómo los comparé (metodología)
- Misma tarea en todos: [describir], mismo período, mismos datos de prueba.
- Qué medí: tiempo de armado, costo mensual estimado para [volumen], errores,
  curva de aprendizaje (subjetiva, explicada), soporte en español.
- Evidencia: video comparativo, capturas, archivos de la prueba (descargables si se puede).
- Limitaciones de la prueba.

## Tabla comparativa
| Criterio | A | B | C |
|---|---|---|---|
| Precio desde (USD, fecha) | | | |
| Plan gratis | | | |
| Modelo de cobro (operaciones/ejecuciones/usuarios) | | | |
| Tiempo para armar la tarea de prueba (medido) | | | |
| Self-hosting | | | |
| IA / agentes | | | |
| Idioma / comunidad en español | | | |
| Cómo pagar desde Argentina | | | |

## Ronda por ronda (1 sección por criterio)
### Facilidad de uso: quién gana y por qué (con evidencia)
### Precio real para [3 perfiles: freelancer chico, pyme, agencia]
### Potencia / casos avanzados
### Integraciones con apps que se usan en Argentina (Mercado Pago, Tiendanube, WhatsApp)

## Pros y contras de cada uno
### A: Pros / Contras
### B: Pros / Contras
### C: Pros / Contras

## Precios en USD y cómo pagar desde Argentina
(misma estructura que en la reseña + fuente oficial y fecha de consulta)

## Alternativas que no entraron en la comparativa (y por qué)

## Veredicto por perfil
| Perfil | Recomendación | Por qué |
|---|---|---|

## Preguntas frecuentes

## Sobre el autor y cómo se financia este sitio
```

**Checklist antes de publicar una reseña o comparativa** (adaptado de [1][2][3]):
- [ ] Usé el producto en una tarea real y tengo evidencia propia, no capturas de la web oficial.
- [ ] Hay al menos 2 contras reales y al menos 1 alternativa (idealmente una sin comisión).
- [ ] Puse precios con fecha y fuente oficial. Sin "precio especial solo hoy" falso.
- [ ] Los links de afiliado tienen `rel="sponsored"` [1] y la divulgación está arriba, no solo en el footer [21].
- [ ] No hay descripciones copiadas del fabricante [3][29].
- [ ] No hay testimonios, ingresos ni resultados que no pueda demostrar.
- [ ] Hay fecha de última actualización y un plan para revisarla (cada 6 meses, *estimación propia*).

---

## 5.7 Guion modelo: tutorial de YouTube (8–10 min)

**Título:** *"Automatizá tus clientes con Make: formulario → planilla → email automático (tutorial en español 2027)"*
**Producto afiliado:** Make (link en la descripción). **Lead magnet:** LM1.
**Duración objetivo:** ~9 min; unas 1.300–1.500 palabras habladas *(estimación propia)*.

**Descripción (primeras líneas visibles):**
```
Armamos desde cero una automatización con Make: cada vez que un cliente completa tu formulario,
se guarda en Google Sheets y le llega un email de confirmación.
Pack gratis de 10 automatizaciones (Make + n8n): tusitio.com/pack
Make (link de afiliado*): tusitio.com/ir/make
*Divulgación: si contratás un plan pago con este link recibo una comisión, sin costo extra para vos.
El plan gratuito alcanza para seguir este tutorial. Make no patrocina este video.
Capítulos: 0:00 Resultado · 0:40 Qué necesitás · 1:30 Crear cuenta · 2:15 Paso 1 … 8:20 Errores comunes
```

| Tiempo | Sección | Pantalla | Texto hablado (modelo) |
|---|---|---|---|
| **0:00–0:10** | Gancho | Se completa el formulario; aparece una fila nueva en Sheets y llega el email al celular | "Mirá: alguien completa este formulario y en 5 segundos queda guardado en mi planilla y le llega un email de confirmación. No toqué nada. En 9 minutos lo vas a tener armado vos." |
| **0:10–0:40** | Promesa y contexto | Cara a cámara o pantalla | "Soy [nombre], freelancer en Argentina, y esto lo uso en mi propio negocio desde [mes]. Antes copiaba cada consulta a mano. Al final te muestro los 3 errores que me hicieron perder una tarde para que no te pase." |
| **0:40–1:30** | Qué necesitás + **divulgación** | Lista en pantalla: Google Forms, Google Sheets, Gmail, cuenta de Make | "Necesitás un formulario de Google, una planilla, tu Gmail y una cuenta de Make. Para este tutorial alcanza el plan gratuito. **Te aviso desde ya:** el link de Make que está en la descripción es de afiliado; si algún día pasás a un plan pago, me llevo una comisión y a vos no te cuesta más. Si preferís, entrá directo a make.com, funciona igual." *(texto en pantalla: "Link de afiliado en la descripción")* |
| **1:30–2:15** | Crear el escenario | Dashboard de Make → Create scenario | "Entramos a Make, 'Create a new scenario'. Esto es un escenario: una cadena de pasos. El primero siempre es el disparador, lo que hace arrancar todo." |
| **2:15–3:45** | Paso 1: disparador | Módulo Google Forms/Sheets "Watch responses" o "Watch new rows" + conexión de la cuenta | "Buscamos Google Sheets, 'Watch New Rows'. Conectamos la cuenta: ojo, Make te pide permisos, leelos. Elegimos la planilla de respuestas…" (explicar el límite de filas y la frecuencia de ejecución) |
| **3:45–5:15** | Paso 2: email | Módulo Gmail "Send an email", mapear los campos | "Sumamos Gmail, 'Send an email'. Acá está la magia: en 'Para' arrastramos el email del cliente que vino del formulario, y en el asunto ponemos su nombre. Fijate que no escribo el email a mano: lo mapeo." |
| **5:15–6:15** | Prueba en vivo | Run once → formulario de prueba → burbujas de operaciones | "Le damos a 'Run once' y completo el formulario con datos falsos… ¡ahí está! Estas burbujitas te muestran qué pasó en cada paso. Esto que ves son **operaciones**: es lo que Make cuenta para los planes. Esta automatización usa [N medido] operaciones por cliente." |
| **6:15–7:00** | Activar y programar | Scheduling ON, intervalo | "Para que corra solo, activamos el escenario y elegimos cada cuánto revisa. Más seguido consume más operaciones. Para un freelancer con [N] consultas por mes, el plan gratis [alcanza / no alcanza según tu medición]." *(no afirmar sin medir)* |
| **7:00–7:40** | **Mención natural del afiliado y del lead magnet** | Pantalla del pack | "Si te pasás del gratis, la descripción tiene el link de afiliado de Make y en la planilla del pack te dejé una calculadora para estimar cuántas operaciones vas a usar antes de pagar. Y si no querés armarla desde cero, esta misma automatización y 9 más están en el pack gratuito, listas para importar en Make **y** en n8n: solo conectás tus cuentas." |
| **7:40–8:20** | Alternativa honesta | Logo de n8n / captura | "¿Hay otras opciones? Sí: n8n hace lo mismo y lo podés instalar en tu propio servidor. En [video] los comparé con la misma tarea. Si sos más técnico, mirá ese." (tarjeta al video comparativo) |
| **8:20–9:00** | 3 errores comunes | Capturas de errores reales | "Error 1: la planilla tenía filas vacías y el disparador se volvía loco. Error 2: el email salía sin nombre porque cambié el título de la columna. Error 3: dejé el intervalo en 1 minuto y me comí las operaciones del mes en [N] días." *(solo errores que te pasaron)* |
| **9:00–9:20** | Cierre y CTA | Pantalla final con 2 videos | "Si te sirvió, el próximo paso es conectar esto con Mercado Pago, en este video. El pack de automatizaciones está en la descripción. Contame en los comentarios qué tarea querés que automatice." |

**Checklist del video:**
- Divulgación hablada **y** en pantalla dentro del video, además de la escrita en la descripción. La FTC indica que la descripción sola no alcanza para endorsements en video [21][22].
- En Argentina no hay una norma específica para influencers, pero ocultar la relación comercial puede encuadrarse como publicidad engañosa bajo la Ley 24.240 [23]. Si el público incluye España, aplica la normativa UE (ver sección 02).
- Marcá "incluye promoción pagada" en YouTube solo si hay un acuerdo pago con la marca. Para afiliados, la divulgación propia es obligatoria igual.
- Ningún número que no hayas medido. Datos personales tapados en las capturas.
- Fijá un comentario con el link al pack (los links son clicables en los comentarios de videos largos) y otra vez la divulgación.

---

## 5.8 Próximos pasos (30 días, *estimación propia*)

1. **Semana 1:** construir y probar las 10 automatizaciones del LM1 en tus propias cuentas, exportar los JSON [19][20] y armar la landing en Kit con incentive email [14].
2. **Semana 2:** grabar el video tutorial de §5.7 y 3–5 Shorts derivados. Escribir los 5 emails como borradores (opción A, §5.2.4).
3. **Semana 3:** grabar la comparativa Make vs n8n (idea 2) y publicar su versión escrita con la plantilla §5.6.
4. **Semana 4:** revisar métricas (conversión de la landing contra la referencia de 6,6 % [6], clics por email) y decidir el siguiente lead magnet.

---

## Fuentes

1. Google Search Central – Write high quality reviews (buenas prácticas, evidencia de prueba, mediciones, alternativas, múltiples vendedores, rel="sponsored"): https://developers.google.com/search/docs/specialty/ecommerce/write-high-quality-reviews
2. Google Search Central – Google Search's reviews system and your website: https://developers.google.com/search/updates/reviews-update
3. Google Search Central – Spam policies for Google web search (thin affiliation): https://developers.google.com/search/docs/essentials/spam-policies
4. Search Engine Journal – Google updates their spam policy documentation ("thin affiliation"): https://www.searchenginejournal.com/google-updates-their-spam-policy-documentation/528201/
5. Search Engine Journal – Google: product reviews linking to multiple sellers may get boost: https://www.searchenginejournal.com/google-product-reviews-linking-to-multiple-sellers-may-get-boost/476131/
6. Unbounce – Landing page conversion benchmarks (mediana 6,6 %, Q4 2024): https://unbounce.com/landing-page-benchmarks/ (y Search Engine Land: https://searchengineland.com/how-does-your-landing-page-performance-compare-453224)
7. Leadpages – Landing page conversion benchmarks 2026 (lead magnet 5–20 %, estimación propia de Leadpages): https://leadpages.com/blog/landing-page-conversion-benchmarks-2026
8. Mailchimp – Email marketing benchmarks (35,63 % apertura, actualizado dic. 2023): https://mailchimp.com/resources/email-marketing-benchmarks/
9. GetResponse – Email marketing benchmarks (bienvenida 83,63 % / 16,6 %; informe 2024): https://www.getresponse.com/resources/reports/email-marketing-benchmarks
10. beehiiv – The State of Newsletters 2026 (apertura promedio 2025 ≈ 41 %): https://www.beehiiv.com/blog/the-state-of-newsletters-2026
11. Stripo Research – Welcome email open rates (efecto de Apple MPP, actualizado ago. 2026): https://research.stripo.email/welcome-email-open-rates
12. Kit (ConvertKit) – Email marketing stats report (36 % apertura promedio, ene. 2022): https://convertkit.com/email-marketing-stats
13. Kit Help – The Kit free plan (10.000 suscriptores; sin secuencias ni automatizaciones visuales): https://help.kit.com/en/articles/16627071-the-kit-free-plan
14. Kit Help – The incentive email (entrega del lead magnet y doble opt-in): https://help.kit.com/en/articles/2502655-the-incentive-email
15. Kit Help – What type of affiliate marketing is and isn't allowed at Kit: https://help.kit.com/en/articles/4881296-what-type-of-affiliate-marketing-is-and-isn-t-allowed-at-kit
16. Email Vendor Selection – Kit Pricing 2026: https://www.emailvendorselection.com/kit-pricing/
17. Systeme.io – Pricing (plan gratis: 2.000 contactos) y, para límites de automatización (terceros), Lilach Bullock – Systeme.io pricing: https://systeme.io/pricing · https://www.lilachbullock.com/systeme-io-pricing/
18. Systeme.io – Email marketing (envíos ilimitados en el plan gratis): https://systeme.io/email-marketing
19. Make Help Center – Scenario blueprints (exportar/importar .json, conexiones no incluidas): https://help.make.com/blueprints · Comunidad Make – errores de importación: https://community.make.com/t/importing-blueprints-pasting-into-scenario-editor-display-invalid-json-errors/100600
20. n8n Docs – Export and import workflows (JSON con nombres/IDs de credenciales, sin secretos): https://docs.n8n.io/workflows/export-import
21. FTC – FTC's Endorsement Guides: What People Are Asking: https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking
22. FTC – Disclosures 101 for Social Media Influencers: https://www.ftc.gov/influencers
23. Diario Judicial (sept. 2026) – Publicidad en redes sociales: qué exige la normativa argentina a marcas e influencers: https://www.diariojudicial.com/news-104439-publicidad-en-redes-sociales-que-exige-la-normativa-argentina-a-marcas-e-influencers
24. iProfesional (jul. 2026) – Dólar tarjeta: paso a paso para no pagar la percepción del 30 % de ARCA: https://www.iprofesional.com/impuestos/445594-dolar-tarjeta-paso-a-paso-para-no-pagar-la-percepcion-del-30-por-ciento-de-arca-ex-afip
25. YouTube Help – Agregar un video relacionado a tus Shorts: https://support.google.com/youtube/answer/14075157
26. TechCrunch (10/08/2023) – YouTube deshabilita links en Shorts: https://techcrunch.com/2023/08/10/youtube-is-disabling-links-on-shorts-to-cut-down-on-spam
27. YouTube Help – Política de links externos: https://support.google.com/youtube/answer/9054257
28. TikTok Business Help – About the content disclosure setting for creators: https://ads.tiktok.com/help/article/about-the-content-disclosure-setting-for-creators
29. Google Search Central Blog (2014) – Affiliate programs and added value: https://developers.google.com/search/blog/2014/01/affiliate-programs-and-added-value
