import { z } from 'zod';
import type { BlockRegistry } from './blocks.js';
import { defaultBlockRegistry } from './blocks.js';
import { migrateDocument } from './migrations.js';
import {
  classNameSchema,
  cssColorSchema,
  GRID_COLUMNS,
  idSchema,
  spacingSchema,
} from './primitives.js';

/* -------------------------------------------------------------------------- */
/* Ajustes                                                                     */
/* -------------------------------------------------------------------------- */

export const sectionSettingsSchema = z.strictObject({
  /** Nombre para el panel de estructura / esquema. */
  label: z.string().max(120).optional(),
  /** Etiqueta HTML que se usará al exportar (por defecto `section`). */
  tag: z.enum(['section', 'article', 'aside', 'header', 'footer', 'main', 'div']).optional(),
  /** Ancho máximo del contenedor interior en píxeles. */
  maxWidth: z.number().int().min(0).max(4000).optional(),
  padding: spacingSchema.optional(),
  background: cssColorSchema.optional(),
  textColor: cssColorSchema.optional(),
  className: classNameSchema.optional(),
});
export type SectionSettings = z.infer<typeof sectionSettingsSchema>;

export const rowSettingsSchema = z.strictObject({
  /** Separación entre columnas en píxeles. */
  gap: z.number().min(0).max(200).optional(),
  alignItems: z.enum(['start', 'center', 'end', 'stretch']).optional(),
  justifyContent: z.enum(['start', 'center', 'end', 'space-between']).optional(),
  /** Apila las columnas en pantallas pequeñas. */
  stackOnMobile: z.boolean().optional(),
  padding: spacingSchema.optional(),
  background: cssColorSchema.optional(),
  className: classNameSchema.optional(),
});
export type RowSettings = z.infer<typeof rowSettingsSchema>;

export const columnSettingsSchema = z.strictObject({
  padding: spacingSchema.optional(),
  verticalAlign: z.enum(['start', 'center', 'end']).optional(),
  className: classNameSchema.optional(),
});
export type ColumnSettings = z.infer<typeof columnSettingsSchema>;

/* -------------------------------------------------------------------------- */
/* Árbol del documento                                                         */
/* -------------------------------------------------------------------------- */

export const blockMetaSchema = z.strictObject({
  label: z.string().max(120).optional(),
});
export type BlockMeta = z.infer<typeof blockMetaSchema>;

/**
 * Bloque genérico. `type` referencia una `BlockDefinition` del registro y
 * `props` es validado contra el esquema de esa definición.
 */
export const blockSchema = z.strictObject({
  id: idSchema,
  type: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-z][a-z0-9-]*$/, 'El tipo debe ser minúsculas, números y guiones (p. ej. "text")'),
  props: z.record(z.string(), z.unknown()),
  meta: blockMetaSchema.optional(),
});
export type Block = z.infer<typeof blockSchema>;

export const columnSchema = z.strictObject({
  id: idSchema,
  /** Fracción de ancho sobre la rejilla de 12 columnas (1–12). */
  span: z.number().int().min(1).max(GRID_COLUMNS),
  blocks: z.array(blockSchema).max(500),
  settings: columnSettingsSchema.optional(),
});
export type Column = z.infer<typeof columnSchema>;

export const rowSchema = z
  .strictObject({
    id: idSchema,
    columns: z.array(columnSchema).min(1).max(GRID_COLUMNS),
    settings: rowSettingsSchema.optional(),
  })
  .superRefine((row, ctx) => {
    const total = row.columns.reduce((sum, column) => sum + column.span, 0);
    if (total > GRID_COLUMNS) {
      ctx.addIssue({
        code: 'custom',
        path: ['columns'],
        message: `La suma de anchos de las columnas (${total}) supera ${GRID_COLUMNS}`,
      });
    }
  });
export type Row = z.infer<typeof rowSchema>;

export const sectionSchema = z.strictObject({
  id: idSchema,
  rows: z.array(rowSchema).max(200),
  settings: sectionSettingsSchema.optional(),
});
export type Section = z.infer<typeof sectionSchema>;

export const documentMetaSchema = z.strictObject({
  title: z.string().max(300).optional(),
  language: z.string().max(35).optional(),
  /** Dirección del documento (`ltr`/`rtl`); opcional, por defecto LTR. */
  direction: z.enum(['ltr', 'rtl']).optional(),
  createdAt: z.string().max(40).optional(),
  updatedAt: z.string().max(40).optional(),
  /** Datos libres para integraciones (CMS, tags, etc.). */
  custom: z.record(z.string(), z.unknown()).optional(),
});
export type DocumentMeta = z.infer<typeof documentMetaSchema>;

export const documentSchema = z
  .strictObject({
    version: z.number().int().min(1),
    id: idSchema,
    sections: z.array(sectionSchema).max(1000),
    meta: documentMetaSchema.optional(),
  })
  .superRefine((doc, ctx) => {
    const seen = new Set<string>();
    const register = (id: string, path: (string | number)[]): void => {
      if (seen.has(id)) {
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'id'],
          message: `ID duplicado: "${id}"`,
        });
        return;
      }
      seen.add(id);
    };

    for (const [si, section] of doc.sections.entries()) {
      register(section.id, ['sections', si]);
      for (const [ri, row] of section.rows.entries()) {
        register(row.id, ['sections', si, 'rows', ri]);
        for (const [ci, column] of row.columns.entries()) {
          register(column.id, ['sections', si, 'rows', ri, 'columns', ci]);
          for (const [bi, block] of column.blocks.entries()) {
            register(block.id, [
              'sections',
              si,
              'rows',
              ri,
              'columns',
              ci,
              'blocks',
              bi,
            ]);
          }
        }
      }
    }
  });
export type Document = z.infer<typeof documentSchema>;

/* -------------------------------------------------------------------------- */
/* Validación con registro de bloques                                          */
/* -------------------------------------------------------------------------- */

export interface ValidateDocumentOptions {
  /** Registro de bloques a usar; por defecto, los bloques incorporados. */
  registry?: BlockRegistry;
}

export type ValidationResult =
  | { success: true; data: Document }
  | { success: false; error: z.ZodError };

/**
 * Valida estructura, IDs únicos, anchos y propiedades de cada bloque según el
 * registro indicado.
 */
export function validateDocument(
  input: unknown,
  options: ValidateDocumentOptions = {},
): ValidationResult {
  const registry = options.registry ?? defaultBlockRegistry;
  const schema = documentSchema.superRefine((doc, ctx) => {
    for (const [si, section] of doc.sections.entries()) {
      for (const [ri, row] of section.rows.entries()) {
        for (const [ci, column] of row.columns.entries()) {
          for (const [bi, block] of column.blocks.entries()) {
            const basePath = ['sections', si, 'rows', ri, 'columns', ci, 'blocks', bi] as const;
            const definition = registry.get(block.type);
            if (!definition) {
              ctx.addIssue({
                code: 'custom',
                path: [...basePath, 'type'],
                message: `Tipo de bloque desconocido: "${block.type}"`,
              });
              continue;
            }
            const parsed = definition.propsSchema.safeParse(block.props);
            if (!parsed.success) {
              for (const issue of parsed.error.issues) {
                ctx.addIssue({
                  code: 'custom',
                  path: [...basePath, 'props', ...issue.path],
                  message: issue.message,
                });
              }
            }
          }
        }
      }
    }
  });
  return schema.safeParse(input);
}

export type SafeParseDocumentResult =
  | { success: true; data: Document }
  | { success: false; error: Error };

/**
 * Migra (si hace falta) y valida un documento. No lanza excepciones.
 */
export function safeParseDocument(
  input: unknown,
  options: ValidateDocumentOptions = {},
): SafeParseDocumentResult {
  try {
    const migrated = migrateDocument(input);
    const result = validateDocument(migrated, options);
    if (!result.success) return { success: false, error: result.error };
    return { success: true, data: result.data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

/**
 * Migra (si hace falta) y valida un documento. Lanza si no es válido.
 */
export function parseDocument(
  input: unknown,
  options: ValidateDocumentOptions = {},
): Document {
  const result = safeParseDocument(input, options);
  if (!result.success) throw result.error;
  return result.data;
}
