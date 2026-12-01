# Checklist de lanzamiento — Kila Estudio

Marcá cada paso a medida que lo completás. El orden importa: primero el dominio, después los mails y el sitio.

## 1. Dominio

- [ ] Buscá que `kilaestudio.com.ar` esté libre en <https://nic.ar>.
- [ ] Registralo **a tu nombre** con tu clave fiscal (nic.ar → Ingresar con clave fiscal → Registrar dominio).
- [ ] En Vercel: **Project → Settings → Domains → Add** → `kilaestudio.com.ar` y también `www.kilaestudio.com.ar`
      (configurá `www` para que redirija a la versión sin `www`).
- [ ] En nic.ar → **Delegaciones**, cargá los nameservers de Vercel: `ns1.vercel-dns.com` y `ns2.vercel-dns.com`.
- [ ] Esperá la delegación (de minutos a 24 h) y verificá con `dig NS kilaestudio.com.ar +short`.

## 2. Sitio en Vercel

- [ ] Importá el repositorio en <https://vercel.com/new> (framework: Astro).
- [ ] **Build Command:** `npm run build`. Es necesario para que se apliquen las cabeceras de seguridad.
- [ ] **Node.js Version:** 22.x o superior.
- [ ] Primer deploy OK y el sitio abre en `https://kilaestudio.com.ar`.
- [ ] Opcional: en **Firewall → Rules**, sumá una regla de *Rate Limit* para `/api/*`, por ejemplo 10 pedidos por minuto por IP.

## 3. Email corporativo

Paso a paso completo en [`EMAIL_SETUP.md`](EMAIL_SETUP.md).

- [ ] Creá las casillas `hola@`, `proyectos@` y `soporte@kilaestudio.com.ar` (Zoho gratis o Google Workspace).
- [ ] Cargá en Vercel → Domains → DNS los registros **MX**, **SPF** y **DKIM** del proveedor de correo.
- [ ] Probá recibir y enviar desde cada casilla.
- [ ] Armá la firma con [`firma-email.html`](firma-email.html) y cargala en cada casilla.

## 4. Formulario (Resend + Turnstile)

- [ ] **Resend:** agregá el dominio, cargá sus 3 registros DNS (MX y TXT de `send`, DKIM `resend._domainkey`) y
      esperá a que figure *Verified*.
- [ ] **Resend:** creá una API key con permiso solo de envío.
- [ ] **Cloudflare Turnstile:** creá un widget para `kilaestudio.com.ar` en modo *Managed*.
- [ ] Cargá en Vercel → Settings → Environment Variables (entorno *Production*):
  - [ ] `RESEND_API_KEY`
  - [ ] `MAIL_FROM` = `Kila Estudio <hola@kilaestudio.com.ar>`
  - [ ] `MAIL_TO` = `proyectos@kilaestudio.com.ar`
  - [ ] `PUBLIC_TURNSTILE_SITE_KEY`
  - [ ] `TURNSTILE_SECRET_KEY`
- [ ] Volvé a publicar (Deployments → Redeploy), así toma la clave pública de Turnstile.
- [ ] Cuando SPF y DKIM (del correo y de Resend) estén verificados, cargá **DMARC**:
      `_dmarc` → `v=DMARC1; p=quarantine; pct=100; rua=mailto:soporte@kilaestudio.com.ar; adkim=r; aspf=r`.

## 5. Prueba de punta a punta

- [ ] Completá `/contacto` desde el celular y desde la compu, con tu Gmail personal:
  - [ ] te llega el **aviso interno** a `proyectos@` y, si respondés, la respuesta le llega al "cliente";
  - [ ] te llega la **respuesta automática** a tu Gmail, fuera de spam;
  - [ ] en Gmail → ⋮ → *Mostrar original*: `SPF: PASS`, `DKIM: PASS`, `DMARC: PASS`.
- [ ] Completá `/legales/arrepentimiento`: ves el código de trámite y te llega por mail.
- [ ] Mandá un mail a la dirección que te da <https://www.mail-tester.com> → objetivo **10/10**.
- [ ] Probá "Quiero este plan" y "Hablar por WhatsApp" (una vez cargado el número).

## 6. Seguridad

- [ ] <https://securityheaders.com/?q=kilaestudio.com.ar> → objetivo **A+**.
- [ ] <https://www.ssllabs.com/ssltest/analyze.html?d=kilaestudio.com.ar> → objetivo **A** o A+.
- [ ] <https://kilaestudio.com.ar/.well-known/security.txt> abre bien.
- [ ] Opcional, con cuidado: cuando todo el dominio y sus subdominios funcionen siempre con HTTPS, inscribilo en
      <https://hstspreload.org>. Salir de esa lista tarda meses.
- [ ] Revisá que **Dependabot** esté activo en GitHub (Settings → Code security) y aceptá sus pull requests de
      seguridad.
- [ ] Antes del **1/12/2027**, actualizá la fecha `Expires` de `public/.well-known/security.txt`.
- [ ] El repositorio es **público**: en el historial y en `portfolio.json` figuran el nombre "Syemed" y las URLs de
      prueba. Si querés mantener la confidencialidad de Nexa Salud, pasalo a privado (GitHub → Settings → General →
      Danger Zone → Change visibility). Vercel sigue funcionando igual.

## 7. Google y analítica

- [ ] <https://search.google.com/search-console> → agregá la propiedad de dominio (verificación por TXT en Vercel DNS).
- [ ] En Search Console → **Sitemaps** → `https://kilaestudio.com.ar/sitemap-index.xml`.
- [ ] Revisá los datos estructurados en <https://search.google.com/test/rich-results> con la home y `/planes`.
- [ ] Creá o reclamá el perfil en **Google Business Profile** (como negocio de servicios, sin dirección pública si
      no tenés local).
- [ ] Opcional: cuenta en Plausible y `analytics.plausibleDomain` en `site.json`.
- [ ] Probá cómo se ve el link al compartirlo (WhatsApp, LinkedIn): <https://www.opengraph.xyz>.

## 8. Contenido pendiente

- [ ] **WhatsApp** → `site.json → whatsapp.numero`.
- [ ] **Instagram y LinkedIn** → `site.json → redes`.
- [ ] **Nexa Salud y Neumáticos Ader:** plan contratado, desafío y, solo si son reales, resultados → `portfolio.json`.
- [ ] Opcional: tipo de cambio para mostrar precios en USD → `planes.json → usd`.
- [ ] Revisá los textos que redactó el equipo (proceso, "Por qué Kila", FAQ) y ajustalos a tu forma de trabajar.

## 9. Clientes y permisos

- [ ] Pedile a **Syemed** (mostrado como Nexa Salud) y a **Neumáticos Ader** permiso **por escrito** (un email alcanza)
      para mostrar su trabajo y, si quieren, un **testimonio real**.
- [ ] Con testimonios autorizados: cargalos en `site.json → testimonios.items` y poné `enabled: true`.

## 10. Legal y fiscal

- [ ] Que un **abogado** revise los términos, la política de privacidad y la plantilla de presupuesto/contrato.
- [ ] **ARCA:** consultá con un contador tu inscripción (por ejemplo, como monotributista) para facturar. Después
      cargá CUIT y Data Fiscal en `site.json → fiscal`, la leyenda de IVA en `planes.json` y la respuesta a
      "¿Facturan?" en `faq.json`.
- [ ] **AAIP:** inscribí la base de datos de contactos del formulario en el Registro Nacional de Bases de Datos
      (Ley 25.326). Se hace en <https://www.argentina.gob.ar/aaip/datospersonales>.
- [ ] **INPI — marca "Kila Estudio":**
  - [ ] buscá antes que no exista una marca igual o parecida en las clases 42 y 35
        (<https://portaltramites.inpi.gob.ar>, búsqueda fonética);
  - [ ] presentala con tu clave fiscal en **clase 42** (diseño y desarrollo de sitios web) y, opcionalmente,
        **clase 35** (publicidad y marketing).
- [ ] Opcional: registrá el código y el diseño en la **DNDA** (Derecho de Autor) como prueba de fecha.
