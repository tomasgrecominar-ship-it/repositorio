# Email corporativo — Kila Estudio

Guía para crear **hola@**, **proyectos@** y **soporte@kilaestudio.com.ar** y que los mails
del sitio (formulario de contacto vía Resend) lleguen a la bandeja de entrada y no a spam.

> Antes de empezar: el dominio `kilaestudio.com.ar` tiene que estar **registrado en nic.ar**
> y sus DNS **delegados a Vercel** (ver Paso 0). Sin dominio no se pueden crear casillas.

---

## Resumen: qué casilla hace qué

| Casilla | Uso | Recibe |
|---|---|---|
| `hola@kilaestudio.com.ar` | Contacto general, la que va en el sitio y en las redes | Consultas generales. Es el **remitente** de la respuesta automática del formulario |
| `proyectos@kilaestudio.com.ar` | Presupuestos y clientes activos | El **aviso interno** de cada formulario nuevo |
| `soporte@kilaestudio.com.ar` | Clientes con mantenimiento, `security.txt`, reportes DMARC | Pedidos de soporte |

---

## Paso 0 — Dominio y DNS en Vercel

1. Registrá `kilaestudio.com.ar` en <https://nic.ar> con tu clave fiscal (a tu nombre).
2. En Vercel: **Project → Settings → Domains → Add** → `kilaestudio.com.ar`.
   Elegí la opción de usar los **nameservers de Vercel**.
3. En nic.ar: **Mis dominios → kilaestudio.com.ar → Delegaciones** → cargá:
   - `ns1.vercel-dns.com`
   - `ns2.vercel-dns.com`
4. La delegación tarda entre minutos y 24 h. Comprobá con:
   ```bash
   dig NS kilaestudio.com.ar +short
   ```

Desde ahí, **todos los registros DNS de esta guía se cargan en Vercel**:
**Dashboard → Domains → kilaestudio.com.ar → DNS Records → Add**.
(También se puede usar la CLI: `vercel dns add kilaestudio.com.ar <nombre> <tipo> <valor> [prioridad]`).

> En Vercel, el campo **Name** va *sin* el dominio: para la raíz se deja vacío (o `@`),
> para `send.kilaestudio.com.ar` se escribe solo `send`.

---

## Opción A (recomendada para empezar) — Zoho Mail, plan *Forever Free*

- Gratis hasta 5 usuarios, 5 GB por casilla, adjuntos de hasta 25 MB.
- Limitación: el plan gratis **no tiene IMAP/POP/SMTP**. Se usa desde la web
  (mail.zoho.com) o la app **Zoho Mail** (Android/iOS). No se puede leer desde Gmail u Outlook.
  Si más adelante lo necesitás, el plan **Mail Lite** lo habilita (verificá el precio vigente).

### A.1 Crear la cuenta

1. Entrá a <https://www.zoho.com/mail/zohomail-pricing.html> y bajá hasta **Forever Free Plan → Sign up now**.
   (Si no aparece, buscá "Forever Free" en esa página; a veces está al final).
2. Elegí **"Sign up with a domain I already own"** → `kilaestudio.com.ar`.
3. Creá el primer usuario: **hola**@kilaestudio.com.ar (queda como administrador).
4. Usá el centro de datos **US (zoho.com)**: los registros de abajo corresponden a ese.

### A.2 Verificar el dominio

Zoho te muestra un TXT del estilo `zoho-verification=zbXXXXXXXX.zmverify.zoho.com`.

| Tipo | Name | Valor | TTL |
|---|---|---|---|
| TXT | *(vacío / @)* | `zoho-verification=zbXXXXXXXX.zmverify.zoho.com` ← **copiá el tuyo** | 3600 |

Cargalo en Vercel y tocá **Verify** en Zoho.

### A.3 Crear las otras casillas

**Admin Console (mailadmin.zoho.com) → Users → Add**:
- `proyectos@kilaestudio.com.ar`
- `soporte@kilaestudio.com.ar`

> Alternativa para ahorrar usuarios: crear solo `hola@` y agregar `proyectos@` y `soporte@`
> como **alias** (Users → hola → Mail aliases), o como **grupos** (Groups) si en el futuro
> más de una persona tiene que recibirlos.

### A.4 Registros MX (recepción)

| Tipo | Name | Valor | Prioridad | TTL |
|---|---|---|---|---|
| MX | *(vacío / @)* | `mx.zoho.com` | 10 | 3600 |
| MX | *(vacío / @)* | `mx2.zoho.com` | 20 | 3600 |
| MX | *(vacío / @)* | `mx3.zoho.com` | 50 | 3600 |

### A.5 SPF

| Tipo | Name | Valor | TTL |
|---|---|---|---|
| TXT | *(vacío / @)* | `v=spf1 include:zohomail.com ~all` | 3600 |

> Tiene que existir **un solo** registro SPF en la raíz. Resend **no** va acá (usa el subdominio
> `send`, ver Paso R). Si algún día sumás otro servicio que mande desde la raíz, se agrega
> en este mismo registro: `v=spf1 include:zohomail.com include:otro.com ~all`.

### A.6 DKIM

1. **Admin Console → Domains → kilaestudio.com.ar → Email Configuration → DKIM → Add**.
2. Selector: `zmail` → **Generate**.
3. Zoho muestra un valor largo que empieza con `v=DKIM1; k=rsa; p=MIIBIjAN...`.

| Tipo | Name | Valor | TTL |
|---|---|---|---|
| TXT | `zmail._domainkey` | `v=DKIM1; k=rsa; p=...` ← **copiá el tuyo completo** | 3600 |

4. Volvé a Zoho → **Verify** → que quede en estado *Enabled*.

Seguí con **Paso R (Resend)** y **Paso D (DMARC)**.

---

## Opción B — Google Workspace (pago)

Conviene si querés Gmail como interfaz, Calendar/Meet/Drive con el dominio, o IMAP desde el primer día.
Plan **Business Starter** (consultá el precio vigente por usuario en
<https://workspace.google.com/intl/es-419/pricing>). Para no pagar 3 usuarios: 1 usuario `hola@`
+ `proyectos@` y `soporte@` como **alias** (Admin → Usuarios → hola → Alias), sin costo extra.

1. Alta en <https://workspace.google.com> con el dominio `kilaestudio.com.ar`.
2. Verificación: Google da un TXT `google-site-verification=...` → cargalo en la raíz.
3. Registros:

| Tipo | Name | Valor | Prioridad |
|---|---|---|---|
| MX | *(vacío / @)* | `smtp.google.com` | 1 |
| TXT | *(vacío / @)* | `v=spf1 include:_spf.google.com ~all` | — |
| TXT | `google._domainkey` | valor generado en **Admin → Apps → Google Workspace → Gmail → Autenticar correo electrónico** (2048 bits) | — |

4. Después de cargar el DKIM, volvé a esa pantalla y tocá **Iniciar autenticación**.

Seguí con **Paso R** y **Paso D** (son iguales para ambas opciones).

---

## Paso R — Resend (mails que envía el sitio)

El formulario del sitio manda dos mails con Resend:
1. **Respuesta automática** al cliente, desde `Kila Estudio <hola@kilaestudio.com.ar>`.
2. **Aviso interno** a `proyectos@kilaestudio.com.ar`, con *Reply-To* = email del cliente
   (así respondés directo desde tu casilla).

### R.1 Alta del dominio

1. Creá una cuenta en <https://resend.com> (el plan gratis alcanza para el volumen de un formulario).
2. **Domains → Add Domain** → `kilaestudio.com.ar`.
   Región: **South America (São Paulo) – sa-east-1** (la más cercana a Argentina) o la default
   `us-east-1`. La región cambia el valor del MX, por eso **copiá exactamente lo que muestra Resend**.
3. Resend muestra 3 registros. Quedan así (ejemplo con `sa-east-1`):

| Tipo | Name | Valor | Prioridad |
|---|---|---|---|
| MX | `send` | `feedback-smtp.sa-east-1.amazonses.com` | 10 |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | — |
| TXT | `resend._domainkey` | `p=MIGfMA0GCSq...` ← **copiá el tuyo** | — |

> Por qué no choca con Zoho/Google: el MX y el SPF de Resend van en el **subdominio `send`**,
> no en la raíz. Tus casillas siguen recibiendo por los MX de la raíz.

4. **Verify DNS Records** → estado *Verified*.

### R.2 Clave de API

1. **API Keys → Create API Key** → nombre `kilaestudio-web`, permiso **Sending access**,
   dominio `kilaestudio.com.ar`.
2. Copiala **una sola vez** y cargala en Vercel:
   **Project → Settings → Environment Variables**:

| Variable | Valor |
|---|---|
| `RESEND_API_KEY` | `re_...` (secreta, nunca en el repo) |
| `MAIL_FROM` | `Kila Estudio <hola@kilaestudio.com.ar>` |
| `MAIL_TO` | `proyectos@kilaestudio.com.ar` |
| `PUBLIC_TURNSTILE_SITE_KEY` | clave pública de Cloudflare Turnstile |
| `TURNSTILE_SECRET_KEY` | clave secreta de Cloudflare Turnstile (secreta) |

> Turnstile: en <https://dash.cloudflare.com> → **Turnstile → Add widget** → dominio `kilaestudio.com.ar`,
> modo **Managed**. Copiá la *Site Key* y la *Secret Key*. Hay un ejemplo de todas las variables en `.env.example`.
> Sin `RESEND_API_KEY` el formulario funciona en "modo prueba" en local (no envía mails); en producción es obligatoria.

> La clave **nunca** se pega en el código, en chats ni en mails. El `.env` local está en `.gitignore`.

---

## Paso D — DMARC

DMARC le dice a Gmail, Outlook, etc. qué hacer con mails que dicen venir de tu dominio
pero no pasan SPF/DKIM (suplantación). Con `p=quarantine` van a spam.

| Tipo | Name | Valor |
|---|---|---|
| TXT | `_dmarc` | `v=DMARC1; p=quarantine; pct=100; rua=mailto:soporte@kilaestudio.com.ar; adkim=r; aspf=r` |

- `rua` → te llega un reporte diario (XML) a `soporte@` con quién manda mails a tu nombre.
  Si molesta, creá un filtro en esa casilla para archivarlos en una carpeta "DMARC".
- **Cargalo recién cuando SPF y DKIM de Zoho (o Google) y Resend estén verificados**; si no,
  tus propios mails podrían ir a spam.
- Más adelante, si los reportes muestran que todo pasa, se puede subir a `p=reject`.

---

## Tabla final (Opción A: Zoho + Resend)

Así tiene que verse la zona DNS completa en Vercel (además de los registros que Vercel crea
solos para el sitio web):

| Tipo | Name | Valor | Prioridad |
|---|---|---|---|
| TXT | @ | `zoho-verification=zb....zmverify.zoho.com` | — |
| MX | @ | `mx.zoho.com` | 10 |
| MX | @ | `mx2.zoho.com` | 20 |
| MX | @ | `mx3.zoho.com` | 50 |
| TXT | @ | `v=spf1 include:zohomail.com ~all` | — |
| TXT | `zmail._domainkey` | `v=DKIM1; k=rsa; p=...` | — |
| MX | `send` | `feedback-smtp.sa-east-1.amazonses.com` | 10 |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | — |
| TXT | `resend._domainkey` | `p=...` | — |
| TXT | `_dmarc` | `v=DMARC1; p=quarantine; pct=100; rua=mailto:soporte@kilaestudio.com.ar; adkim=r; aspf=r` | — |

---

## Verificación

Desde cualquier terminal:

```bash
dig MX  kilaestudio.com.ar +short
dig TXT kilaestudio.com.ar +short                 # SPF + verificación
dig TXT zmail._domainkey.kilaestudio.com.ar +short
dig TXT resend._domainkey.kilaestudio.com.ar +short
dig TXT send.kilaestudio.com.ar +short
dig TXT _dmarc.kilaestudio.com.ar +short
```

Pruebas de punta a punta:

1. Desde tu Gmail personal, mandá un mail a `hola@`, `proyectos@` y `soporte@` → tienen que llegar.
2. Respondé desde `hola@` a tu Gmail → en Gmail: **⋮ → Mostrar original** →
   `SPF: PASS`, `DKIM: PASS`, `DMARC: PASS`.
3. Entrá a <https://www.mail-tester.com>, mandá un mail a la dirección que te da → objetivo **10/10**.
4. Con el sitio publicado: completá el formulario → te llega el aviso a `proyectos@` y la
   respuesta automática a tu Gmail, ambos fuera de spam y con `DKIM: PASS` (dominio `kilaestudio.com.ar`).

---

## Firma

Abrí [`docs/firma-email.html`](./firma-email.html) en el navegador, completá nombre, cargo y WhatsApp,
y tocá **Copiar firma**. Después:

- **Zoho:** Configuración (⚙) → **Firma** → Agregar → pegá → asignala a la casilla.
- **Gmail / Workspace:** ⚙ → Ver todos los ajustes → General → **Firma** → Crear → pegá.

> El logo de la firma se carga desde `https://kilaestudio.com.ar/email/kila-monograma-email.png`,
> así que se ve recién cuando el sitio esté publicado en ese dominio.

## Plantillas de los mails del formulario

- [`emails/autorespuesta.html`](../emails/autorespuesta.html) (+ `.txt`) — al cliente.
- [`emails/aviso-interno.html`](../emails/aviso-interno.html) (+ `.txt`) — a `proyectos@`.

Usan variables `{{nombre}}`, `{{email}}`, etc. que completa la función del formulario
(Etapa 5), siempre **escapando el HTML** de lo que escribe el usuario.
La lista completa de variables y reglas está en [`emails/README.md`](../emails/README.md).

Las imágenes de los mails y la firma están en `public/email/` y se regeneran desde el logo con
`node scripts/exportar-png-email.cjs`.
