/**
 * Carga y valida el contenido editable de src/data/*.json.
 * Si alguien rompe un JSON (falta un campo, un precio no es número, etc.)
 * el build falla con un mensaje claro en vez de publicar un sitio roto.
 */
import { z } from 'astro/zod';
import siteJson from '@/data/site.json';
import planesJson from '@/data/planes.json';
import portfolioJson from '@/data/portfolio.json';
import faqJson from '@/data/faq.json';

/** Marcador para datos que todavía faltan. */
export const TODO = 'TODO';
export const isTodo = (v: unknown): boolean => v === TODO || v === '' || v === null || v === undefined;

const SiteSchema = z.object({
  nombre: z.string(),
  /** Persona responsable (titular) que figura en los legales. */
  titular: z.string(),
  descripcion: z.string(),
  url: z.string(),
  ciudad: z.string(),
  pais: z.string(),
  email: z.object({ hola: z.string(), proyectos: z.string(), soporte: z.string() }),
  whatsapp: z.object({ numero: z.string(), mensajeGeneral: z.string() }),
  fiscal: z.object({
    razonSocial: z.string(),
    cuit: z.string(),
    condicionIva: z.string(),
    dataFiscalUrl: z.string(),
  }),
  redes: z.array(z.object({ nombre: z.string(), url: z.string() })),
  analytics: z.object({ plausibleDomain: z.string() }),
  nav: z.array(z.object({ label: z.string(), href: z.string() })),
  garantias: z.array(z.string()),
  hero: z.object({
    etiqueta: z.string(),
    lineas: z.array(z.string()).min(1),
    subtitulo: z.string(),
    pruebas: z.array(z.string()),
  }),
  servicios: z.array(z.object({ icono: z.enum(['pen', 'phone', 'search', 'chat']), titulo: z.string(), texto: z.string() })),
  cuidado: z.object({ titulo: z.string(), texto: z.string(), cta: z.string() }),
  carrusel: z.object({ rubros: z.array(z.string()), tecnologias: z.array(z.string()) }),
  cifras: z.array(z.object({ valor: z.number(), sufijo: z.string(), texto: z.string() })),
  proceso: z.array(
    z.object({
      titulo: z.string(),
      texto: z.string(),
      hacemos: z.array(z.string()),
      necesitamos: z.array(z.string()),
      entregable: z.string(),
    }),
  ),
  porQue: z.array(z.object({ titulo: z.string(), texto: z.string() })),
  testimonios: z.object({
    enabled: z.boolean(),
    items: z.array(
      z.object({ nombre: z.string(), cargo: z.string(), empresa: z.string(), texto: z.string() }),
    ),
  }),
});

const PlanSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  etiqueta: z.string(),
  precio: z.number().int().positive(),
  desde: z.boolean(),
  modalidad: z.string(),
  destacado: z.boolean(),
  badge: z.string().optional(),
  para: z.string(),
  incluyeAnterior: z.string().optional(),
  incluye: z.array(z.string()),
  rondasCambios: z.number().int(),
  entrega: z.string(),
  mantenimiento: z.number().int().positive(),
});

const PlanesSchema = z.object({
  moneda: z.literal('ARS'),
  leyendaPrecios: z.string(),
  leyendaIva: z.string(),
  usd: z.object({ tipoCambio: z.number().positive().nullable(), fecha: z.string().nullable(), nota: z.string() }),
  planes: z.array(PlanSchema).length(3),
  extras: z.array(z.object({ nombre: z.string(), precio: z.number().int().positive() })),
  pagos: z.array(z.string()),
  comparativa: z.array(
    z.object({
      grupo: z.string(),
      filas: z.array(
        z.object({ label: z.string(), valores: z.record(z.string(), z.union([z.boolean(), z.string()])) }),
      ),
    }),
  ),
});

const TrabajoSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  nombre: z.string(),
  conceptual: z.boolean(),
  /** Trabajo real que se muestra con un nombre y logo ficticios (por confidencialidad). */
  marcaFicticia: z.boolean().default(false),
  rubro: z.string(),
  anio: z.string(),
  plan: z.string(),
  desafio: z.string(),
  solucion: z.string(),
  resultados: z.array(z.string()),
  stack: z.array(z.string()),
  url: z.string(),
  imagenes: z.object({ desktop: z.string(), mobile: z.string() }),
  /** Solo para scripts/capturas.cjs: URL a capturar y reemplazos de marca. No se publica. */
  captura: z
    .object({
      url: z.string(),
      textos: z.array(z.tuple([z.string(), z.string()])),
      logos: z.array(z.object({ selector: z.string(), src: z.string() })),
      ocultar: z.array(z.string()),
    })
    .optional(),
});

const FaqSchema = z.object({
  preguntas: z.array(z.object({ pregunta: z.string(), respuesta: z.string() })),
});

export const site = SiteSchema.parse(siteJson);
export const planes = PlanesSchema.parse(planesJson);
export const trabajos = z.object({ trabajos: z.array(TrabajoSchema) }).parse(portfolioJson).trabajos;
export const faq = FaqSchema.parse(faqJson).preguntas;

/** Devuelve el valor solo si ya fue completado (no es TODO ni vacío). */
export const show = <T,>(v: T): T | undefined => (isTodo(v) ? undefined : v);

/** Lista de datos pendientes (TODO) para avisar al compilar. */
function pendientes(obj: unknown, ruta: string, out: string[] = []): string[] {
  if (obj === TODO) out.push(ruta);
  else if (Array.isArray(obj)) obj.forEach((v, i) => pendientes(v, `${ruta}[${i}]`, out));
  else if (obj && typeof obj === 'object')
    for (const [k, v] of Object.entries(obj)) pendientes(v, ruta ? `${ruta}.${k}` : k, out);
  return out;
}
export const datosPendientes = [
  ...pendientes(siteJson, 'site'),
  ...pendientes(planesJson, 'planes'),
  ...pendientes(portfolioJson, 'portfolio'),
  ...pendientes(faqJson, 'faq'),
];

export type Site = z.infer<typeof SiteSchema>;
export type Plan = z.infer<typeof PlanSchema>;
export type Trabajo = z.infer<typeof TrabajoSchema>;

const ars = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
const usd = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

/** 490000 → "$ 490.000" */
export const formatARS = (n: number): string => ars.format(n);
/** Precio en USD referencial, o null si todavía no hay tipo de cambio cargado. */
export const formatUSD = (n: number): string | null =>
  planes.usd.tipoCambio ? usd.format(Math.round(n / planes.usd.tipoCambio)) : null;

/** Link de WhatsApp con mensaje precargado, o null si falta el número. */
export function whatsappUrl(mensaje: string = site.whatsapp.mensajeGeneral): string | null {
  const digits = site.whatsapp.numero.replace(/\D/g, '');
  if (isTodo(site.whatsapp.numero) || digits.length < 10) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(mensaje)}`;
}

export const mensajePlan = (plan: Plan): string => `Hola Kila, me interesa el Plan ${plan.nombre} para mi negocio.`;

if (datosPendientes.length) {
  console.warn(`\n[kila] Datos pendientes (TODO), ocultos en el sitio publicado:\n  - ${datosPendientes.join('\n  - ')}\n`);
}
