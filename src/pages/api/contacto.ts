/**
 * POST /api/contacto — formulario de contacto.
 * Función serverless en Vercel: valida con zod, frena bots (honeypot + Turnstile + límite por IP)
 * y envía dos mails con Resend: aviso interno a MAIL_TO y respuesta automática al cliente.
 */
import type { APIRoute } from 'astro';
import { MAIL_TO } from 'astro:env/server';
import autoHtml from '../../../emails/autorespuesta.html?raw';
import autoTxt from '../../../emails/autorespuesta.txt?raw';
import avisoHtml from '../../../emails/aviso-interno.html?raw';
import avisoTxt from '../../../emails/aviso-interno.txt?raw';
import { planes, site, whatsappUrl } from '@/lib/data';
import { ContactoSchema, camposConError } from '@/lib/server/schemas';
import { clientIp, json, rateLimited, readJson, sameOrigin, verifyTurnstile } from '@/lib/server/security';
import { fechaAR, render, sendMail, waCliente } from '@/lib/server/email';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!sameOrigin(request)) return json(403, { ok: false, error: 'origen' });

  const ip = clientIp(request, clientAddress);
  if (rateLimited(`contacto:${ip}`)) return json(429, { ok: false, error: 'demasiados-envios' });

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return json(400, { ok: false, error: 'formato' });
  }

  const parsed = ContactoSchema.safeParse(body);
  if (!parsed.success) return json(422, { ok: false, error: 'validacion', campos: camposConError(parsed.error) });
  const d = parsed.data;

  // Honeypot completo: respondemos "ok" para no darle pistas al bot, pero no enviamos nada.
  if (d.sitio_web) return json(200, { ok: true });

  if (!(await verifyTurnstile(d['cf-turnstile-response'], ip))) return json(400, { ok: false, error: 'turnstile' });

  const plan = planes.planes.find(p => p.id === d.plan)?.nombre ?? 'Todavía no sé';
  const vars = {
    nombre: d.nombre,
    email: d.email,
    telefono: d.telefono || 'No indicado',
    negocio: d.negocio || 'No indicado',
    plan,
    mensaje: d.mensaje,
    mensaje_corto: d.mensaje.length > 90 ? `${d.mensaje.slice(0, 90)}…` : d.mensaje,
    pagina: d.pagina,
    fecha: fechaAR(),
    whatsapp_url: whatsappUrl() ?? `${site.url}/contacto`,
    telefono_wa_url: waCliente(d.telefono, d.email),
  };

  const interno = await sendMail({
    to: [MAIL_TO],
    replyTo: d.email,
    subject: `Nueva consulta: ${d.nombre} · ${plan}`,
    html: render(avisoHtml, vars, { html: true }),
    text: render(avisoTxt, vars, { html: false }),
  });
  if (!interno) return json(502, { ok: false, error: 'envio' });

  // Si falla la respuesta automática igual tenemos la consulta: no se muestra error al usuario.
  await sendMail({
    to: [d.email],
    subject: 'Recibimos tu consulta — Kila Estudio',
    html: render(autoHtml, vars, { html: true }),
    text: render(autoTxt, vars, { html: false }),
  });

  return json(200, { ok: true });
};

// Cualquier otro método: 405.
export const ALL: APIRoute = () => new Response(null, { status: 405, headers: { Allow: 'POST' } });
