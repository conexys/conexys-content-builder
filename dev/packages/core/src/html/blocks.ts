import { CSS_COLOR_PATTERN, GRID_COLUMNS } from '@conexys/content-builder-schema';
import type {
  Block,
  ButtonProps,
  DividerProps,
  HeadingProps,
  ImageProps,
  RawHtmlProps,
  SpacerProps,
  TextProps,
} from '@conexys/content-builder-schema';
import { escapeAttribute, escapeHtml, sanitizeUrl } from './escape.js';

export interface BlockRenderContext {
  /** Sanea el HTML de bloques de texto enriquecido. */
  sanitizeRichText(html: string): string;
  /** Saneador opcional para HTML libre. */
  sanitizeHtml?: (html: string) => string;
  /** Permite HTML libre sin sanear (explícito, inseguro). */
  allowRawHtml: boolean;
}

export type BlockHtmlRenderer = (block: Block, context: BlockRenderContext) => string;

function attrs(block: Block): string {
  return `data-ccb-id="${escapeAttribute(block.id)}" data-ccb-type="${escapeAttribute(block.type)}"`;
}

function wrapper(block: Block, modifier: string, inner: string, extraClass = ''): string {
  const className = `ccb-block ccb-block--${modifier}${extraClass ? ` ${extraClass}` : ''}`;
  return `<div class="${className}" ${attrs(block)}>${inner}</div>`;
}

function readProps<T extends object>(block: Block): Partial<T> {
  return block.props as unknown as Partial<T>;
}

function alignToFlex(align: string | undefined): 'flex-start' | 'center' | 'flex-end' {
  if (align === 'center') return 'center';
  if (align === 'right') return 'flex-end';
  return 'flex-start';
}

function renderText(block: Block, context: BlockRenderContext): string {
  const props = readProps<TextProps>(block);
  const html = typeof props.html === 'string' ? props.html : '';
  return wrapper(block, 'text', context.sanitizeRichText(html));
}

function renderHeading(block: Block): string {
  const props = readProps<HeadingProps>(block);
  const level =
    typeof props.level === 'number' && Number.isInteger(props.level) && props.level >= 1 && props.level <= 6
      ? props.level
      : 2;
  const text = typeof props.text === 'string' ? props.text : '';
  const align = props.align === 'center' || props.align === 'right' ? props.align : 'left';
  const inner = `<h${level} class="ccb-heading ccb-heading--${level}" style="text-align:${align}">${escapeHtml(text)}</h${level}>`;
  return wrapper(block, 'heading', inner);
}

function renderImage(block: Block): string {
  const props = readProps<ImageProps>(block);
  const src = typeof props.src === 'string' ? sanitizeUrl(props.src, { allowDataImage: true }) : undefined;
  if (!src) return '';

  const alt = typeof props.alt === 'string' ? props.alt : '';
  const caption = typeof props.caption === 'string' ? props.caption : '';
  const align = props.align === 'right' ? 'right' : props.align === 'left' ? 'left' : 'center';
  const href = typeof props.href === 'string' ? sanitizeUrl(props.href) : undefined;

  const img = `<img src="${escapeAttribute(src)}" alt="${escapeAttribute(alt)}" loading="lazy" decoding="async">`;
  const linked = href
    ? `<a href="${escapeAttribute(href)}" target="_blank" rel="noopener noreferrer">${img}</a>`
    : img;
  const captionHtml = caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : '';
  return wrapper(
    block,
    'image',
    `<figure class="ccb-image ccb-image--${align}">${linked}${captionHtml}</figure>`,
  );
}

function renderButton(block: Block): string {
  const props = readProps<ButtonProps>(block);
  const label = typeof props.label === 'string' ? props.label : '';
  const variant =
    props.variant === 'secondary' || props.variant === 'outline' ? props.variant : 'primary';
  const align = props.align === 'center' || props.align === 'right' ? props.align : 'left';
  const href = typeof props.href === 'string' ? sanitizeUrl(props.href) : undefined;
  const target = props.newTab ? ' target="_blank" rel="noopener noreferrer"' : '';

  const button = href
    ? `<a class="ccb-button ccb-button--${variant}" href="${escapeAttribute(href)}"${target}>${escapeHtml(label)}</a>`
    : `<span class="ccb-button ccb-button--${variant}">${escapeHtml(label)}</span>`;
  return `<div class="ccb-block ccb-block--button" ${attrs(block)} style="justify-content:${alignToFlex(align)}">${button}</div>`;
}

function renderDivider(block: Block): string {
  const props = readProps<DividerProps>(block);
  const style = props.style === 'dashed' || props.style === 'dotted' ? props.style : 'solid';
  const color =
    typeof props.color === 'string' && CSS_COLOR_PATTERN.test(props.color) ? props.color : undefined;
  const parts = [`border-top-style:${style}`];
  if (color) parts.push(`border-top-color:${color}`);
  return wrapper(block, 'divider', `<hr class="ccb-divider" style="${parts.join(';')}">`);
}

function renderSpacer(block: Block): string {
  const props = readProps<SpacerProps>(block);
  const raw = typeof props.height === 'number' && Number.isFinite(props.height) ? props.height : 32;
  const height = Math.min(500, Math.max(0, Math.round(raw)));
  return `<div class="ccb-block ccb-block--spacer" ${attrs(block)} style="height:${height}px" aria-hidden="true"></div>`;
}

function renderRawHtml(block: Block, context: BlockRenderContext): string {
  const props = readProps<RawHtmlProps>(block);
  const html = typeof props.html === 'string' ? props.html : '';
  if (!html) return '';
  if (context.allowRawHtml) return wrapper(block, 'html', html);
  if (context.sanitizeHtml) return wrapper(block, 'html', context.sanitizeHtml(html));
  return '<!-- ccb: bloque html omitido (sin sanitizeHtml ni allowRawHtml) -->';
}

/** Renderers HTML de los bloques incorporados. */
export const builtinHtmlRenderers: Readonly<Record<string, BlockHtmlRenderer>> = {
  text: renderText,
  heading: renderHeading,
  image: renderImage,
  button: renderButton,
  divider: renderDivider,
  spacer: renderSpacer,
  html: renderRawHtml,
};

/** Renderiza una columna: reparte el ancho según `span` sobre 12. */
export function columnFlexValue(span: number): string {
  const safeSpan = Math.min(GRID_COLUMNS, Math.max(1, Math.round(span)));
  return `${safeSpan} 1 0`;
}
