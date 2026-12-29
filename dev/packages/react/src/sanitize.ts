import DOMPurify from 'dompurify';
import { escapeHtml } from '@conexys/content-builder-core';

interface PurifierLike {
  sanitize?: (dirty: string, config?: Record<string, unknown>) => string;
}

/**
 * Saneador por defecto del paquete React.
 *
 * - En navegador (o jsdom): DOMPurify con perfil HTML.
 * - Sin `window` (SSR puro): escapa el HTML; el componente no renderiza
 *   contenido en servidor, así que solo afecta a usos directos de esta función.
 */
export function defaultSanitizeHtml(html: string): string {
  if (typeof window === 'undefined') return escapeHtml(html);
  const purifier = DOMPurify as unknown as PurifierLike;
  if (typeof purifier.sanitize !== 'function') return escapeHtml(html);
  return String(purifier.sanitize(html, { USE_PROFILES: { html: true } }));
}
