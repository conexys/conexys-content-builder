import { describe, expect, it } from 'vitest';
import { Editor, createSection } from '@conexys/content-builder-core';
import {
  computeDropIndex,
  deleteSelection,
  duplicateSelection,
  equalColumnSpans,
  getClientPoint,
  getSelectionInfo,
  moveSelection,
  pixelsToGridDelta,
  resizeAdjacentSpans,
  targetColumnId,
} from '../src/helpers';
import { makeDocument } from './fixtures';

function info(document: ReturnType<typeof makeDocument>, selection: Parameters<typeof getSelectionInfo>[1]) {
  const result = getSelectionInfo(document, selection);
  if (!result) throw new Error('sin info de selección');
  return result;
}

describe('helpers de selección y acciones', () => {
  it('describe bloques, columnas, filas y secciones', () => {
    const doc = makeDocument();

    const text = info(doc, { id: 'b-text', kind: 'block' });
    expect(text).toMatchObject({
      kind: 'block',
      id: 'b-text',
      blockType: 'text',
      index: 0,
      count: 2,
      canMoveUp: false,
      canMoveDown: true,
      canDelete: true,
      canDuplicate: true,
      columnId: 'c1',
      rowId: 'r1',
      sectionId: 's1',
    });
    expect(text.block?.id).toBe('b-text');

    const heading = info(doc, { id: 'b-heading', kind: 'block' });
    expect(heading.canMoveUp).toBe(true);
    expect(heading.canMoveDown).toBe(false);

    const column = info(doc, { id: 'c1', kind: 'column' });
    expect(column).toMatchObject({
      kind: 'column',
      index: 0,
      count: 2,
      canMoveUp: false,
      canMoveDown: true,
      canDelete: true,
      canDuplicate: false,
      rowId: 'r1',
    });

    const row = info(doc, { id: 'r1', kind: 'row' });
    expect(row).toMatchObject({
      kind: 'row',
      index: 0,
      count: 1,
      canMoveUp: false,
      canMoveDown: false,
      canDelete: true,
      canDuplicate: false,
      sectionId: 's1',
    });

    const section = info(doc, { id: 's1', kind: 'section' });
    expect(section).toMatchObject({
      kind: 'section',
      index: 0,
      count: 1,
      canMoveUp: false,
      canMoveDown: false,
      canDelete: true,
      canDuplicate: false,
    });

    expect(getSelectionInfo(doc, null)).toBeNull();
    expect(getSelectionInfo(doc, { id: 'nope', kind: 'block' })).toBeNull();
    expect(getSelectionInfo(doc, { id: 'nope', kind: 'column' })).toBeNull();
    expect(getSelectionInfo(doc, { id: 'nope', kind: 'row' })).toBeNull();
    expect(getSelectionInfo(doc, { id: 'nope', kind: 'section' })).toBeNull();
  });

  it('calcula la columna destino según la selección', () => {
    const doc = makeDocument();
    expect(targetColumnId(doc, null)).toBe('c1');
    expect(targetColumnId(doc, { id: 'b-image', kind: 'block' })).toBe('c2');
    expect(targetColumnId(doc, { id: 'c2', kind: 'column' })).toBe('c2');
    expect(targetColumnId(doc, { id: 'r1', kind: 'row' })).toBe('c1');
    expect(targetColumnId(doc, { id: 's1', kind: 'section' })).toBe('c1');
    expect(targetColumnId(doc, { id: 'nope', kind: 'section' })).toBe('c1');
  });

  it('mueve la selección dentro de su contenedor', () => {
    const editor = new Editor(makeDocument());
    const heading = info(editor.document, { id: 'b-heading', kind: 'block' });
    expect(moveSelection(editor, heading, -1)).toBe(true);
    expect(
      editor.document.sections[0]!.rows[0]!.columns[0]!.blocks.map((block) => block.id),
    ).toEqual(['b-heading', 'b-text']);

    const text = info(editor.document, { id: 'b-text', kind: 'block' });
    expect(moveSelection(editor, text, 1)).toBe(false);

    const firstColumn = info(editor.document, { id: 'c1', kind: 'column' });
    expect(moveSelection(editor, firstColumn, -1)).toBe(false);
    const secondColumn = info(editor.document, { id: 'c2', kind: 'column' });
    expect(moveSelection(editor, secondColumn, -1)).toBe(true);
    expect(editor.document.sections[0]!.rows[0]!.columns.map((column) => column.id)).toEqual([
      'c2',
      'c1',
    ]);

    editor.dispatch({
      type: 'section/insert',
      section: createSection({ id: 's2', rows: [] }),
    });
    const firstSection = info(editor.document, { id: 's1', kind: 'section' });
    expect(moveSelection(editor, firstSection, 1)).toBe(true);
    expect(editor.document.sections.map((section) => section.id)).toEqual(['s2', 's1']);

    const row = info(editor.document, { id: 'r1', kind: 'row' });
    expect(moveSelection(editor, row, 1)).toBe(false);
  });

  it('elimina el nodo seleccionado y bloquea la última columna', () => {
    const editor = new Editor(makeDocument());
    expect(deleteSelection(editor, info(editor.document, { id: 'b-text', kind: 'block' }))).toBe(
      true,
    );
    expect(
      editor.document.sections[0]!.rows[0]!.columns[0]!.blocks.map((block) => block.id),
    ).toEqual(['b-heading']);

    expect(deleteSelection(editor, info(editor.document, { id: 'c2', kind: 'column' }))).toBe(true);
    expect(editor.document.sections[0]!.rows[0]!.columns.map((column) => column.id)).toEqual([
      'c1',
    ]);
    expect(deleteSelection(editor, info(editor.document, { id: 'c1', kind: 'column' }))).toBe(
      false,
    );

    expect(deleteSelection(editor, info(editor.document, { id: 'r1', kind: 'row' }))).toBe(true);
    expect(editor.document.sections[0]!.rows).toEqual([]);
    expect(deleteSelection(editor, info(editor.document, { id: 's1', kind: 'section' }))).toBe(
      true,
    );
    expect(editor.document.sections).toEqual([]);
  });

  it('duplica bloques con un ID nuevo y conserva su contenido', () => {
    let counter = 0;
    const editor = new Editor(makeDocument(), { idFactory: () => `nuevo-${++counter}` });
    const newId = duplicateSelection(editor, info(editor.document, { id: 'b-text', kind: 'block' }));
    expect(newId).toBe('nuevo-1');
    const blocks = editor.document.sections[0]!.rows[0]!.columns[0]!.blocks;
    expect(blocks.map((block) => block.id)).toEqual(['b-text', 'nuevo-1', 'b-heading']);
    expect(blocks[1]?.props['html']).toBe('<p>Hola <strong>mundo</strong></p>');

    expect(duplicateSelection(editor, info(editor.document, { id: 'r1', kind: 'row' }))).toBeNull();
  });
});

describe('helpers de geometría', () => {
  it('computeDropIndex calcula el índice en vertical y horizontal', () => {
    const rects = [
      { top: 0, left: 0, width: 100, height: 100 },
      { top: 100, left: 100, width: 100, height: 100 },
    ];
    expect(computeDropIndex(rects, { x: 0, y: 40 }, 'y')).toBe(0);
    expect(computeDropIndex(rects, { x: 0, y: 60 }, 'y')).toBe(1);
    expect(computeDropIndex(rects, { x: 0, y: 160 }, 'y')).toBe(2);
    expect(computeDropIndex(rects, { x: 140, y: 0 }, 'x')).toBe(1);
    expect(computeDropIndex(rects, { x: 240, y: 0 }, 'x')).toBe(2);
  });

  it('pixelsToGridDelta y resizeAdjacentSpans respetan límites', () => {
    expect(pixelsToGridDelta(0, 600)).toBe(0);
    expect(pixelsToGridDelta(50, 600)).toBe(1);
    expect(pixelsToGridDelta(-50, 600)).toBe(-1);
    expect(pixelsToGridDelta(100, 0)).toBe(0);

    expect(resizeAdjacentSpans(6, 6, 2)).toEqual({ current: 8, next: 4 });
    expect(resizeAdjacentSpans(6, 6, -2)).toEqual({ current: 4, next: 8 });
    expect(resizeAdjacentSpans(6, 6, 20)).toEqual({ current: 11, next: 1 });
    expect(resizeAdjacentSpans(6, 6, -20)).toEqual({ current: 1, next: 11 });
    expect(resizeAdjacentSpans(6, 6, 0)).toBeNull();
    expect(resizeAdjacentSpans(1, 1, 1)).toBeNull();
  });

  it('getClientPoint lee mouse, touch y changedTouches', () => {
    expect(getClientPoint(null)).toBeNull();
    expect(getClientPoint(new Event('x'))).toBeNull();

    const mouse = new MouseEvent('pointerdown', { clientX: 10, clientY: 20 });
    expect(getClientPoint(mouse)).toEqual({ x: 10, y: 20 });

    const touchEvent = new Event('touchstart');
    Object.defineProperty(touchEvent, 'touches', { value: [{ clientX: 3, clientY: 4 }] });
    expect(getClientPoint(touchEvent)).toEqual({ x: 3, y: 4 });

    const changedEvent = new Event('touchend');
    Object.defineProperty(changedEvent, 'touches', { value: [] });
    Object.defineProperty(changedEvent, 'changedTouches', {
      value: [{ clientX: 5, clientY: 6 }],
    });
    expect(getClientPoint(changedEvent)).toEqual({ x: 5, y: 6 });

    const badTouchEvent = new Event('touchstart');
    Object.defineProperty(badTouchEvent, 'touches', { value: [{}] });
    expect(getClientPoint(badTouchEvent)).toBeNull();
  });
});

describe('equalColumnSpans', () => {
  it('reparte 12 columnas de forma equitativa con resto en las primeras', () => {
    expect(equalColumnSpans(1)).toEqual([12]);
    expect(equalColumnSpans(2)).toEqual([6, 6]);
    expect(equalColumnSpans(3)).toEqual([4, 4, 4]);
    expect(equalColumnSpans(5)).toEqual([3, 3, 2, 2, 2]);
    expect(equalColumnSpans(6)).toEqual([2, 2, 2, 2, 2, 2]);
    expect(equalColumnSpans(12)).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
    for (let count = 1; count <= 12; count += 1) {
      const spans = equalColumnSpans(count);
      expect(spans).toHaveLength(count);
      expect(spans.reduce((sum, span) => sum + span, 0)).toBe(12);
      expect(spans.every((span) => span >= 1)).toBe(true);
    }
  });

  it('rechaza cantidades fuera de rango o no enteras', () => {
    expect(() => equalColumnSpans(0)).toThrow(RangeError);
    expect(() => equalColumnSpans(13)).toThrow(RangeError);
    expect(() => equalColumnSpans(2.5)).toThrow(RangeError);
  });
});
