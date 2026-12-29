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

/** Bloques disponibles de serie en F1. */
export const builtinBlocks: readonly BlockDefinition<unknown>[] = [
  textBlock,
  headingBlock,
  imageBlock,
  buttonBlock,
  dividerBlock,
  spacerBlock,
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
