import type { Block, Document } from '@conexys/content-builder-schema';
import { findBlock, findColumn, findRow } from '@conexys/content-builder-core';
import type { Editor } from '@conexys/content-builder-core';
import type { DomSelection } from '@conexys/content-builder-dom';

export interface SelectionInfo {
  kind: DomSelection['kind'];
  id: string;
  blockType?: string;
  index: number;
  count: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
  canDelete: boolean;
  canDuplicate: boolean;
  sectionId?: string;
  rowId?: string;
  columnId?: string;
  block?: Block;
}

/** Información de la selección actual para toolbar, atajos y acciones. */
export function getSelectionInfo(
  document: Document,
  selection: DomSelection | null,
): SelectionInfo | null {
  if (!selection) return null;

  if (selection.kind === 'block') {
    const loc = findBlock(document, selection.id);
    if (!loc) return null;
    const count = loc.column.blocks.length;
    return {
      kind: 'block',
      id: loc.block.id,
      blockType: loc.block.type,
      index: loc.blockIndex,
      count,
      canMoveUp: loc.blockIndex > 0,
      canMoveDown: loc.blockIndex < count - 1,
      canDelete: true,
      canDuplicate: true,
      sectionId: loc.section.id,
      rowId: loc.row.id,
      columnId: loc.column.id,
      block: loc.block,
    };
  }

  if (selection.kind === 'column') {
    const loc = findColumn(document, selection.id);
    if (!loc) return null;
    const count = loc.row.columns.length;
    return {
      kind: 'column',
      id: loc.column.id,
      index: loc.columnIndex,
      count,
      canMoveUp: loc.columnIndex > 0,
      canMoveDown: loc.columnIndex < count - 1,
      canDelete: count > 1,
      canDuplicate: false,
      sectionId: loc.section.id,
      rowId: loc.row.id,
      columnId: loc.column.id,
    };
  }

  if (selection.kind === 'row') {
    const loc = findRow(document, selection.id);
    if (!loc) return null;
    const count = loc.section.rows.length;
    return {
      kind: 'row',
      id: loc.row.id,
      index: loc.rowIndex,
      count,
      canMoveUp: loc.rowIndex > 0,
      canMoveDown: loc.rowIndex < count - 1,
      canDelete: true,
      canDuplicate: false,
      sectionId: loc.section.id,
      rowId: loc.row.id,
    };
  }

  const sectionIndex = document.sections.findIndex((section) => section.id === selection.id);
  if (sectionIndex === -1) return null;
  const count = document.sections.length;
  return {
    kind: 'section',
    id: selection.id,
    index: sectionIndex,
    count,
    canMoveUp: sectionIndex > 0,
    canMoveDown: sectionIndex < count - 1,
    canDelete: true,
    canDuplicate: false,
    sectionId: selection.id,
  };
}

function firstColumnId(document: Document): string | null {
  for (const section of document.sections) {
    for (const row of section.rows) {
      const column = row.columns[0];
      if (column) return column.id;
    }
  }
  return null;
}

/** Columna donde insertar un bloque nuevo según la selección. */
export function targetColumnId(
  document: Document,
  selection: DomSelection | null,
): string | null {
  if (selection) {
    if (selection.kind === 'column') {
      return findColumn(document, selection.id)?.column.id ?? firstColumnId(document);
    }
    if (selection.kind === 'block') {
      return findBlock(document, selection.id)?.column.id ?? firstColumnId(document);
    }
    if (selection.kind === 'row') {
      return findRow(document, selection.id)?.row.columns[0]?.id ?? firstColumnId(document);
    }
    if (selection.kind === 'section') {
      const section = document.sections.find((item) => item.id === selection.id);
      return section?.rows[0]?.columns[0]?.id ?? firstColumnId(document);
    }
  }
  return firstColumnId(document);
}

/** Mueve el nodo seleccionado una posición arriba (-1) o abajo (+1). */
export function moveSelection(editor: Editor, info: SelectionInfo, direction: -1 | 1): boolean {
  if (direction === -1 && !info.canMoveUp) return false;
  if (direction === 1 && !info.canMoveDown) return false;
  const toIndex = info.index + direction;

  if (info.kind === 'block') {
    if (!info.columnId) return false;
    editor.dispatch({
      type: 'block/move',
      blockId: info.id,
      toColumnId: info.columnId,
      toIndex,
    });
    return true;
  }
  if (info.kind === 'column') {
    if (!info.rowId) return false;
    editor.dispatch({
      type: 'column/move',
      columnId: info.id,
      toRowId: info.rowId,
      toIndex,
    });
    return true;
  }
  if (info.kind === 'row') {
    if (!info.sectionId) return false;
    editor.dispatch({
      type: 'row/move',
      rowId: info.id,
      toSectionId: info.sectionId,
      toIndex,
    });
    return true;
  }
  editor.dispatch({ type: 'section/move', sectionId: info.id, toIndex });
  return true;
}

/** Elimina el nodo seleccionado. */
export function deleteSelection(editor: Editor, info: SelectionInfo): boolean {
  if (!info.canDelete) return false;
  if (info.kind === 'block') {
    editor.dispatch({ type: 'block/remove', blockId: info.id });
    return true;
  }
  if (info.kind === 'column') {
    editor.dispatch({ type: 'column/remove', columnId: info.id });
    return true;
  }
  if (info.kind === 'row') {
    editor.dispatch({ type: 'row/remove', rowId: info.id });
    return true;
  }
  editor.dispatch({ type: 'section/remove', sectionId: info.id });
  return true;
}

/** Duplica un bloque (solo bloques) y devuelve el ID nuevo. */
export function duplicateSelection(editor: Editor, info: SelectionInfo): string | null {
  if (info.kind !== 'block' || !info.canDuplicate) return null;
  const newId = editor.createId();
  editor.dispatch({ type: 'block/duplicate', blockId: info.id, newId });
  return newId;
}

/**
 * Reparte la rejilla de 12 en `count` columnas lo más iguales posible.
 * Las primeras columnas reciben el resto (p. ej. 5 → 3,3,2,2,2).
 */
export function equalColumnSpans(count: number): number[] {
  if (!Number.isInteger(count) || count < 1 || count > 12) {
    throw new RangeError('El número de columnas debe ser un entero entre 1 y 12');
  }
  const base = Math.floor(12 / count);
  const remainder = 12 % count;
  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

/**
 * Navegación con flechas entre nodos hermanos (Arriba/Abajo) y padre/hijo
 * (Izquierda/Derecha). Devuelve `null` si no hay movimiento posible.
 */
export function keyboardSelection(
  document: Document,
  selection: DomSelection | null,
  key: string,
): DomSelection | null {
  if (!selection) {
    const first = document.sections[0];
    const last = document.sections[document.sections.length - 1];
    if (!first || !last) return null;
    if (key === 'ArrowDown' || key === 'ArrowRight') {
      return { id: first.id, kind: 'section' };
    }
    if (key === 'ArrowUp' || key === 'ArrowLeft') {
      return { id: last.id, kind: 'section' };
    }
    return null;
  }
  const info = getSelectionInfo(document, selection);
  if (!info) return null;

  if (key === 'ArrowDown' || key === 'ArrowUp') {
    const nextIndex = info.index + (key === 'ArrowDown' ? 1 : -1);
    if (nextIndex < 0 || nextIndex >= info.count) return null;
    if (selection.kind === 'section') {
      const next = document.sections[nextIndex];
      return next ? { id: next.id, kind: 'section' } : null;
    }
    if (selection.kind === 'row' && info.sectionId) {
      const section = document.sections.find((item) => item.id === info.sectionId);
      const next = section?.rows[nextIndex];
      return next ? { id: next.id, kind: 'row' } : null;
    }
    if (selection.kind === 'column' && info.rowId) {
      const loc = findRow(document, info.rowId);
      const next = loc?.row.columns[nextIndex];
      return next ? { id: next.id, kind: 'column' } : null;
    }
    if (selection.kind === 'block' && info.columnId) {
      const loc = findColumn(document, info.columnId);
      const next = loc?.column.blocks[nextIndex];
      return next ? { id: next.id, kind: 'block', blockType: next.type } : null;
    }
    return null;
  }

  if (key === 'ArrowLeft') {
    if (selection.kind === 'block' && info.columnId) return { id: info.columnId, kind: 'column' };
    if (selection.kind === 'column' && info.rowId) return { id: info.rowId, kind: 'row' };
    if (selection.kind === 'row' && info.sectionId) return { id: info.sectionId, kind: 'section' };
    return null;
  }

  if (key === 'ArrowRight') {
    if (selection.kind === 'section') {
      const section = document.sections.find((item) => item.id === selection.id);
      const row = section?.rows[0];
      return row ? { id: row.id, kind: 'row' } : null;
    }
    if (selection.kind === 'row') {
      const loc = findRow(document, selection.id);
      const column = loc?.row.columns[0];
      return column ? { id: column.id, kind: 'column' } : null;
    }
    if (selection.kind === 'column') {
      const loc = findColumn(document, selection.id);
      const block = loc?.column.blocks[0];
      return block ? { id: block.id, kind: 'block', blockType: block.type } : null;
    }
    return null;
  }
  return null;
}

export interface RectLike {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Índice de inserción según la posición del puntero sobre una lista de rects. */
export function computeDropIndex(
  rects: readonly RectLike[],
  point: { x: number; y: number },
  axis: 'x' | 'y',
): number {
  let index = 0;
  for (const rect of rects) {
    const center = axis === 'y' ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
    const value = axis === 'y' ? point.y : point.x;
    if (value > center) index += 1;
  }
  return index;
}

/** Convierte un desplazamiento en píxeles a unidades de la rejilla de 12. */
export function pixelsToGridDelta(dx: number, rowWidth: number): number {
  if (!Number.isFinite(rowWidth) || rowWidth <= 0) return 0;
  return Math.round((dx / rowWidth) * 12);
}

export interface SpanPair {
  current: number;
  next: number;
}

/**
 * Reparte el ancho combinado de dos columnas contiguas tras arrastrar el
 * resizer `deltaUnits` unidades (mantiene el total y cada columna ≥ 1).
 */
export function resizeAdjacentSpans(
  currentSpan: number,
  nextSpan: number,
  deltaUnits: number,
): SpanPair | null {
  const total = currentSpan + nextSpan;
  if (total < 2) return null;
  const current = Math.min(total - 1, Math.max(1, currentSpan + deltaUnits));
  if (current === currentSpan) return null;
  return { current, next: total - current };
}

export interface Point {
  x: number;
  y: number;
}

/** Extrae coordenadas cliente de un evento de ratón, puntero o toque. */
export function getClientPoint(event: Event | null | undefined): Point | null {
  if (!event) return null;
  const record = event as unknown as Record<string, unknown>;
  const touches = record['touches'] as
    | ArrayLike<{ clientX?: number; clientY?: number }>
    | undefined;
  if (touches && touches.length > 0) {
    const touch = touches[0];
    if (touch && typeof touch.clientX === 'number' && typeof touch.clientY === 'number') {
      return { x: touch.clientX, y: touch.clientY };
    }
  }
  const changed = record['changedTouches'] as
    | ArrayLike<{ clientX?: number; clientY?: number }>
    | undefined;
  if (changed && changed.length > 0) {
    const touch = changed[0];
    if (touch && typeof touch.clientX === 'number' && typeof touch.clientY === 'number') {
      return { x: touch.clientX, y: touch.clientY };
    }
  }
  const clientX = record['clientX'];
  const clientY = record['clientY'];
  if (typeof clientX === 'number' && typeof clientY === 'number') {
    return { x: clientX, y: clientY };
  }
  return null;
}
