import { defaultBlockRegistry, validateDocument } from '@conexys/content-builder-schema';
import type {
  Block,
  BlockRegistry,
  Column,
  Document,
  Row,
  Section,
  Spacing,
} from '@conexys/content-builder-schema';
import { builtinHtmlRenderers, columnFlexValue } from './blocks.js';
import type { BlockHtmlRenderer, BlockRenderContext } from './blocks.js';
import { BASE_CSS } from './css.js';
import { escapeAttribute, escapeHtml, styleString } from './escape.js';

export interface HtmlExportOptions {
  /** Registro de bloques (debe incluir los tipos personalizados usados). */
  registry?: BlockRegistry;
  /**
   * Saneador de HTML (p. ej. DOMPurify). Se usa para el HTML de bloques de
   * texto y de bloques `html`. Si no se pasa, el texto se escapa y los bloques
   * `html` se omiten.
   */
  sanitizeHtml?: (html: string) => string;
  /** Emite el HTML crudo de los bloques `html` sin sanear. Inseguro. */
  allowRawHtml?: boolean;
  /** Renderers HTML por tipo de bloque (añade o sustituye a los incorporados). */
  renderers?: Readonly<Record<string, BlockHtmlRenderer>>;
  /** Dirección del documento; si se omite se usa `meta.direction`. */
  dir?: 'ltr' | 'rtl';
}

export interface StandaloneHtmlOptions extends HtmlExportOptions {
  /** Título del `<title>`; por defecto `meta.title` o "Documento". */
  title?: string;
  /** Idioma del `<html lang>`; por defecto `meta.language` o "es". */
  lang?: string;
  /** Variables CSS extra para el tema (`{ "--ccb-color-accent": "#..." }`). */
  theme?: Readonly<Record<string, string>>;
}

interface ExportContext {
  registry: BlockRegistry;
  renderers: Readonly<Record<string, BlockHtmlRenderer>>;
  renderContext: BlockRenderContext;
}

const SECTION_TAGS = new Set(['section', 'article', 'aside', 'header', 'footer', 'main', 'div']);

const ALIGN_ITEMS: Readonly<Record<string, string>> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
};

const JUSTIFY_CONTENT: Readonly<Record<string, string>> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  'space-between': 'space-between',
};

const COLUMN_JUSTIFY: Readonly<Record<string, string>> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
};

function paddingValue(spacing: Spacing | undefined): string | undefined {
  if (!spacing) return undefined;
  return `${spacing.top ?? 0}px ${spacing.right ?? 0}px ${spacing.bottom ?? 0}px ${spacing.left ?? 0}px`;
}

function styleAttr(style: string | undefined): string {
  return style ? ` style="${escapeAttribute(style)}"` : '';
}

function classAttr(classes: readonly (string | undefined)[]): string {
  const value = classes.filter((item): item is string => Boolean(item && item.trim())).join(' ');
  return value ? ` class="${escapeAttribute(value)}"` : '';
}

function createContext(options: HtmlExportOptions): ExportContext {
  const sanitizeHtml = options.sanitizeHtml;
  return {
    registry: options.registry ?? defaultBlockRegistry,
    renderers: { ...builtinHtmlRenderers, ...(options.renderers ?? {}) },
    renderContext: {
      sanitizeRichText: sanitizeHtml ?? ((html: string) => escapeHtml(html)),
      sanitizeHtml,
      allowRawHtml: options.allowRawHtml ?? false,
    },
  };
}

function renderBlock(block: Block, context: ExportContext): string {
  const renderer = context.renderers[block.type];
  if (!renderer) return `<!-- ccb: sin renderer para el tipo "${block.type}" -->`;
  return renderer(block, context.renderContext);
}

function renderColumn(column: Column, context: ExportContext): string {
  const settings = column.settings;
  const style = styleString([
    ['flex', columnFlexValue(column.span)],
    ['justify-content', settings?.verticalAlign ? COLUMN_JUSTIFY[settings.verticalAlign] : undefined],
    ['padding', paddingValue(settings?.padding)],
  ]);
  const blocks = column.blocks
    .map((block) => renderBlock(block, context))
    .filter((html) => html.length > 0)
    .join('\n');
  return `<div${classAttr(['ccb-column', settings?.className])} data-ccb-id="${escapeAttribute(column.id)}" data-ccb-span="${column.span}"${styleAttr(style)}>${blocks}</div>`;
}

function renderRow(row: Row, context: ExportContext): string {
  const settings = row.settings;
  const style = styleString([
    ['gap', settings?.gap !== undefined ? `${settings.gap}px` : undefined],
    ['align-items', settings?.alignItems ? ALIGN_ITEMS[settings.alignItems] : undefined],
    ['justify-content', settings?.justifyContent ? JUSTIFY_CONTENT[settings.justifyContent] : undefined],
    ['padding', paddingValue(settings?.padding)],
    ['background', settings?.background],
  ]);
  const stackOnMobile = settings?.stackOnMobile !== false;
  const columns = row.columns.map((column) => renderColumn(column, context)).join('\n');
  return `<div${classAttr(['ccb-row', stackOnMobile ? 'ccb-row--stack' : undefined, settings?.className])} data-ccb-id="${escapeAttribute(row.id)}"${styleAttr(style)}>${columns}</div>`;
}

function renderSection(section: Section, context: ExportContext): string {
  const settings = section.settings;
  const tag = settings?.tag && SECTION_TAGS.has(settings.tag) ? settings.tag : 'section';
  const outerStyle = styleString([
    ['background', settings?.background],
    ['color', settings?.textColor],
  ]);
  const innerStyle = styleString([
    ['max-width', settings?.maxWidth !== undefined ? `${settings.maxWidth}px` : undefined],
    ['padding', paddingValue(settings?.padding)],
  ]);
  const rows = section.rows
    .map((row) => renderRow(row, context))
    .filter((html) => html.length > 0)
    .join('\n');
  return `<${tag}${classAttr(['ccb-section', settings?.className])} data-ccb-id="${escapeAttribute(section.id)}"${styleAttr(outerStyle)}>
<div class="ccb-section__inner"${styleAttr(innerStyle)}>
${rows}
</div>
</${tag}>`;
}

/**
 * Exporta el documento como fragmento HTML con el CSS base referenciado por
 * clases `ccb-*` (el CSS se obtiene con `BASE_CSS` o mediante
 * `renderDocumentToStandaloneHtml`).
 */
export function renderDocumentToHtml(document: Document, options: HtmlExportOptions = {}): string {
  const context = createContext(options);
  const validation = validateDocument(document, { registry: context.registry });
  if (!validation.success) {
    const first = validation.error.issues[0];
    throw new Error(
      `No se puede exportar un documento inválido: ${first ? `${first.path.join('.')}: ${first.message}` : 'error de validación'}`,
    );
  }

  const dir = options.dir ?? document.meta?.direction;
  const dirAttr = dir ? ` dir="${dir}"` : '';
  const sections = document.sections
    .map((section) => renderSection(section, context))
    .join('\n');
  return sections
    ? `<div class="ccb-document"${dirAttr}>\n${sections}\n</div>`
    : `<div class="ccb-document"${dirAttr}></div>`;
}

function renderThemeCss(theme: Readonly<Record<string, string>> | undefined): string {
  if (!theme) return '';
  const lines: string[] = [];
  for (const [key, value] of Object.entries(theme)) {
    if (!/^--[a-z0-9-]+$/i.test(key)) continue;
    if (/[;{}<>]/.test(value)) continue;
    lines.push(`  ${key}: ${value.trim()};`);
  }
  if (lines.length === 0) return '';
  return `:where(.ccb-document) {\n${lines.join('\n')}\n}`;
}

function normalizeLang(value: string | undefined): string {
  if (value && /^[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*$/.test(value)) return value;
  return 'es';
}

/** Exporta un documento HTML completo con el CSS base y el tema embebidos. */
export function renderDocumentToStandaloneHtml(
  document: Document,
  options: StandaloneHtmlOptions = {},
): string {
  const fragment = renderDocumentToHtml(document, options);
  const title = options.title ?? document.meta?.title ?? 'Documento';
  const lang = normalizeLang(options.lang ?? document.meta?.language);
  const dir = options.dir ?? document.meta?.direction;
  const htmlDir = dir ? ` dir="${dir}"` : '';
  const theme = renderThemeCss(options.theme);
  const themeBlock = theme ? `<style data-ccb="theme">\n${theme}\n</style>\n` : '';

  return `<!doctype html>
<html lang="${escapeAttribute(lang)}"${htmlDir}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style data-ccb="base">
${BASE_CSS}</style>
${themeBlock}</head>
<body>
${fragment}
</body>
</html>
`;
}
