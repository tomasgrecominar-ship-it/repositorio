/**
 * Render de plantillas de mail y envío con Resend (API HTTP, sin SDK).
 */
import { RESEND_API_KEY, MAIL_FROM } from 'astro:env/server';
import { isProduction } from './security';

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, c => ESC[c] ?? c);

/**
 * Reemplaza {{variables}} en una plantilla en una sola pasada (lo que escribe el usuario
 * nunca se vuelve a procesar). En HTML todo se escapa y los saltos de línea pasan a <br>,
 * salvo las claves listadas en `raw`, que ya vienen como HTML seguro generado por nosotros.
 */
export function render(
  template: string,
  vars: Record<string, string>,
  opts: { html: boolean; raw?: string[] } = { html: true },
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const v = vars[key] ?? '';
    if (!opts.html || opts.raw?.includes(key)) return v;
    return escapeHtml(v).replace(/\n/g, '<br>');
  });
}

/** Un asunto no puede tener saltos de línea (evita inyección de cabeceras). */
export const safeSubject = (s: string): string => s.replace(/[\r\n]+/g, ' ').slice(0, 150);

interface Mail {
  to: string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

/** Envía un mail. Sin RESEND_API_KEY fuera de producción, solo lo registra (modo prueba). */
export async function sendMail(mail: Mail): Promise<boolean> {
  if (!RESEND_API_KEY) {
    if (isProduction()) {
      console.error('[mail] Falta RESEND_API_KEY en producción.');
      return false;
    }
    console.warn(`[mail] Modo prueba (sin RESEND_API_KEY): "${mail.subject}" → ${mail.to.length} destinatario(s).`);
    return true;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: MAIL_FROM,
        to: mail.to,
        subject: safeSubject(mail.subject),
        html: mail.html,
        text: mail.text,
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error('[mail] Resend respondió', res.status);
    return res.ok;
  } catch (e) {
    console.error('[mail] Error enviando:', e instanceof Error ? e.message : e);
    return false;
  }
}

export const fechaAR = (d = new Date()): string =>
  new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Argentina/Buenos_Aires' }).format(d);

/** Link de WhatsApp al teléfono que dejó el cliente (o su mail si no dejó teléfono válido). */
export function waCliente(telefono: string, email: string): string {
  let d = telefono.replace(/\D/g, '');
  if (d.length < 8) return `mailto:${email}`;
  if (!d.startsWith('54')) d = `549${d.replace(/^0/, '')}`;
  return `https://wa.me/${d}`;
}
