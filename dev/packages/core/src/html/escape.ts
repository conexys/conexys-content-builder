/** Escapa texto para insertarlo en HTML (contenido o valor de atributo). */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export const escapeAttribute = escapeHtml;

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  colon: ':',
  sol: '/',
  tab: '\t',
  newline: '\n',
  nbsp: ' ',
};

function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);?/gi, (match, body: string) => {
    if (body.startsWith('#')) {
      const isHex = body[1]?.toLowerCase() === 'x';
      const codePoint = Number.parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      if (!Number.isFinite(codePoint) || codePoint < 0 || codePoint > 0x10ffff) return '';
      try {
        return String.fromCodePoint(codePoint);
      } catch {
        return '';
      }
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

export interface SanitizeUrlOptions {
  /** Permite `data:image/(png|jpeg|gif|webp);base64,...` (para `src` de imágenes). */
  allowDataImage?: boolean;
}

/**
 * Valida una URL para `href`/`src`. Devuelve `undefined` si el esquema no es
 * seguro (p. ej. `javascript:`), incluidas variantes ofuscadas con entidades
 * HTML, mayúsculas o caracteres de control.
 */
function stripControlAndSpaces(value: string): string {
  let result = '';
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    if (code <= 0x20 || code === 0x7f) continue;
    result += char;
  }
  return result;
}

export function sanitizeUrl(raw: string, options: SanitizeUrlOptions = {}): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  const decoded = decodeEntities(trimmed);
  const compact = stripControlAndSpaces(decoded).toLowerCase();
  const schemeMatch = /^([a-z][a-z0-9+.-]*):/.exec(compact);
  if (!schemeMatch) return trimmed; // relativa, ancla o ruta

  const scheme = schemeMatch[1];
  if (scheme === 'http' || scheme === 'https' || scheme === 'mailto' || scheme === 'tel') {
    return trimmed;
  }
  if (scheme === 'data' && options.allowDataImage) {
    return /^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(decoded)
      ? trimmed
      : undefined;
  }
  return undefined;
}

export type StyleEntry = readonly [property: string, value: string | number | undefined | null];

/** Construye una cadena de estilos en línea a partir de pares propiedad/valor. */
export function styleString(entries: readonly StyleEntry[]): string | undefined {
  const parts: string[] = [];
  for (const [property, value] of entries) {
    if (value === undefined || value === null || value === '') continue;
    parts.push(`${property}:${String(value)}`);
  }
  return parts.length > 0 ? parts.join(';') : undefined;
}
