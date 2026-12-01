/** Datos estructurados (Schema.org) para buscadores. */
import { site, planes, faq, show } from '@/lib/data';

const ORG_ID = `${site.url}/#organizacion`;
const abs = (path: string) => new URL(path, site.url).href;

export function organizacion() {
  const redes = site.redes.map(r => show(r.url)).filter((u): u is string => Boolean(u));
  return {
    '@type': ['Organization', 'ProfessionalService'],
    '@id': ORG_ID,
    name: site.nombre,
    url: site.url,
    description: site.descripcion,
    logo: abs('/apple-touch-icon.png'),
    image: abs('/og/kila-og.png'),
    email: site.email.hola,
    founder: { '@type': 'Person', name: site.titular },
    address: { '@type': 'PostalAddress', addressLocality: site.ciudad, addressCountry: 'AR' },
    areaServed: { '@type': 'Country', name: 'Argentina' },
    priceRange: '$$',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales',
      email: site.email.proyectos,
      availableLanguage: ['es'],
    },
    ...(redes.length ? { sameAs: redes } : {}),
  };
}

export const sitioWeb = () => ({
  '@type': 'WebSite',
  '@id': `${site.url}/#sitio`,
  url: site.url,
  name: site.nombre,
  inLanguage: 'es-AR',
  publisher: { '@id': ORG_ID },
});

/** Un Service con su Offer por cada plan (precios desde planes.json). */
export const servicios = () =>
  planes.planes.map(p => ({
    '@type': 'Service',
    '@id': `${site.url}/planes#${p.id}`,
    name: `Diseño web — Plan ${p.nombre}`,
    serviceType: 'Diseño y desarrollo de sitios web',
    description: `${p.para} ${p.incluye.slice(0, 3).join('. ')}.`,
    provider: { '@id': ORG_ID },
    areaServed: { '@type': 'Country', name: 'Argentina' },
    offers: {
      '@type': 'Offer',
      url: abs('/planes'),
      priceCurrency: 'ARS',
      price: p.precio,
      availability: 'https://schema.org/InStock',
      ...(p.desde
        ? { priceSpecification: { '@type': 'PriceSpecification', minPrice: p.precio, priceCurrency: 'ARS' } }
        : {}),
    },
  }));

export const preguntasFrecuentes = () => ({
  '@type': 'FAQPage',
  mainEntity: faq
    .filter(q => show(q.respuesta))
    .map(q => ({ '@type': 'Question', name: q.pregunta, acceptedAnswer: { '@type': 'Answer', text: q.respuesta } })),
});

export const migas = (items: { label: string; href?: string }[], actual: string) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((c, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: c.label,
    item: abs(c.href ?? actual),
  })),
});
