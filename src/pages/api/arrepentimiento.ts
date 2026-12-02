/**
 * POST /api/arrepentimiento — Botón de arrepentimiento (Res. 424/2020, Ley 24.240 art. 34).
 * Registra la solicitud de revocación, avisa internamente y le envía al cliente
 * un código de identificación del trámite.
 */
import type { APIRoute } from 'astro';
import { MAIL_TO } from 'astro:env/server';
import plantilla from '../../../emails/aviso-simple.html?raw';
import { site } from '@/lib/data';
import { ArrepentimientoSchema, camposConError } from '@/lib/server/schemas';
import { clientIp, json, rateLimited, readJson, sameOrigin, verifyTurnstile } from '@/lib/server/security';
import { escapeHtml, fechaAR, render, sendMail } from '@/lib/server/email';

export const prerender = false;

/** Código del trámite: ARR-AAAAMMDD-XXXXXX */
function codigoTramite(): string {
  const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).replace(/-/g, '');
  return `ARR-${hoy}-${crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()}`;
}

const fila = (k: string, v: string) =>
  `<tr><td style="padding:8px 0;border-top:1px solid #1F1F1F;color:#8A8A85;font-size:14px;width:150px;vertical-align:top;">${escapeHtml(k)}</td>` +
  `<td style="padding:8px 0;border-top:1px solid #1F1F1F;color:#F5F5F2;font-size:14px;">${escapeHtml(v).replace(/\n/g, '<br>')}</td></tr>`;
const tabla = (filas: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;">${filas.map(([k, v]) => fila(k, v)).join('')}</table>`;
const parrafo = (t: string) => `<p style="margin:0 0 16px;font-size:15px;line-height:24px;color:#D6D6D1;">${escapeHtml(t)}</p>`;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!sameOrigin(request)) return json(403, { ok: false, error: 'origen' });
  const ip = clientIp(request, clientAddress);
  if (rateLimited(`arrepentimiento:${ip}`, 3)) return json(429, { ok: false, error: 'demasiados-envios' });

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return json(400, { ok: false, error: 'formato' });
  }
  const parsed = ArrepentimientoSchema.safeParse(body);
  if (!parsed.success) return json(422, { ok: false, error: 'validacion', campos: camposConError(parsed.error) });
  const d = parsed.data;
  if (d.sitio_web) return json(200, { ok: true, codigo: codigoTramite() });
  if (!(await verifyTurnstile(d['cf-turnstile-response'], ip))) return json(400, { ok: false, error: 'turnstile' });

  const codigo = codigoTramite();
  const fecha = fechaAR();
  const datos: [string, string][] = [
    ['Código', codigo],
    ['Nombre', d.nombre],
    ['Email', d.email],
    ['Teléfono', d.telefono || 'No indicado'],
    ['Servicio', d.servicio || 'No indicado'],
    ['Fecha de contratación', d.fecha || 'No indicada'],
    ['Detalle', d.detalle || '—'],
    ['Recibido', fecha],
  ];

  const interno = await sendMail({
    to: [MAIL_TO, site.email.soporte],
    replyTo: d.email,
    subject: `Arrepentimiento ${codigo} · ${d.nombre}`,
    html: render(
      plantilla,
      {
        titulo: `Solicitud de arrepentimiento`,
        preheader: `${codigo} · ${d.nombre}`,
        eyebrow: 'Botón de arrepentimiento',
        cuerpo: parrafo('Llegó una solicitud de revocación desde el sitio. Hay que confirmarla y gestionar la devolución según la Ley 24.240.') + tabla(datos),
        pie: 'Aviso automático del sitio de Kila Estudio.',
      },
      { html: true, raw: ['cuerpo'] },
    ),
    text: `Solicitud de arrepentimiento\n\n${datos.map(([k, v]) => `${k}: ${v}`).join('\n')}`,
  });
  if (!interno) return json(502, { ok: false, error: 'envio' });

  await sendMail({
    to: [d.email],
    subject: `Recibimos tu solicitud de arrepentimiento (${codigo})`,
    html: render(
      plantilla,
      {
        titulo: 'Recibimos tu solicitud',
        preheader: `Código de trámite: ${codigo}`,
        eyebrow: 'Botón de arrepentimiento',
        cuerpo:
          parrafo(`Hola ${d.nombre}: registramos tu solicitud de revocación de la contratación.`) +
          tabla([
            ['Código de trámite', codigo],
            ['Fecha', fecha],
          ]) +
          `<p style="margin:20px 0 0;font-size:15px;line-height:24px;color:#D6D6D1;">Guardá este código. Te vamos a contactar para confirmar la revocación y coordinar la devolución de lo abonado. Ante cualquier duda escribinos a <a href="mailto:${site.email.soporte}" style="color:#C8A96A;">${site.email.soporte}</a>.</p>`,
        pie: 'Kila Estudio · Buenos Aires, Argentina',
      },
      { html: true, raw: ['cuerpo'] },
    ),
    text: `Recibimos tu solicitud de arrepentimiento.\nCódigo de trámite: ${codigo}\nFecha: ${fecha}\n\nTe vamos a contactar para confirmarla. Consultas: ${site.email.soporte}\n— Kila Estudio`,
  });

  return json(200, { ok: true, codigo });
};

export const ALL: APIRoute = () => new Response(null, { status: 405, headers: { Allow: 'POST' } });
