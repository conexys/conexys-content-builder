import { z } from 'zod';
import { cssColorSchema } from './primitives.js';

/**
 * Definición de un tipo de bloque.
 *
 * `propsSchema` valida las propiedades persistentes del bloque y
 * `defaultProps` se usa al crear bloques nuevos desde la API.
 */
export interface BlockDefinition<Props = unknown> {
  /** Identificador del tipo: minúsculas, números y guiones. */
  readonly type: string;
  /** Etiqueta visible por defecto (la capa de i18n podrá traducirla). */
  readonly label: string;
  /** Categoría para agrupar en la biblioteca de bloques. */
  readonly category: 'basic' | 'media' | 'layout' | 'advanced';
  readonly description?: string;
  readonly propsSchema: z.ZodType<Props>;
  readonly defaultProps: Props;
}

/**
 * Helper para declarar bloques con inferencia de tipos y guardarlos en el
 * registro como `BlockDefinition<unknown>`.
 */
export function defineBlock<Props>(definition: BlockDefinition<Props>): BlockDefinition<unknown> {
  return definition as unknown as BlockDefinition<unknown>;
}

const alignSchema = z.enum(['left', 'center', 'right']);

/* -------------------------------------------------------------------------- */
/* Bloques incorporados (F1)                                                   */
/* -------------------------------------------------------------------------- */

export const textPropsSchema = z.strictObject({
  /** HTML en línea del bloque de texto. Se sanea en la frontera de salida. */
  html: z.string().max(100_000),
  /** Alineación del bloque de texto (opcional, la aplica la toolbar rica). */
  align: alignSchema.optional(),
  /** Tamaño base de letra en píxeles (10–96). */
  fontSize: z.number().int().min(10).max(96).optional(),
  /** Interlineado relativo (0.8–4). */
  lineHeight: z.number().min(0.8).max(4).optional(),
  /** Espaciado entre letras en píxeles (-2–20). */
  letterSpacing: z.number().min(-2).max(20).optional(),
});
export type TextProps = z.infer<typeof textPropsSchema>;

export const headingPropsSchema = z.strictObject({
  text: z.string().max(500),
  level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]),
  align: alignSchema.optional(),
});
export type HeadingProps = z.infer<typeof headingPropsSchema>;

export const imagePropsSchema = z.strictObject({
  src: z.string().max(2048),
  alt: z.string().max(500).optional(),
  caption: z.string().max(500).optional(),
  href: z.string().max(2048).optional(),
  align: alignSchema.optional(),
});
export type ImageProps = z.infer<typeof imagePropsSchema>;

export const buttonPropsSchema = z.strictObject({
  label: z.string().max(200),
  href: z.string().max(2048),
  variant: z.enum(['primary', 'secondary', 'outline']).optional(),
  align: alignSchema.optional(),
  newTab: z.boolean().optional(),
});
export type ButtonProps = z.infer<typeof buttonPropsSchema>;

export const dividerPropsSchema = z.strictObject({
  style: z.enum(['solid', 'dashed', 'dotted']).optional(),
  color: cssColorSchema.optional(),
});
export type DividerProps = z.infer<typeof dividerPropsSchema>;

export const spacerPropsSchema = z.strictObject({
  height: z.number().int().min(0).max(500),
});
export type SpacerProps = z.infer<typeof spacerPropsSchema>;

export const rawHtmlPropsSchema = z.strictObject({
  html: z.string().max(200_000),
});
export type RawHtmlProps = z.infer<typeof rawHtmlPropsSchema>;

export const textBlock = defineBlock({
  type: 'text',
  label: 'Texto',
  category: 'basic',
  description: 'Párrafo o texto enriquecido',
  propsSchema: textPropsSchema,
  defaultProps: { html: '' },
});

export const headingBlock = defineBlock({
  type: 'heading',
  label: 'Título',
  category: 'basic',
  description: 'Encabezado h1–h6',
  propsSchema: headingPropsSchema,
  defaultProps: { text: 'Título', level: 2, align: 'left' },
});

export const imageBlock = defineBlock({
  type: 'image',
  label: 'Imagen',
  category: 'media',
  description: 'Imagen con texto alternativo y pie opcional',
  propsSchema: imagePropsSchema,
  defaultProps: { src: '', alt: '', align: 'center' },
});

export const buttonBlock = defineBlock({
  type: 'button',
  label: 'Botón',
  category: 'basic',
  description: 'Botón con enlace',
  propsSchema: buttonPropsSchema,
  defaultProps: { label: 'Botón', href: '#', variant: 'primary', align: 'left' },
});

export const dividerBlock = defineBlock({
  type: 'divider',
  label: 'Separador',
  category: 'layout',
  description: 'Línea horizontal',
  propsSchema: dividerPropsSchema,
  defaultProps: { style: 'solid' },
});

export const spacerBlock = defineBlock({
  type: 'spacer',
  label: 'Espaciador',
  category: 'layout',
  description: 'Espacio vertical',
  propsSchema: spacerPropsSchema,
  defaultProps: { height: 32 },
});

export const rawHtmlBlock = defineBlock({
  type: 'html',
  label: 'HTML',
  category: 'advanced',
  description: 'Fragmento HTML libre (se sanea o se omite al exportar)',
  propsSchema: rawHtmlPropsSchema,
  defaultProps: { html: '' },
});

/* -------------------------------------------------------------------------- */
/* Biblioteca F5                                                               */
/* -------------------------------------------------------------------------- */

export const ICON_NAMES = [
  'check',
  'arrow-right',
  'star',
  'heart',
  'info',
  'mail',
  'phone',
  'search',
  'user',
  'calendar',
  'download',
  'external',
] as const;

export const iconNameSchema = z.enum(ICON_NAMES);
export type IconName = z.infer<typeof iconNameSchema>;

export const listPropsSchema = z.strictObject({
  items: z.array(z.string().max(500)).max(50),
  ordered: z.boolean().optional(),
  align: alignSchema.optional(),
});
export type ListProps = z.infer<typeof listPropsSchema>;

export const quotePropsSchema = z.strictObject({
  text: z.string().max(2000),
  cite: z.string().max(200).optional(),
  align: alignSchema.optional(),
});
export type QuoteProps = z.infer<typeof quotePropsSchema>;

export const subtitlePropsSchema = z.strictObject({
  title: z.string().max(300),
  subtitle: z.string().max(500),
  align: alignSchema.optional(),
});
export type SubtitleProps = z.infer<typeof subtitlePropsSchema>;

export const videoPropsSchema = z.strictObject({
  src: z.string().max(2048),
  title: z.string().max(200).optional(),
  caption: z.string().max(500).optional(),
  aspectRatio: z.enum(['16:9', '4:3', '1:1']).optional(),
});
export type VideoProps = z.infer<typeof videoPropsSchema>;

export const audioPropsSchema = z.strictObject({
  src: z.string().max(2048),
  title: z.string().max(200).optional(),
  caption: z.string().max(500).optional(),
});
export type AudioProps = z.infer<typeof audioPropsSchema>;

export const iconPropsSchema = z.strictObject({
  name: iconNameSchema,
  size: z.number().int().min(16).max(128),
  color: cssColorSchema.optional(),
  align: alignSchema.optional(),
  /** URL opcional de un SVG/imagen subido; si existe sustituye al icono integrado. */
  src: z.string().max(2048).optional(),
});
export type IconProps = z.infer<typeof iconPropsSchema>;

export const embedPropsSchema = z.strictObject({
  src: z.string().max(2048),
  title: z.string().max(200).optional(),
  aspectRatio: z.enum(['16:9', '4:3', '1:1', '21:9']).optional(),
});
export type EmbedProps = z.infer<typeof embedPropsSchema>;

export const formFieldSchema = z.strictObject({
  label: z.string().max(120),
  type: z.enum(['text', 'email', 'tel', 'textarea']),
  required: z.boolean().optional(),
});
export type FormField = z.infer<typeof formFieldSchema>;

export const formPropsSchema = z.strictObject({
  title: z.string().max(200).optional(),
  fields: z.array(formFieldSchema).min(1).max(12),
  submitLabel: z.string().max(80),
  action: z.string().max(2048).optional(),
});
export type FormProps = z.infer<typeof formPropsSchema>;

export const tablePropsSchema = z
  .strictObject({
    headers: z.array(z.string().max(200)).min(1).max(10),
    rows: z.array(z.array(z.string().max(500)).max(10)).max(100),
    caption: z.string().max(300).optional(),
  })
  .superRefine((value, ctx) => {
    value.rows.forEach((row, index) => {
      if (row.length !== value.headers.length) {
        ctx.addIssue({
          code: 'custom',
          path: ['rows', index],
          message: `La fila ${index + 1} debe tener ${value.headers.length} celdas`,
        });
      }
    });
  });
export type TableProps = z.infer<typeof tablePropsSchema>;

export const cardItemSchema = z.strictObject({
  title: z.string().max(200),
  text: z.string().max(1000),
  image: z.string().max(2048).optional(),
  href: z.string().max(2048).optional(),
});
export type CardItem = z.infer<typeof cardItemSchema>;

export const cardsPropsSchema = z.strictObject({
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]),
  items: z.array(cardItemSchema).min(1).max(12),
});
export type CardsProps = z.infer<typeof cardsPropsSchema>;

export const statItemSchema = z.strictObject({
  value: z.string().max(80),
  label: z.string().max(200),
});
export type StatItem = z.infer<typeof statItemSchema>;

export const statsPropsSchema = z.strictObject({
  items: z.array(statItemSchema).min(1).max(8),
});
export type StatsProps = z.infer<typeof statsPropsSchema>;

export const accordionItemSchema = z.strictObject({
  title: z.string().max(200),
  content: z.string().max(2000),
});
export type AccordionItem = z.infer<typeof accordionItemSchema>;

export const accordionPropsSchema = z.strictObject({
  items: z.array(accordionItemSchema).min(1).max(12),
});
export type AccordionProps = z.infer<typeof accordionPropsSchema>;

export const tabItemSchema = z.strictObject({
  title: z.string().max(120),
  content: z.string().max(2000),
});
export type TabItem = z.infer<typeof tabItemSchema>;

export const tabsPropsSchema = z.strictObject({
  tabs: z.array(tabItemSchema).min(1).max(8),
});
export type TabsProps = z.infer<typeof tabsPropsSchema>;

export const listBlock = defineBlock({
  type: 'list',
  label: 'Lista',
  category: 'basic',
  description: 'Lista ordenada o con viñetas',
  propsSchema: listPropsSchema,
  defaultProps: {
    items: ['Primer elemento', 'Segundo elemento', 'Tercer elemento'],
    ordered: false,
    align: 'left',
  },
});

export const quoteBlock = defineBlock({
  type: 'quote',
  label: 'Cita',
  category: 'basic',
  description: 'Cita destacada con autor opcional',
  propsSchema: quotePropsSchema,
  defaultProps: { text: 'Una cita que merece destacarse.', cite: '', align: 'left' },
});

export const subtitleBlock = defineBlock({
  type: 'subtitle',
  label: 'Título con subtítulo',
  category: 'basic',
  description: 'Titular con entradilla',
  propsSchema: subtitlePropsSchema,
  defaultProps: {
    title: 'Título de sección',
    subtitle: 'Una entradilla breve que acompaña al titular.',
    align: 'left',
  },
});

export const videoBlock = defineBlock({
  type: 'video',
  label: 'Vídeo',
  category: 'media',
  description: 'Vídeo de YouTube, Vimeo o URL directa',
  propsSchema: videoPropsSchema,
  defaultProps: { src: '', title: '', caption: '', aspectRatio: '16:9' },
});

export const audioBlock = defineBlock({
  type: 'audio',
  label: 'Audio',
  category: 'media',
  description: 'Reproductor de audio',
  propsSchema: audioPropsSchema,
  defaultProps: { src: '', title: '', caption: '' },
});

export const embedBlock = defineBlock({
  type: 'embed',
  label: 'Embed',
  category: 'advanced',
  description: 'Contenido externo incrustado mediante iframe',
  propsSchema: embedPropsSchema,
  defaultProps: { src: '', title: '', aspectRatio: '16:9' },
});

export const iconBlock = defineBlock({
  type: 'icon',
  label: 'Icono',
  category: 'media',
  description: 'Icono SVG integrado',
  propsSchema: iconPropsSchema,
  defaultProps: { name: 'star', size: 48, align: 'left' },
});

export const formBlock = defineBlock({
  type: 'form',
  label: 'Formulario',
  category: 'advanced',
  description: 'Formulario HTML configurable',
  propsSchema: formPropsSchema,
  defaultProps: {
    title: 'Formulario de contacto',
    fields: [
      { label: 'Nombre', type: 'text', required: true },
      { label: 'Email', type: 'email', required: true },
      { label: 'Mensaje', type: 'textarea', required: true },
    ],
    submitLabel: 'Enviar',
    action: '',
  },
});

export const tableBlock = defineBlock({
  type: 'table',
  label: 'Tabla',
  category: 'layout',
  description: 'Tabla de datos accesible',
  propsSchema: tablePropsSchema,
  defaultProps: {
    headers: ['Columna 1', 'Columna 2', 'Columna 3'],
    rows: [
      ['Dato 1', 'Dato 2', 'Dato 3'],
      ['Dato 4', 'Dato 5', 'Dato 6'],
    ],
    caption: '',
  },
});

export const cardsBlock = defineBlock({
  type: 'cards',
  label: 'Tarjetas',
  category: 'layout',
  description: 'Rejilla de tarjetas con título, texto e imagen opcional',
  propsSchema: cardsPropsSchema,
  defaultProps: {
    columns: 3,
    items: [
      { title: 'Primera tarjeta', text: 'Describe una idea o beneficio.' },
      { title: 'Segunda tarjeta', text: 'Añade contexto o una característica.' },
      { title: 'Tercera tarjeta', text: 'Cierra con una llamada a la acción.' },
    ],
  },
});

export const statsBlock = defineBlock({
  type: 'stats',
  label: 'Cifras',
  category: 'layout',
  description: 'Indicadores numéricos destacados',
  propsSchema: statsPropsSchema,
  defaultProps: {
    items: [
      { value: '12', label: 'Secciones' },
      { value: '99%', label: 'Satisfacción' },
      { value: '24/7', label: 'Soporte' },
    ],
  },
});

export const accordionBlock = defineBlock({
  type: 'accordion',
  label: 'Acordeón',
  category: 'advanced',
  description: 'Preguntas o secciones desplegables',
  propsSchema: accordionPropsSchema,
  defaultProps: {
    items: [
      { title: 'Primera pregunta', content: 'Respuesta breve a la primera pregunta.' },
      { title: 'Segunda pregunta', content: 'Respuesta breve a la segunda pregunta.' },
    ],
  },
});

export const tabsBlock = defineBlock({
  type: 'tabs',
  label: 'Pestañas',
  category: 'advanced',
  description: 'Contenido organizado en pestañas',
  propsSchema: tabsPropsSchema,
  defaultProps: {
    tabs: [
      { title: 'Pestaña 1', content: 'Contenido de la primera pestaña.' },
      { title: 'Pestaña 2', content: 'Contenido de la segunda pestaña.' },
      { title: 'Pestaña 3', content: 'Contenido de la tercera pestaña.' },
    ],
  },
});

/** Bloques disponibles de serie (F1 + biblioteca F5). */
export const builtinBlocks: readonly BlockDefinition<unknown>[] = [
  textBlock,
  headingBlock,
  subtitleBlock,
  imageBlock,
  buttonBlock,
  listBlock,
  quoteBlock,
  dividerBlock,
  spacerBlock,
  videoBlock,
  audioBlock,
  embedBlock,
  iconBlock,
  cardsBlock,
  statsBlock,
  tableBlock,
  accordionBlock,
  tabsBlock,
  formBlock,
  rawHtmlBlock,
];

/** Registro de tipos de bloque. */
export class BlockRegistry {
  readonly #definitions = new Map<string, BlockDefinition<unknown>>();

  constructor(definitions: readonly BlockDefinition<unknown>[] = []) {
    for (const definition of definitions) this.register(definition);
  }

  /** Registra un tipo de bloque. Falla si el tipo ya existe. */
  register(definition: BlockDefinition<unknown>): this {
    if (this.#definitions.has(definition.type)) {
      throw new Error(`El tipo de bloque "${definition.type}" ya está registrado`);
    }
    this.#definitions.set(definition.type, definition);
    return this;
  }

  get(type: string): BlockDefinition<unknown> | undefined {
    return this.#definitions.get(type);
  }

  has(type: string): boolean {
    return this.#definitions.has(type);
  }

  /** Lista de definiciones en orden de registro. */
  list(): BlockDefinition<unknown>[] {
    return [...this.#definitions.values()];
  }

  get size(): number {
    return this.#definitions.size;
  }
}

/** Crea un registro con los bloques indicados. */
export function createBlockRegistry(
  ...definitions: readonly BlockDefinition<unknown>[]
): BlockRegistry {
  return new BlockRegistry(definitions);
}

/** Registro por defecto: solo bloques incorporados. */
export const defaultBlockRegistry = new BlockRegistry(builtinBlocks);
