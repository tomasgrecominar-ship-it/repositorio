import type { ImageMetadata } from 'astro';

/**
 * Capturas del portfolio. Se guardan en src/assets/trabajos/ y en portfolio.json
 * se referencian solo por nombre de archivo (ej.: "syemed-desktop.png").
 * Astro las optimiza a AVIF/WebP al compilar.
 */
const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/trabajos/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
});

export function trabajoImg(nombre: string): ImageMetadata | undefined {
  if (!nombre) return undefined;
  return files[`/src/assets/trabajos/${nombre}`]?.default;
}
