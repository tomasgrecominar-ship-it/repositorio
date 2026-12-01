/**
 * Utilidades de seguridad para los endpoints del formulario.
 * Solo se usan en el servidor (funciones de Vercel).
 */
import { TURNSTILE_SECRET_KEY } from 'astro:env/server';

/** ¿Estamos en el sitio publicado (no en local ni en una vista previa)? */
export const isProduction = (): boolean => process.env['VERCEL_ENV'] === 'production';

export function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/** IP del visitante según los headers que agrega Vercel. */
export function clientIp(request: Request, fallback = 'desconocida'): string {
  const fwd = request.headers.get('x-forwarded-for');
  return (fwd?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || fallback).slice(0, 64);
}

/** Solo se aceptan envíos hechos desde el propio sitio. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/** Lee el cuerpo JSON con un límite de tamaño. */
export async function readJson(request: Request, maxBytes = 12_000): Promise<unknown> {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new Error('content-type');
  const len = Number(request.headers.get('content-length') ?? 0);
  if (len > maxBytes) throw new Error('too-large');
  const text = await request.text();
  if (text.length > maxBytes) throw new Error('too-large');
  return JSON.parse(text);
}

/**
 * Límite de envíos por IP (ventana deslizante, en memoria).
 * Es "best effort": cada instancia de la función tiene su propia memoria.
 * Junto con Turnstile alcanza para un formulario de contacto; para más rigor se puede
 * sumar una regla de Rate Limiting en el Firewall de Vercel (ver docs/LANZAMIENTO.md).
 */
const hits = new Map<string, number[]>();
export function rateLimited(key: string, max = 5, windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter(t => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5_000) for (const [k, v] of hits) if (!v.some(t => now - t < windowMs)) hits.delete(k);
  return recent.length > max;
}

/** Verifica el token de Cloudflare Turnstile. Sin clave configurada, solo se permite fuera de producción. */
export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  if (!TURNSTILE_SECRET_KEY) {
    if (isProduction()) {
      console.error('[seguridad] Falta TURNSTILE_SECRET_KEY en producción.');
      return false;
    }
    return true; // desarrollo local / vista previa sin Turnstile configurado
  }
  if (!token) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: TURNSTILE_SECRET_KEY, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (e) {
    console.error('[seguridad] Error verificando Turnstile:', e instanceof Error ? e.message : e);
    return false;
  }
}

/** Limpia texto: quita caracteres de control (salvo saltos de línea en textos largos) y recorta espacios. */
export function clean(value: string, multiline = false): string {
  const noCtrl = multiline
    ? value.replace(/\r\n?/g, '\n').replace(/[^\P{Cc}\n\t]/gu, '')
    : value.replace(/\p{Cc}/gu, ' ');
  const trimmed = noCtrl.trim();
  return multiline ? trimmed.replace(/\n{3,}/g, '\n\n') : trimmed.replace(/\s+/g, ' ');
}
