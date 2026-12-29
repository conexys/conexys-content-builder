import type { Block, Column, Document, Row, Section } from '@conexys/content-builder-schema';

export interface RowLocation {
  section: Section;
  sectionIndex: number;
  row: Row;
  rowIndex: number;
}

export interface ColumnLocation extends RowLocation {
  column: Column;
  columnIndex: number;
}

export interface BlockLocation extends ColumnLocation {
  block: Block;
  blockIndex: number;
}

export function findRow(document: Document, rowId: string): RowLocation | undefined {
  for (const [sectionIndex, section] of document.sections.entries()) {
    for (const [rowIndex, row] of section.rows.entries()) {
      if (row.id === rowId) return { section, sectionIndex, row, rowIndex };
    }
  }
  return undefined;
}

export function findColumn(document: Document, columnId: string): ColumnLocation | undefined {
  for (const [sectionIndex, section] of document.sections.entries()) {
    for (const [rowIndex, row] of section.rows.entries()) {
      for (const [columnIndex, column] of row.columns.entries()) {
        if (column.id === columnId) {
          return { section, sectionIndex, row, rowIndex, column, columnIndex };
        }
      }
    }
  }
  return undefined;
}

export function findBlock(document: Document, blockId: string): BlockLocation | undefined {
  for (const [sectionIndex, section] of document.sections.entries()) {
    for (const [rowIndex, row] of section.rows.entries()) {
      for (const [columnIndex, column] of row.columns.entries()) {
        for (const [blockIndex, block] of column.blocks.entries()) {
          if (block.id === blockId) {
            return {
              section,
              sectionIndex,
              row,
              rowIndex,
              column,
              columnIndex,
              block,
              blockIndex,
            };
          }
        }
      }
    }
  }
  return undefined;
}

/** IDs de todos los nodos de un documento (incluido el propio documento). */
export function collectDocumentIds(document: Document): Set<string> {
  const ids = new Set<string>([document.id]);
  for (const section of document.sections) {
    ids.add(section.id);
    for (const row of section.rows) {
      ids.add(row.id);
      for (const column of row.columns) {
        ids.add(column.id);
        for (const block of column.blocks) ids.add(block.id);
      }
    }
  }
  return ids;
}

/** IDs contenidos en un subárbol, en orden de lectura (puede incluir repetidos). */
export function listNodeIds(node: Section | Row | Column | Block): string[] {
  const ids: string[] = [];
  if ('blocks' in node) {
    ids.push(node.id);
    for (const block of node.blocks) ids.push(block.id);
  } else if ('columns' in node) {
    ids.push(node.id);
    for (const column of node.columns) {
      ids.push(column.id);
      for (const block of column.blocks) ids.push(block.id);
    }
  } else if ('rows' in node) {
    ids.push(node.id);
    for (const row of node.rows) {
      ids.push(row.id);
      for (const column of row.columns) {
        ids.push(column.id);
        for (const block of column.blocks) ids.push(block.id);
      }
    }
  } else {
    ids.push(node.id);
  }
  return ids;
}

/** IDs contenidos en un subárbol (el nodo raíz incluido). */
export function collectNodeIds(node: Section | Row | Column | Block): Set<string> {
  return new Set(listNodeIds(node));
}

/** Todos los bloques del documento en orden de lectura. */
export function listBlocks(document: Document): Block[] {
  const blocks: Block[] = [];
  for (const section of document.sections) {
    for (const row of section.rows) {
      for (const column of row.columns) {
        blocks.push(...column.blocks);
      }
    }
  }
  return blocks;
}
