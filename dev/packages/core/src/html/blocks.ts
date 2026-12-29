import { CSS_COLOR_PATTERN, GRID_COLUMNS } from '@conexys/content-builder-schema';
import type {
  AccordionProps,
  AudioProps,
  Block,
  ButtonProps,
  CardsProps,
  DividerProps,
  EmbedProps,
  FormProps,
  HeadingProps,
  IconProps,
  ImageProps,
  ListProps,
  QuoteProps,
  RawHtmlProps,
  SpacerProps,
  StatsProps,
  SubtitleProps,
  TableProps,
  TabsProps,
  TextProps,
  VideoProps,
} from '@conexys/content-builder-schema';
import { escapeAttribute, escapeHtml, sanitizeUrl } from './escape.js';
import { ICON_PATHS } from './icons.js';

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

function wrapper(
  block: Block,
  modifier: string,
  inner: string,
  extraClass = '',
  style = '',
): string {
  const className = `ccb-block ccb-block--${modifier}${extraClass ? ` ${extraClass}` : ''}`;
  const styleAttr = style ? ` style="${escapeAttribute(style)}"` : '';
  return `<div class="${className}" ${attrs(block)}${styleAttr}>${inner}</div>`;
}

function readProps<T extends object>(block: Block): Partial<T> {
  return block.props as unknown as Partial<T>;
}

function alignToFlex(align: string | undefined): 'flex-start' | 'center' | 'flex-end' {
  if (align === 'center') return 'center';
  if (align === 'right') return 'flex-end';
  return 'flex-start';
}

function finiteInRange(value: unknown, min: number, max: number): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
    ? value
    : undefined;
}

function renderText(block: Block, context: BlockRenderContext): string {
  const props = readProps<TextProps>(block);
  const html = typeof props.html === 'string' ? props.html : '';
  const style: string[] = [];
  if (props.align === 'left' || props.align === 'center' || props.align === 'right') {
    style.push(`text-align:${props.align}`);
  }
  const fontSize = finiteInRange(props.fontSize, 10, 96);
  if (fontSize !== undefined) style.push(`font-size:${fontSize}px`);
  const lineHeight = finiteInRange(props.lineHeight, 0.8, 4);
  if (lineHeight !== undefined) style.push(`line-height:${lineHeight}`);
  const letterSpacing = finiteInRange(props.letterSpacing, -2, 20);
  if (letterSpacing !== undefined) style.push(`letter-spacing:${letterSpacing}px`);
  return wrapper(block, 'text', context.sanitizeRichText(html), '', style.join(';'));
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

function textOf(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function textAlignOf(value: unknown): 'left' | 'center' | 'right' {
  return value === 'center' || value === 'right' ? value : 'left';
}

function escapeParagraphs(value: string): string {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
}

function renderList(block: Block): string {
  const props = readProps<ListProps>(block);
  const items = Array.isArray(props.items)
    ? props.items.filter((item): item is string => typeof item === 'string')
    : [];
  if (items.length === 0) return '';
  const tag = props.ordered === true ? 'ol' : 'ul';
  const list = `<${tag} class="ccb-list">${items
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('')}</${tag}>`;
  return `<div class="ccb-block ccb-block--list" ${attrs(block)} style="text-align:${textAlignOf(props.align)}">${list}</div>`;
}

function renderQuote(block: Block): string {
  const props = readProps<QuoteProps>(block);
  const text = textOf(props.text);
  if (!text.trim()) return '';
  const cite = textOf(props.cite).trim();
  const footer = cite ? `<footer class="ccb-quote__cite">— ${escapeHtml(cite)}</footer>` : '';
  return `<div class="ccb-block ccb-block--quote" ${attrs(block)} style="text-align:${textAlignOf(props.align)}"><blockquote class="ccb-quote">${escapeParagraphs(text)}${footer}</blockquote></div>`;
}

function renderSubtitle(block: Block): string {
  const props = readProps<SubtitleProps>(block);
  const title = textOf(props.title);
  const subtitle = textOf(props.subtitle);
  if (!title.trim() && !subtitle.trim()) return '';
  const titleHtml = title.trim()
    ? `<h2 class="ccb-subtitle__title">${escapeHtml(title)}</h2>`
    : '';
  const subtitleHtml = subtitle.trim()
    ? `<p class="ccb-subtitle__subtitle">${escapeHtml(subtitle)}</p>`
    : '';
  return `<div class="ccb-block ccb-block--subtitle" ${attrs(block)} style="text-align:${textAlignOf(props.align)}">${titleHtml}${subtitleHtml}</div>`;
}

interface VideoSource {
  kind: 'iframe' | 'video';
  url: string;
}

function resolveVideoSource(raw: string): VideoSource | null {
  const safe = sanitizeUrl(raw);
  if (!safe) return null;
  if (/^https?:\/\//i.test(safe)) {
    try {
      const url = new URL(safe);
      const host = url.hostname.replace(/^www\./i, '').toLowerCase();
      if (host === 'youtu.be') {
        const id = url.pathname.split('/').filter(Boolean)[0];
        if (id) {
          return {
            kind: 'iframe',
            url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`,
          };
        }
      }
      if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
        const id = url.searchParams.get('v') ?? url.pathname.split('/').filter(Boolean).pop();
        if (id) {
          return {
            kind: 'iframe',
            url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`,
          };
        }
      }
      if (host === 'vimeo.com' || host === 'player.vimeo.com') {
        const id = url.pathname.split('/').filter(Boolean).pop();
        if (id && /^\d+$/.test(id)) {
          return { kind: 'iframe', url: `https://player.vimeo.com/video/${encodeURIComponent(id)}` };
        }
      }
    } catch {
      // URL mal formada: se intenta como vídeo directo si pasó el filtro de esquema.
    }
  }
  return { kind: 'video', url: safe };
}

function renderVideo(block: Block): string {
  const props = readProps<VideoProps>(block);
  const source = resolveVideoSource(textOf(props.src));
  if (!source) return '';
  const ratio =
    props.aspectRatio === '4:3' ? '4 / 3' : props.aspectRatio === '1:1' ? '1 / 1' : '16 / 9';
  const title = textOf(props.title);
  const caption = textOf(props.caption);
  const media =
    source.kind === 'iframe'
      ? `<iframe src="${escapeAttribute(source.url)}" title="${escapeAttribute(title || 'Vídeo')}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen style="aspect-ratio:${ratio}"></iframe>`
      : `<video src="${escapeAttribute(source.url)}" controls preload="metadata" style="aspect-ratio:${ratio}"></video>`;
  const captionHtml = caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : '';
  return `<div class="ccb-block ccb-block--video" ${attrs(block)}><figure class="ccb-video">${media}${captionHtml}</figure></div>`;
}

function renderAudio(block: Block): string {
  const props = readProps<AudioProps>(block);
  const src = typeof props.src === 'string' ? sanitizeUrl(props.src) : undefined;
  if (!src) return '';
  const title = textOf(props.title);
  const caption = textOf(props.caption);
  const titleHtml = title ? `<div class="ccb-audio__title">${escapeHtml(title)}</div>` : '';
  const captionHtml = caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : '';
  return `<div class="ccb-block ccb-block--audio" ${attrs(block)}><figure class="ccb-audio">${titleHtml}<audio controls preload="metadata" src="${escapeAttribute(src)}"></audio>${captionHtml}</figure></div>`;
}

function renderIcon(block: Block): string {
  const props = readProps<IconProps>(block);
  const size = Math.min(128, Math.max(16, Math.round(Number(props.size) || 48)));
  const color =
    typeof props.color === 'string' && CSS_COLOR_PATTERN.test(props.color) ? props.color : undefined;
  const colorStyle = color ? `color:${escapeAttribute(color)};` : '';
  const customSrc = typeof props.src === 'string' ? sanitizeUrl(props.src, { allowDataImage: true }) : undefined;
  if (customSrc) {
    const image = `<img class="ccb-icon ccb-icon--custom" src="${escapeAttribute(customSrc)}" width="${size}" height="${size}" alt="" loading="lazy" decoding="async">`;
    return `<div class="ccb-block ccb-block--icon" ${attrs(block)} style="text-align:${textAlignOf(props.align)};${colorStyle}">${image}</div>`;
  }
  const name = textOf(props.name);
  const paths = ICON_PATHS[name];
  if (!paths) return '';
  const svg = `<svg class="ccb-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  return `<div class="ccb-block ccb-block--icon" ${attrs(block)} style="text-align:${textAlignOf(props.align)};${colorStyle}">${svg}</div>`;
}

function renderEmbed(block: Block): string {
  const props = readProps<EmbedProps>(block);
  const src = typeof props.src === 'string' ? sanitizeUrl(props.src) : undefined;
  if (!src) return '';
  const title = textOf(props.title);
  const ratio = props.aspectRatio === '4:3' || props.aspectRatio === '1:1' || props.aspectRatio === '21:9'
    ? props.aspectRatio
    : '16:9';
  const cssRatio = ratio.replace(':', ' / ');
  return wrapper(
    block,
    'embed',
    `<div class="ccb-embed" style="aspect-ratio:${cssRatio}"><iframe src="${escapeAttribute(src)}" title="${escapeAttribute(title)}" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe></div>`,
  );
}

function renderForm(block: Block): string {
  const props = readProps<FormProps>(block);
  const fields = Array.isArray(props.fields) ? props.fields : [];
  if (fields.length === 0) return '';
  const action = typeof props.action === 'string' ? sanitizeUrl(props.action) : undefined;
  const title = textOf(props.title).trim();
  const fieldHtml = fields
    .map((field, index) => {
      const label = textOf(field.label);
      const type =
        field.type === 'email' || field.type === 'tel' || field.type === 'textarea'
          ? field.type
          : 'text';
      const id = `${block.id}-field-${index + 1}`;
      const required = field.required === true ? ' required' : '';
      const control =
        type === 'textarea'
          ? `<textarea id="${escapeAttribute(id)}" name="field-${index + 1}" rows="4"${required}></textarea>`
          : `<input id="${escapeAttribute(id)}" name="field-${index + 1}" type="${type}"${required}>`;
      return `<div class="ccb-form__field"><label for="${escapeAttribute(id)}">${escapeHtml(label)}</label>${control}</div>`;
    })
    .join('');
  const titleHtml = title ? `<h3 class="ccb-form__title">${escapeHtml(title)}</h3>` : '';
  const actionAttr = action ? ` action="${escapeAttribute(action)}"` : '';
  return `<div class="ccb-block ccb-block--form" ${attrs(block)}><form class="ccb-form" method="post"${actionAttr}>${titleHtml}${fieldHtml}<button class="ccb-button ccb-button--primary ccb-form__submit" type="submit">${escapeHtml(textOf(props.submitLabel, 'Enviar'))}</button></form></div>`;
}

function renderTable(block: Block): string {
  const props = readProps<TableProps>(block);
  const headers = Array.isArray(props.headers) ? props.headers : [];
  if (headers.length === 0) return '';
  const rows = Array.isArray(props.rows) ? props.rows : [];
  const caption = textOf(props.caption).trim();
  const captionHtml = caption ? `<caption>${escapeHtml(caption)}</caption>` : '';
  const headHtml = `<thead><tr>${headers
    .map((header) => `<th scope="col">${escapeHtml(textOf(header))}</th>`)
    .join('')}</tr></thead>`;
  const bodyHtml = `<tbody>${rows
    .map((row) => {
      const cells = Array.isArray(row) ? row : [];
      return `<tr>${headers
        .map((_, index) => `<td>${escapeHtml(textOf(cells[index]))}</td>`)
        .join('')}</tr>`;
    })
    .join('')}</tbody>`;
  return `<div class="ccb-block ccb-block--table" ${attrs(block)}><div class="ccb-table-wrap"><table class="ccb-table">${captionHtml}${headHtml}${bodyHtml}</table></div></div>`;
}

function renderCards(block: Block): string {
  const props = readProps<CardsProps>(block);
  const items = Array.isArray(props.items) ? props.items : [];
  if (items.length === 0) return '';
  const columns = props.columns === 2 || props.columns === 4 ? props.columns : 3;
  const cardsHtml = items
    .map((item) => {
      const title = textOf(item.title);
      const text = textOf(item.text);
      const imageSrc = typeof item.image === 'string' ? sanitizeUrl(item.image, { allowDataImage: true }) : undefined;
      const href = typeof item.href === 'string' ? sanitizeUrl(item.href) : undefined;
      const imageHtml = imageSrc
        ? `<img class="ccb-card__image" src="${escapeAttribute(imageSrc)}" alt="${escapeAttribute(title)}" loading="lazy" decoding="async">`
        : '';
      const linkHtml = href
        ? `<a class="ccb-card__link" href="${escapeAttribute(href)}" target="_blank" rel="noopener noreferrer">Ver más</a>`
        : '';
      return `<article class="ccb-card">${imageHtml}<h3 class="ccb-card__title">${escapeHtml(title)}</h3><p class="ccb-card__text">${escapeHtml(text)}</p>${linkHtml}</article>`;
    })
    .join('');
  return `<div class="ccb-block ccb-block--cards" ${attrs(block)}><div class="ccb-cards" style="--ccb-cards-columns:${columns}">${cardsHtml}</div></div>`;
}

function renderStats(block: Block): string {
  const props = readProps<StatsProps>(block);
  const items = Array.isArray(props.items) ? props.items : [];
  if (items.length === 0) return '';
  const html = items
    .map(
      (item) =>
        `<div class="ccb-stat"><div class="ccb-stat__value">${escapeHtml(textOf(item.value))}</div><div class="ccb-stat__label">${escapeHtml(textOf(item.label))}</div></div>`,
    )
    .join('');
  return `<div class="ccb-block ccb-block--stats" ${attrs(block)}><div class="ccb-stats">${html}</div></div>`;
}

function renderAccordion(block: Block): string {
  const props = readProps<AccordionProps>(block);
  const items = Array.isArray(props.items) ? props.items : [];
  if (items.length === 0) return '';
  const html = items
    .map(
      (item) =>
        `<details class="ccb-accordion__item"><summary class="ccb-accordion__summary">${escapeHtml(textOf(item.title))}</summary><div class="ccb-accordion__content">${escapeParagraphs(textOf(item.content))}</div></details>`,
    )
    .join('');
  return `<div class="ccb-block ccb-block--accordion" ${attrs(block)}><div class="ccb-accordion">${html}</div></div>`;
}

function renderTabs(block: Block): string {
  const props = readProps<TabsProps>(block);
  const tabs = (Array.isArray(props.tabs) ? props.tabs : []).slice(0, 8);
  if (tabs.length === 0) return '';
  const id = escapeAttribute(block.id);
  const groupName = `ccb-tabs-${id}`;
  const inputs = tabs
    .map(
      (_, index) =>
        `<input class="ccb-tabs__input ccb-tabs__input--${index + 1}" type="radio" name="${groupName}" id="${groupName}-${index + 1}"${index === 0 ? ' checked' : ''}>`,
    )
    .join('');
  const labels = tabs
    .map(
      (tab, index) =>
        `<label class="ccb-tabs__label ccb-tabs__label--${index + 1}" for="${groupName}-${index + 1}">${escapeHtml(textOf(tab.title))}</label>`,
    )
    .join('');
  const panels = tabs
    .map(
      (tab, index) =>
        `<div class="ccb-tabs__panel ccb-tabs__panel--${index + 1}">${escapeParagraphs(textOf(tab.content))}</div>`,
    )
    .join('');
  return `<div class="ccb-block ccb-block--tabs" ${attrs(block)}><div class="ccb-tabs">${inputs}<div class="ccb-tabs__labels">${labels}</div>${panels}</div></div>`;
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
  subtitle: renderSubtitle,
  image: renderImage,
  button: renderButton,
  list: renderList,
  quote: renderQuote,
  divider: renderDivider,
  spacer: renderSpacer,
  video: renderVideo,
  audio: renderAudio,
  embed: renderEmbed,
  icon: renderIcon,
  cards: renderCards,
  stats: renderStats,
  table: renderTable,
  accordion: renderAccordion,
  tabs: renderTabs,
  form: renderForm,
  html: renderRawHtml,
};

/** Renderiza una columna: reparte el ancho según `span` sobre 12. */
export function columnFlexValue(span: number): string {
  const safeSpan = Math.min(GRID_COLUMNS, Math.max(1, Math.round(span)));
  return `${safeSpan} 1 0`;
}
