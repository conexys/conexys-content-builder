import { z } from 'zod';

/** Versión actual del formato de documento. */
export const DOCUMENT_SCHEMA_VERSION = 1;

/** Identificador estable de nodo (sección, fila, columna, bloque). */
export const idSchema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/, 'ID no válido: usa letras, números, guiones o guion bajo');

/** Número de columnas de la rejilla base. */
export const GRID_COLUMNS = 12;

/**
 * Color CSS admitido en ajustes. Deliberadamente restrictivo: evita
 * inyección de declaraciones en atributos `style` y `url()`.
 */
export const CSS_COLOR_PATTERN =
  /^(#[0-9a-fA-F]{3,8}|(?:rgb|rgba|hsl|hsla)\([0-9.,%\s/]+\)|[a-zA-Z]+)$/;

export const cssColorSchema = z
  .string()
  .regex(CSS_COLOR_PATTERN, 'Color CSS no válido (usa hex, rgb/hsl o un nombre de color)');

/** Nombre de clase CSS o lista separada por espacios. */
export const classNameSchema = z
  .string()
  .regex(
    /^[A-Za-z_-][A-Za-z0-9_-]*(?:\s+[A-Za-z_-][A-Za-z0-9_-]*)*$/,
    'Nombre de clase CSS no válido',
  );

/** Espaciado en píxeles. */
export const spacingSchema = z.strictObject({
  top: z.number().min(0).max(2000).optional(),
  right: z.number().min(0).max(2000).optional(),
  bottom: z.number().min(0).max(2000).optional(),
  left: z.number().min(0).max(2000).optional(),
});

export type Spacing = z.infer<typeof spacingSchema>;
