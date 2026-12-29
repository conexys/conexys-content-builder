import {
  blockSchema,
  columnSchema,
  defaultBlockRegistry,
  DOCUMENT_SCHEMA_VERSION,
  documentSchema,
  GRID_COLUMNS,
  rowSchema,
  sectionSchema,
  validateDocument,
} from '@conexys/content-builder-schema';
import type {
  Block,
  BlockMeta,
  BlockRegistry,
  Column,
  ColumnSettings,
  Document,
  DocumentMeta,
  Row,
  RowSettings,
  Section,
  SectionSettings,
} from '@conexys/content-builder-schema';
import { createId } from './id.js';
import type { IdFactory } from './id.js';

export interface FactoryOptions {
  idFactory?: IdFactory;
  registry?: BlockRegistry;
}

export interface BlockInit {
  id?: string;
  props?: Record<string, unknown>;
  meta?: BlockMeta;
}

export interface ColumnInit {
  id?: string;
  span?: number;
  blocks?: Block[];
  settings?: ColumnSettings;
}

export interface RowInit {
  id?: string;
  columns?: Column[];
  settings?: RowSettings;
}

export interface SectionInit {
  id?: string;
  rows?: Row[];
  settings?: SectionSettings;
}

export interface DocumentInit {
  id?: string;
  sections?: Section[];
  meta?: DocumentMeta;
}

function formatIssues(issues: readonly { path: readonly PropertyKey[]; message: string }[]): string {
  return issues
    .map((issue) => `${issue.path.map(String).join('.') || '(raíz)'}: ${issue.message}`)
    .join('; ');
}

/** Crea un bloque de un tipo registrado con sus props por defecto + override. */
export function createBlock(
  type: string,
  init: BlockInit = {},
  options: FactoryOptions = {},
): Block {
  const registry = options.registry ?? defaultBlockRegistry;
  const idFactory = options.idFactory ?? createId;
  const definition = registry.get(type);
  if (!definition) throw new Error(`Tipo de bloque desconocido: "${type}"`);

  const props = {
    ...(definition.defaultProps as Record<string, unknown>),
    ...(init.props ?? {}),
  };
  const parsedProps = definition.propsSchema.safeParse(props);
  if (!parsedProps.success) {
    throw new Error(`Props inválidas para el bloque "${type}": ${formatIssues(parsedProps.error.issues)}`);
  }

  const block: Block = {
    id: init.id ?? idFactory(),
    type,
    props: parsedProps.data as Record<string, unknown>,
  };
  if (init.meta) block.meta = init.meta;

  const parsed = blockSchema.safeParse(block);
  if (!parsed.success) {
    throw new Error(`Bloque inválido: ${formatIssues(parsed.error.issues)}`);
  }
  return block;
}

const SPAN_MIN = 1;

/** Crea una columna (por defecto de ancho completo). */
export function createColumn(init: ColumnInit = {}, options: FactoryOptions = {}): Column {
  const idFactory = options.idFactory ?? createId;
  const span = init.span ?? GRID_COLUMNS;
  if (!Number.isInteger(span) || span < SPAN_MIN || span > GRID_COLUMNS) {
    throw new Error(`span inválido: ${String(span)} (debe ser entero entre 1 y ${GRID_COLUMNS})`);
  }
  const column: Column = {
    id: init.id ?? idFactory(),
    span,
    blocks: init.blocks ? [...init.blocks] : [],
  };
  if (init.settings) column.settings = init.settings;

  const parsed = columnSchema.safeParse(column);
  if (!parsed.success) {
    throw new Error(`Columna inválida: ${formatIssues(parsed.error.issues)}`);
  }
  return column;
}

/** Crea una fila (por defecto con una columna de ancho completo). */
export function createRow(init: RowInit = {}, options: FactoryOptions = {}): Row {
  const idFactory = options.idFactory ?? createId;
  const columns = init.columns ? [...init.columns] : [createColumn({}, options)];
  const totalSpan = columns.reduce((sum, column) => sum + column.span, 0);
  if (totalSpan > GRID_COLUMNS) {
    throw new Error(`Fila inválida: la suma de spans (${totalSpan}) supera ${GRID_COLUMNS}`);
  }
  const row: Row = {
    id: init.id ?? idFactory(),
    columns,
  };
  if (init.settings) row.settings = init.settings;

  const parsed = rowSchema.safeParse(row);
  if (!parsed.success) {
    throw new Error(`Fila inválida: ${formatIssues(parsed.error.issues)}`);
  }
  return row;
}

/** Crea una sección (por defecto con una fila y una columna vacías). */
export function createSection(init: SectionInit = {}, options: FactoryOptions = {}): Section {
  const idFactory = options.idFactory ?? createId;
  const section: Section = {
    id: init.id ?? idFactory(),
    rows: init.rows ? [...init.rows] : [createRow({}, options)],
  };
  if (init.settings) section.settings = init.settings;

  const parsed = sectionSchema.safeParse(section);
  if (!parsed.success) {
    throw new Error(`Sección inválida: ${formatIssues(parsed.error.issues)}`);
  }
  return section;
}

/**
 * Crea un documento válido. Si no se pasan secciones, incluye una sección
 * vacía lista para editar.
 */
export function createDocument(init: DocumentInit = {}, options: FactoryOptions = {}): Document {
  const idFactory = options.idFactory ?? createId;
  const registry = options.registry ?? defaultBlockRegistry;
  const document: Document = {
    version: DOCUMENT_SCHEMA_VERSION,
    id: init.id ?? idFactory(),
    sections: init.sections ? [...init.sections] : [createSection({}, options)],
  };
  if (init.meta) document.meta = init.meta;

  const structural = documentSchema.safeParse(document);
  if (!structural.success) {
    throw new Error(`Documento inválido: ${formatIssues(structural.error.issues)}`);
  }
  const result = validateDocument(document, { registry });
  if (!result.success) {
    throw new Error(`Documento inválido: ${formatIssues(result.error.issues)}`);
  }
  return result.data;
}
