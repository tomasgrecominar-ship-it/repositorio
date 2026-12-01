/** Validación (en el servidor) de los formularios. */
import { z } from 'astro/zod';
import { planes } from '@/lib/data';
import { clean } from './security';

const texto = (min: number, max: number) => z.string().transform(v => clean(v)).pipe(z.string().min(min).max(max));
const textoLargo = (min: number, max: number) =>
  z.string().transform(v => clean(v, true)).pipe(z.string().min(min).max(max));
const opcional = (max: number) => z.string().optional().default('').transform(v => clean(v)).pipe(z.string().max(max));
const telefono = opcional(30).pipe(z.string().regex(/^[0-9+()\-.\s]*$/, 'teléfono inválido'));
const email = z.string().transform(v => clean(v).toLowerCase()).pipe(z.email().max(120));

const comunes = {
  /** Honeypot: las personas no lo ven; si viene completo, es un bot. */
  sitio_web: z.string().optional().default(''),
  'cf-turnstile-response': z.string().max(4096).optional(),
  pagina: z.string().max(200).regex(/^\/[\w\-/]*$/).optional().default('/contacto'),
};

export const planIds = [...planes.planes.map(p => p.id), 'no-se'] as const;

export const ContactoSchema = z.object({
  ...comunes,
  nombre: texto(2, 80),
  email,
  telefono,
  negocio: opcional(100),
  plan: z.enum(planIds as unknown as [string, ...string[]]).catch('no-se'),
  mensaje: textoLargo(10, 3000),
  acepto: z.union([z.literal('on'), z.literal(true)]),
});

export const ArrepentimientoSchema = z.object({
  ...comunes,
  nombre: texto(2, 80),
  email,
  telefono,
  servicio: opcional(120),
  fecha: z.string().optional().default('').pipe(z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/)),
  detalle: z.string().optional().default('').transform(v => clean(v, true)).pipe(z.string().max(2000)),
});

/** Nombres de campos con error, para marcarlos en el formulario. */
export const camposConError = (e: z.ZodError): string[] => [...new Set(e.issues.map(i => String(i.path[0])))];
