import {
  blockMetaSchema,
  blockSchema,
  columnSchema,
  columnSettingsSchema,
  defaultBlockRegistry,
  GRID_COLUMNS,
  rowSchema,
  rowSettingsSchema,
  sectionSchema,
  sectionSettingsSchema,
  validateDocument,
} from '@conexys/content-builder-schema';
import type {
  Block,
  BlockMeta,
  BlockRegistry,
  Column,
  ColumnSettings,
  Document,
  Row,
  RowSettings,
  Section,
  SectionSettings,
} from '@conexys/content-builder-schema';
import { fail } from './errors.js';
import {
  collectDocumentIds,
  findBlock,
  findColumn,
  findRow,
  listNodeIds,
} from './tree.js';

/* -------------------------------------------------------------------------- */
/* Tipos de comando                                                            */
/* -------------------------------------------------------------------------- */

export type Command =
  | { type: 'document/replace'; document: Document }
  | { type: 'section/insert'; section: Section; index?: number }
  | { type: 'section/remove'; sectionId: string }
  | { type: 'section/move'; sectionId: string; toIndex: number }
  | { type: 'section/update'; sectionId: string; settings: SectionSettings | null }
  | { type: 'row/insert'; sectionId: string; row: Row; index?: number }
  | { type: 'row/remove'; rowId: string }
  | { type: 'row/move'; rowId: string; toSectionId?: string; toIndex: number }
  | { type: 'row/update'; rowId: string; settings: RowSettings | null }
  | {
      type: 'row/set-spans';
      rowId: string;
      spans: ReadonlyArray<{ columnId: string; span: number }>;
    }
  | { type: 'column/insert'; rowId: string; column: Column; index?: number }
  | { type: 'column/remove'; columnId: string }
  | { type: 'column/move'; columnId: string; toRowId?: string; toIndex: number }
  | { type: 'column/update'; columnId: string; span?: number; settings?: ColumnSettings | null }
  | { type: 'block/insert'; columnId: string; block: Block; index?: number }
  | { type: 'block/remove'; blockId: string }
  | { type: 'block/move'; blockId: string; toColumnId: string; toIndex: number }
  | {
      type: 'block/duplicate';
      blockId: string;
      newId: string;
      toColumnId?: string;
      toIndex?: number;
    }
  | {
      type: 'block/update';
      blockId: string;
      props?: Record<string, unknown>;
      meta?: BlockMeta | null;
    };

export interface ApplyCommandOptions {
  registry?: BlockRegistry;
}

/* -------------------------------------------------------------------------- */
/* Utilidades internas                                                         */
/* -------------------------------------------------------------------------- */

const MAX_SECTIONS = 1000;
const MAX_ROWS_PER_SECTION = 200;
const MAX_BLOCKS_PER_COLUMN = 500;

interface SafeParser<T> {
  safeParse(value: unknown):
    | { success: true; data: T }
    | { success: false; error: { issues: readonly { message: string }[] } };
}

function firstIssue(result: { success: false; error: { issues: readonly { message: string }[] } }): string {
  return result.error.issues[0]?.message ?? 'valor no válido';
}

function parseWith<T>(schema: SafeParser<T>, value: unknown, label: string): T {
  const result = schema.safeParse(value);
  if (!result.success) fail('INVALID_VALUE', `${label}: ${firstIssue(result)}`);
  return result.data;
}

function assertIndex(index: number, max: number, label: string): void {
  if (!Number.isInteger(index) || index < 0 || index > max) {
    fail('INVALID_INDEX', `${label}: índice ${String(index)} fuera de rango (0..${max})`);
  }
}

function assertIdsFree(document: Document, ids: readonly string[]): void {
  const existing = collectDocumentIds(document);
  const seen = new Set<string>();
  for (const id of ids) {
    if (existing.has(id)) fail('INVALID_VALUE', `ID duplicado: "${id}"`);
    if (seen.has(id)) fail('INVALID_VALUE', `ID duplicado en el nodo insertado: "${id}"`);
    seen.add(id);
  }
}

function assertBlockProps(block: Block, registry: BlockRegistry): void {
  const definition = registry.get(block.type);
  if (!definition) fail('INVALID_VALUE', `Tipo de bloque desconocido: "${block.type}"`);
  const parsed = definition.propsSchema.safeParse(block.props);
  if (!parsed.success) {
    fail('INVALID_VALUE', `Props inválidas en bloque "${block.type}": ${firstIssue(parsed)}`);
  }
}

function assertBlocksProps(blocks: readonly Block[], registry: BlockRegistry): void {
  for (const block of blocks) assertBlockProps(block, registry);
}

function mapSections(
  document: Document,
  updater: (section: Section, sectionIndex: number) => Section,
): Document {
  return { ...document, sections: document.sections.map(updater) };
}

function updateSectionById(
  document: Document,
  sectionId: string,
  updater: (section: Section) => Section,
): Document {
  let found = false;
  const sections = document.sections.map((section) => {
    if (section.id !== sectionId) return section;
    found = true;
    return updater(section);
  });
  if (!found) fail('NOT_FOUND', `Sección no encontrada: "${sectionId}"`);
  return { ...document, sections };
}

function updateRowById(
  document: Document,
  rowId: string,
  updater: (row: Row, section: Section) => Row,
): Document {
  let found = false;
  const sections = document.sections.map((section) => {
    let sectionChanged = false;
    const rows = section.rows.map((row) => {
      if (row.id !== rowId) return row;
      found = true;
      sectionChanged = true;
      return updater(row, section);
    });
    return sectionChanged ? { ...section, rows } : section;
  });
  if (!found) fail('NOT_FOUND', `Fila no encontrada: "${rowId}"`);
  return { ...document, sections };
}

function updateColumnById(
  document: Document,
  columnId: string,
  updater: (column: Column, row: Row) => Column,
): Document {
  let found = false;
  const sections = document.sections.map((section) => {
    let sectionChanged = false;
    const rows = section.rows.map((row) => {
      let rowChanged = false;
      const columns = row.columns.map((column) => {
        if (column.id !== columnId) return column;
        found = true;
        rowChanged = true;
        sectionChanged = true;
        return updater(column, row);
      });
      return rowChanged ? { ...row, columns } : row;
    });
    return sectionChanged ? { ...section, rows } : section;
  });
  if (!found) fail('NOT_FOUND', `Columna no encontrada: "${columnId}"`);
  return { ...document, sections };
}

function updateBlockById(
  document: Document,
  blockId: string,
  updater: (block: Block, column: Column) => Block,
): Document {
  let found = false;
  const sections = document.sections.map((section) => {
    let sectionChanged = false;
    const rows = section.rows.map((row) => {
      let rowChanged = false;
      const columns = row.columns.map((column) => {
        let columnChanged = false;
        const blocks = column.blocks.map((block) => {
          if (block.id !== blockId) return block;
          found = true;
          columnChanged = true;
          rowChanged = true;
          sectionChanged = true;
          return updater(block, column);
        });
        return columnChanged ? { ...column, blocks } : column;
      });
      return rowChanged ? { ...row, columns } : row;
    });
    return sectionChanged ? { ...section, rows } : section;
  });
  if (!found) fail('NOT_FOUND', `Bloque no encontrado: "${blockId}"`);
  return { ...document, sections };
}

function insertRowIntoSection(
  document: Document,
  sectionId: string,
  index: number,
  row: Row,
): Document {
  return updateSectionById(document, sectionId, (section) => {
    const rows = [...section.rows];
    rows.splice(index, 0, row);
    return { ...section, rows };
  });
}

function insertColumnIntoRow(
  document: Document,
  rowId: string,
  index: number,
  column: Column,
): Document {
  return updateRowById(document, rowId, (row) => {
    const columns = [...row.columns];
    columns.splice(index, 0, column);
    return { ...row, columns };
  });
}

function insertBlockIntoColumn(
  document: Document,
  columnId: string,
  index: number,
  block: Block,
): Document {
  return updateColumnById(document, columnId, (column) => {
    const blocks = [...column.blocks];
    blocks.splice(index, 0, block);
    return { ...column, blocks };
  });
}

/* -------------------------------------------------------------------------- */
/* applyCommand                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Aplica un comando de forma pura: devuelve un documento nuevo sin mutar el
 * original. Lanza `CommandError` si el comando no es aplicable.
 */
export function applyCommand(
  document: Document,
  command: Command,
  options: ApplyCommandOptions = {},
): Document {
  const registry = options.registry ?? defaultBlockRegistry;

  switch (command.type) {
    /* ------------------------------ Documento ------------------------------ */
    case 'document/replace': {
      const result = validateDocument(command.document, { registry });
      if (!result.success) {
        fail('INVALID_VALUE', `Documento inválido: ${firstIssue(result)}`);
      }
      return result.data;
    }

    /* ------------------------------ Secciones ------------------------------ */
    case 'section/insert': {
      const parsed = sectionSchema.safeParse(command.section);
      if (!parsed.success) fail('INVALID_VALUE', `Sección inválida: ${firstIssue(parsed)}`);
      const section = parsed.data;
      for (const row of section.rows) {
        for (const column of row.columns) assertBlocksProps(column.blocks, registry);
      }
      assertIdsFree(document, listNodeIds(section));
      if (document.sections.length >= MAX_SECTIONS) {
        fail('LIMIT', `No se pueden superar ${MAX_SECTIONS} secciones`);
      }
      const index = command.index ?? document.sections.length;
      assertIndex(index, document.sections.length, 'section/insert');
      const sections = [...document.sections];
      sections.splice(index, 0, section);
      return { ...document, sections };
    }
    case 'section/remove': {
      const index = document.sections.findIndex((section) => section.id === command.sectionId);
      if (index === -1) fail('NOT_FOUND', `Sección no encontrada: "${command.sectionId}"`);
      const sections = document.sections.filter((_, i) => i !== index);
      return { ...document, sections };
    }
    case 'section/move': {
      const fromIndex = document.sections.findIndex((section) => section.id === command.sectionId);
      if (fromIndex === -1) fail('NOT_FOUND', `Sección no encontrada: "${command.sectionId}"`);
      assertIndex(command.toIndex, document.sections.length - 1, 'section/move');
      if (fromIndex === command.toIndex) return document;
      const sections = [...document.sections];
      const [section] = sections.splice(fromIndex, 1);
      if (!section) fail('NOT_FOUND', `Sección no encontrada: "${command.sectionId}"`);
      sections.splice(command.toIndex, 0, section);
      return { ...document, sections };
    }
    case 'section/update': {
      const settings =
        command.settings === null
          ? null
          : parseWith(sectionSettingsSchema, command.settings, 'Ajustes de sección inválidos');
      return updateSectionById(document, command.sectionId, (section) => {
        const { settings: _old, ...rest } = section;
        return settings ? { ...rest, settings } : rest;
      });
    }

    /* -------------------------------- Filas -------------------------------- */
    case 'row/insert': {
      const parsed = rowSchema.safeParse(command.row);
      if (!parsed.success) fail('INVALID_VALUE', `Fila inválida: ${firstIssue(parsed)}`);
      const row = parsed.data;
      for (const column of row.columns) assertBlocksProps(column.blocks, registry);
      const section = document.sections.find((item) => item.id === command.sectionId);
      if (!section) fail('NOT_FOUND', `Sección no encontrada: "${command.sectionId}"`);
      assertIdsFree(document, listNodeIds(row));
      if (section.rows.length >= MAX_ROWS_PER_SECTION) {
        fail('LIMIT', `No se pueden superar ${MAX_ROWS_PER_SECTION} filas por sección`);
      }
      const index = command.index ?? section.rows.length;
      assertIndex(index, section.rows.length, 'row/insert');
      return insertRowIntoSection(document, section.id, index, row);
    }
    case 'row/remove': {
      const loc = findRow(document, command.rowId);
      if (!loc) fail('NOT_FOUND', `Fila no encontrada: "${command.rowId}"`);
      return mapSections(document, (section, sectionIndex) => {
        if (sectionIndex !== loc.sectionIndex) return section;
        return { ...section, rows: section.rows.filter((_, i) => i !== loc.rowIndex) };
      });
    }
    case 'row/move': {
      const loc = findRow(document, command.rowId);
      if (!loc) fail('NOT_FOUND', `Fila no encontrada: "${command.rowId}"`);
      const without = mapSections(document, (section, sectionIndex) => {
        if (sectionIndex !== loc.sectionIndex) return section;
        return { ...section, rows: section.rows.filter((_, i) => i !== loc.rowIndex) };
      });
      const destinationId = command.toSectionId ?? loc.section.id;
      const destination = without.sections.find((section) => section.id === destinationId);
      if (!destination) fail('NOT_FOUND', `Sección destino no encontrada: "${destinationId}"`);
      assertIndex(command.toIndex, destination.rows.length, 'row/move');
      return insertRowIntoSection(without, destination.id, command.toIndex, loc.row);
    }
    case 'row/update': {
      const settings =
        command.settings === null
          ? null
          : parseWith(rowSettingsSchema, command.settings, 'Ajustes de fila inválidos');
      return updateRowById(document, command.rowId, (row) => {
        const { settings: _old, ...rest } = row;
        return settings ? { ...rest, settings } : rest;
      });
    }
    case 'row/set-spans': {
      const loc = findRow(document, command.rowId);
      if (!loc) fail('NOT_FOUND', `Fila no encontrada: "${command.rowId}"`);
      if (command.spans.length === 0) {
        fail('INVALID_VALUE', 'row/set-spans requiere al menos una columna');
      }
      const updates = new Map<string, number>();
      for (const item of command.spans) {
        if (
          !Number.isInteger(item.span) ||
          item.span < 1 ||
          item.span > GRID_COLUMNS
        ) {
          fail(
            'INVALID_VALUE',
            `span inválido para "${item.columnId}": ${String(item.span)} (1..${GRID_COLUMNS})`,
          );
        }
        if (updates.has(item.columnId)) {
          fail('INVALID_VALUE', `Columna duplicada en spans: "${item.columnId}"`);
        }
        if (!loc.row.columns.some((column) => column.id === item.columnId)) {
          fail('NOT_FOUND', `Columna no encontrada en la fila: "${item.columnId}"`);
        }
        updates.set(item.columnId, item.span);
      }
      const nextColumns = loc.row.columns.map((column) => {
        const span = updates.get(column.id);
        return span === undefined ? column : { ...column, span };
      });
      const totalSpan = nextColumns.reduce((sum, column) => sum + column.span, 0);
      if (totalSpan > GRID_COLUMNS) {
        fail(
          'ROW_CAPACITY',
          `La fila sumaría ${totalSpan} de ${GRID_COLUMNS} columnas de ancho`,
        );
      }
      return updateRowById(document, loc.row.id, (row) => ({ ...row, columns: nextColumns }));
    }

    /* ------------------------------ Columnas ------------------------------- */
    case 'column/insert': {
      const parsed = columnSchema.safeParse(command.column);
      if (!parsed.success) {
        fail('INVALID_VALUE', `Columna inválida: ${firstIssue(parsed)}`);
      }
      const column = parsed.data;
      assertBlocksProps(column.blocks, registry);
      const loc = findRow(document, command.rowId);
      if (!loc) fail('NOT_FOUND', `Fila no encontrada: "${command.rowId}"`);
      assertIdsFree(document, listNodeIds(column));
      if (loc.row.columns.length >= GRID_COLUMNS) {
        fail('ROW_CAPACITY', `Una fila no puede tener más de ${GRID_COLUMNS} columnas`);
      }
      const totalSpan = loc.row.columns.reduce((sum, item) => sum + item.span, 0);
      if (totalSpan + column.span > GRID_COLUMNS) {
        fail(
          'ROW_CAPACITY',
          `La fila sumaría ${totalSpan + column.span} de ${GRID_COLUMNS} columnas de ancho`,
        );
      }
      const index = command.index ?? loc.row.columns.length;
      assertIndex(index, loc.row.columns.length, 'column/insert');
      return insertColumnIntoRow(document, loc.row.id, index, column);
    }
    case 'column/remove': {
      const loc = findColumn(document, command.columnId);
      if (!loc) fail('NOT_FOUND', `Columna no encontrada: "${command.columnId}"`);
      if (loc.row.columns.length === 1) {
        fail('LAST_COLUMN', 'No se puede quitar la última columna de una fila; quita la fila');
      }
      return updateRowById(document, loc.row.id, (row) => ({
        ...row,
        columns: row.columns.filter((_, i) => i !== loc.columnIndex),
      }));
    }
    case 'column/move': {
      const loc = findColumn(document, command.columnId);
      if (!loc) fail('NOT_FOUND', `Columna no encontrada: "${command.columnId}"`);
      const without = updateRowById(document, loc.row.id, (row) => ({
        ...row,
        columns: row.columns.filter((_, i) => i !== loc.columnIndex),
      }));
      const destinationId = command.toRowId ?? loc.row.id;
      const destination = findRow(without, destinationId);
      if (!destination) fail('NOT_FOUND', `Fila destino no encontrada: "${destinationId}"`);
      if (destination.row.columns.length + 1 > GRID_COLUMNS) {
        fail('ROW_CAPACITY', `Una fila no puede tener más de ${GRID_COLUMNS} columnas`);
      }
      const totalSpan = destination.row.columns.reduce((sum, item) => sum + item.span, 0);
      if (totalSpan + loc.column.span > GRID_COLUMNS) {
        fail(
          'ROW_CAPACITY',
          `La fila destino sumaría ${totalSpan + loc.column.span} de ${GRID_COLUMNS} columnas de ancho`,
        );
      }
      assertIndex(command.toIndex, destination.row.columns.length, 'column/move');
      return insertColumnIntoRow(without, destination.row.id, command.toIndex, loc.column);
    }
    case 'column/update': {
      const loc = findColumn(document, command.columnId);
      if (!loc) fail('NOT_FOUND', `Columna no encontrada: "${command.columnId}"`);
      const span = command.span ?? loc.column.span;
      if (!Number.isInteger(span) || span < 1 || span > GRID_COLUMNS) {
        fail('INVALID_VALUE', `span inválido: ${String(span)} (debe ser entero entre 1 y ${GRID_COLUMNS})`);
      }
      const totalSpan = loc.row.columns.reduce(
        (sum, column) => sum + (column.id === loc.column.id ? span : column.span),
        0,
      );
      if (totalSpan > GRID_COLUMNS) {
        fail('ROW_CAPACITY', `La fila sumaría ${totalSpan} de ${GRID_COLUMNS} columnas de ancho`);
      }
      const parsedSettings =
        command.settings === undefined
          ? undefined
          : command.settings === null
            ? null
            : parseWith(columnSettingsSchema, command.settings, 'Ajustes de columna inválidos');
      const nextSettings =
        command.settings === undefined ? loc.column.settings : parsedSettings;
      return updateColumnById(document, loc.column.id, (column) => {
        const { settings: _old, ...rest } = column;
        const next: Column = { ...rest, span };
        if (nextSettings) next.settings = nextSettings;
        return next;
      });
    }

    /* ------------------------------- Bloques ------------------------------- */
    case 'block/insert': {
      const parsed = blockSchema.safeParse(command.block);
      if (!parsed.success) fail('INVALID_VALUE', `Bloque inválido: ${firstIssue(parsed)}`);
      const block = parsed.data;
      assertBlockProps(block, registry);
      const loc = findColumn(document, command.columnId);
      if (!loc) fail('NOT_FOUND', `Columna no encontrada: "${command.columnId}"`);
      assertIdsFree(document, listNodeIds(block));
      if (loc.column.blocks.length >= MAX_BLOCKS_PER_COLUMN) {
        fail('LIMIT', `No se pueden superar ${MAX_BLOCKS_PER_COLUMN} bloques por columna`);
      }
      const index = command.index ?? loc.column.blocks.length;
      assertIndex(index, loc.column.blocks.length, 'block/insert');
      return insertBlockIntoColumn(document, loc.column.id, index, block);
    }
    case 'block/remove': {
      const loc = findBlock(document, command.blockId);
      if (!loc) fail('NOT_FOUND', `Bloque no encontrado: "${command.blockId}"`);
      return updateColumnById(document, loc.column.id, (column) => ({
        ...column,
        blocks: column.blocks.filter((_, i) => i !== loc.blockIndex),
      }));
    }
    case 'block/move': {
      const loc = findBlock(document, command.blockId);
      if (!loc) fail('NOT_FOUND', `Bloque no encontrado: "${command.blockId}"`);
      const without = updateColumnById(document, loc.column.id, (column) => ({
        ...column,
        blocks: column.blocks.filter((_, i) => i !== loc.blockIndex),
      }));
      const destination = findColumn(without, command.toColumnId);
      if (!destination) {
        fail('NOT_FOUND', `Columna destino no encontrada: "${command.toColumnId}"`);
      }
      assertIndex(command.toIndex, destination.column.blocks.length, 'block/move');
      return insertBlockIntoColumn(without, destination.column.id, command.toIndex, loc.block);
    }
    case 'block/duplicate': {
      const loc = findBlock(document, command.blockId);
      if (!loc) fail('NOT_FOUND', `Bloque no encontrado: "${command.blockId}"`);
      const copy: Block = { ...structuredClone(loc.block), id: command.newId };
      const parsed = blockSchema.safeParse(copy);
      if (!parsed.success) fail('INVALID_VALUE', `Bloque inválido: ${firstIssue(parsed)}`);
      assertBlockProps(parsed.data, registry);
      assertIdsFree(document, listNodeIds(parsed.data));
      const destinationId = command.toColumnId ?? loc.column.id;
      const destination = findColumn(document, destinationId);
      if (!destination) {
        fail('NOT_FOUND', `Columna destino no encontrada: "${destinationId}"`);
      }
      if (destination.column.blocks.length >= MAX_BLOCKS_PER_COLUMN) {
        fail('LIMIT', `No se pueden superar ${MAX_BLOCKS_PER_COLUMN} bloques por columna`);
      }
      const defaultIndex =
        destination.column.id === loc.column.id ? loc.blockIndex + 1 : destination.column.blocks.length;
      const index = command.toIndex ?? defaultIndex;
      assertIndex(index, destination.column.blocks.length, 'block/duplicate');
      return insertBlockIntoColumn(document, destination.column.id, index, parsed.data);
    }
    case 'block/update': {
      const loc = findBlock(document, command.blockId);
      if (!loc) fail('NOT_FOUND', `Bloque no encontrado: "${command.blockId}"`);
      if (command.props === undefined && command.meta === undefined) return document;

      let meta: BlockMeta | undefined;
      if (command.meta === null) {
        meta = undefined;
      } else if (command.meta !== undefined) {
        const parsedMeta = blockMetaSchema.safeParse(command.meta);
        if (!parsedMeta.success) {
          fail('INVALID_VALUE', `Meta inválida: ${firstIssue(parsedMeta)}`);
        }
        meta = parsedMeta.data;
      } else {
        meta = loc.block.meta;
      }

      const props =
        command.props === undefined ? loc.block.props : { ...loc.block.props, ...command.props };
      if (command.props !== undefined) {
        assertBlockProps({ ...loc.block, props }, registry);
      }

      const updated: Block = { ...loc.block, props };
      if (meta) updated.meta = meta;
      else delete updated.meta;

      return updateBlockById(document, loc.block.id, () => updated);
    }
    default: {
      const neverCommand: never = command;
      return fail('INVALID_VALUE', `Comando no soportado: ${JSON.stringify(neverCommand)}`);
    }
  }
}
