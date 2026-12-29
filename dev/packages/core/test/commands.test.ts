import { describe, expect, it } from 'vitest';
import {
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
} from '../src/index.js';
import { CommandError, applyCommand } from '../src/index.js';
import type { Command, CommandErrorCode } from '../src/index.js';
import { sampleDocument } from './helpers.js';

function expectCommandError(fn: () => unknown, code: CommandErrorCode): void {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(CommandError);
    expect((error as CommandError).code).toBe(code);
    return;
  }
  throw new Error(`Se esperaba CommandError con código ${code}`);
}

describe('section/*', () => {
  it('inserta, mueve y elimina secciones sin mutar el documento original', () => {
    const doc = sampleDocument();
    const snapshot = structuredClone(doc);
    const extra = createSection({ id: 's3', rows: [] });

    const inserted = applyCommand(doc, { type: 'section/insert', section: extra });
    expect(inserted.sections.map((section) => section.id)).toEqual(['s1', 's2', 's3']);

    const atIndex = applyCommand(doc, { type: 'section/insert', section: extra, index: 1 });
    expect(atIndex.sections.map((section) => section.id)).toEqual(['s1', 's3', 's2']);

    const moved = applyCommand(inserted, { type: 'section/move', sectionId: 's3', toIndex: 0 });
    expect(moved.sections.map((section) => section.id)).toEqual(['s3', 's1', 's2']);

    const removed = applyCommand(moved, { type: 'section/remove', sectionId: 's1' });
    expect(removed.sections.map((section) => section.id)).toEqual(['s3', 's2']);

    expect(doc).toEqual(snapshot);
  });

  it('section/move al mismo índice es no-op (misma referencia)', () => {
    const doc = sampleDocument();
    expect(applyCommand(doc, { type: 'section/move', sectionId: 's1', toIndex: 0 })).toBe(doc);
  });

  it('valida índices, IDs y nodos', () => {
    const doc = sampleDocument();
    expectCommandError(
      () => applyCommand(doc, { type: 'section/insert', section: createSection({ id: 's3' }), index: 9 }),
      'INVALID_INDEX',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'section/insert', section: createSection({ id: 's1' }) }),
      'INVALID_VALUE',
    );

    const duplicatedInside = {
      id: 's3',
      rows: [
        {
          id: 'r9',
          columns: [
            {
              id: 'c9',
              span: 12,
              blocks: [
                { id: 'same', type: 'text', props: { html: '' } },
                { id: 'same', type: 'text', props: { html: '' } },
              ],
            },
          ],
        },
      ],
    } as unknown as ReturnType<typeof createSection>;
    expectCommandError(
      () => applyCommand(doc, { type: 'section/insert', section: duplicatedInside }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'section/remove', sectionId: 'nope' }),
      'NOT_FOUND',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'section/move', sectionId: 'nope', toIndex: 0 }),
      'NOT_FOUND',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'section/move', sectionId: 's1', toIndex: 5 }),
      'INVALID_INDEX',
    );

    const badSection = structuredClone(createSection({ id: 's3' }));
    const block = badSection.rows[0]!.columns[0]!.blocks[0];
    badSection.rows[0]!.columns[0]!.blocks = [
      { id: 'bad', type: 'text', props: { html: 123 } },
    ];
    expect(block).toBeUndefined();
    expectCommandError(
      () => applyCommand(doc, { type: 'section/insert', section: badSection }),
      'INVALID_VALUE',
    );

    const badStructure = { id: 's3', rows: 'no' } as unknown as ReturnType<typeof createSection>;
    expectCommandError(
      () => applyCommand(doc, { type: 'section/insert', section: badStructure }),
      'INVALID_VALUE',
    );
  });

  it('actualiza y limpia ajustes de sección validándolos', () => {
    const doc = sampleDocument();
    const updated = applyCommand(doc, {
      type: 'section/update',
      sectionId: 's1',
      settings: { label: 'Nueva', maxWidth: 1200 },
    });
    expect(updated.sections[0]?.settings).toEqual({ label: 'Nueva', maxWidth: 1200 });
    expect(doc.sections[0]?.settings?.label).toBe('Hero');

    const cleared = applyCommand(updated, {
      type: 'section/update',
      sectionId: 's1',
      settings: null,
    });
    expect(cleared.sections[0]?.settings).toBeUndefined();

    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'section/update',
          sectionId: 's1',
          settings: { background: 'url(x)' },
        }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'section/update', sectionId: 'nope', settings: null }),
      'NOT_FOUND',
    );
  });

  it('limita a 1000 secciones', () => {
    const sections = Array.from({ length: 1000 }, (_, i) =>
      createSection({ id: `s-${i}`, rows: [] }),
    );
    const doc = createDocument({ id: 'big', sections });
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'section/insert',
          section: createSection({ id: 's-extra', rows: [] }),
        }),
      'LIMIT',
    );
  });
});

describe('row/*', () => {
  it('inserta, elimina y mueve filas dentro y entre secciones', () => {
    const doc = sampleDocument();
    const snapshot = structuredClone(doc);
    const newRow = createRow({ id: 'r9' });
    const inserted = applyCommand(doc, { type: 'row/insert', sectionId: 's1', row: newRow, index: 0 });
    expect(inserted.sections[0]?.rows.map((row) => row.id)).toEqual(['r9', 'r1', 'r2']);
    expect(inserted.sections[0]?.rows[0]?.columns[0]?.id).toBe(newRow.columns[0]?.id);

    const moved = applyCommand(inserted, { type: 'row/move', rowId: 'r1', toIndex: 2 });
    expect(moved.sections[0]?.rows.map((row) => row.id)).toEqual(['r9', 'r2', 'r1']);

    const across = applyCommand(doc, {
      type: 'row/move',
      rowId: 'r1',
      toSectionId: 's2',
      toIndex: 0,
    });
    expect(across.sections[0]?.rows.map((row) => row.id)).toEqual(['r2']);
    expect(across.sections[1]?.rows.map((row) => row.id)).toEqual(['r1', 'r3']);

    const removed = applyCommand(doc, { type: 'row/remove', rowId: 'r2' });
    expect(removed.sections[0]?.rows.map((row) => row.id)).toEqual(['r1']);

    expect(doc).toEqual(snapshot);
  });

  it('valida nodos, IDs, índices y destinos', () => {
    const doc = sampleDocument();
    expectCommandError(
      () => applyCommand(doc, { type: 'row/insert', sectionId: 'nope', row: createRow({ id: 'r9' }) }),
      'NOT_FOUND',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'row/insert', sectionId: 's1', row: structuredClone(doc.sections[0]!.rows[0]!) }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'row/insert', sectionId: 's1', row: createRow({ id: 'r9' }), index: 9 }),
      'INVALID_INDEX',
    );
    expectCommandError(() => applyCommand(doc, { type: 'row/remove', rowId: 'nope' }), 'NOT_FOUND');
    expectCommandError(
      () => applyCommand(doc, { type: 'row/move', rowId: 'r1', toIndex: 9 }),
      'INVALID_INDEX',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'row/move', rowId: 'r1', toSectionId: 'nope', toIndex: 0 }),
      'NOT_FOUND',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'row/move', rowId: 'nope', toIndex: 0 }),
      'NOT_FOUND',
    );

    const badRow = structuredClone(createRow({ id: 'r9' }));
    badRow.columns[0]!.blocks = [{ id: 'bad', type: 'heading', props: { text: 'x', level: 9 } }];
    expectCommandError(
      () => applyCommand(doc, { type: 'row/insert', sectionId: 's1', row: badRow }),
      'INVALID_VALUE',
    );

    const badStructure = { id: 'r9', columns: [] } as unknown as ReturnType<typeof createRow>;
    expectCommandError(
      () => applyCommand(doc, { type: 'row/insert', sectionId: 's1', row: badStructure }),
      'INVALID_VALUE',
    );
  });

  it('actualiza y limpia ajustes de fila', () => {
    const doc = sampleDocument();
    const updated = applyCommand(doc, {
      type: 'row/update',
      rowId: 'r1',
      settings: { gap: 48, stackOnMobile: false },
    });
    expect(updated.sections[0]?.rows[0]?.settings).toEqual({ gap: 48, stackOnMobile: false });

    const cleared = applyCommand(updated, { type: 'row/update', rowId: 'r1', settings: null });
    expect(cleared.sections[0]?.rows[0]?.settings).toBeUndefined();
    expect(doc.sections[0]?.rows[0]?.settings?.gap).toBe(20);

    expectCommandError(
      () => applyCommand(doc, { type: 'row/update', rowId: 'r1', settings: { gap: -1 } }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'row/update', rowId: 'nope', settings: null }),
      'NOT_FOUND',
    );
  });

  it('row/set-spans actualiza varios anchos en un solo comando', () => {
    const doc = sampleDocument();
    const snapshot = structuredClone(doc);
    const updated = applyCommand(doc, {
      type: 'row/set-spans',
      rowId: 'r1',
      spans: [
        { columnId: 'c1', span: 4 },
        { columnId: 'c2', span: 8 },
      ],
    });
    expect(updated.sections[0]?.rows[0]?.columns.map((column) => column.span)).toEqual([4, 8]);
    expect(doc).toEqual(snapshot);

    const partial = applyCommand(doc, {
      type: 'row/set-spans',
      rowId: 'r1',
      spans: [{ columnId: 'c1', span: 5 }],
    });
    expect(partial.sections[0]?.rows[0]?.columns.map((column) => column.span)).toEqual([5, 6]);
  });

  it('row/set-spans valida spans, columnas y capacidad', () => {
    const doc = sampleDocument();
    expectCommandError(
      () => applyCommand(doc, { type: 'row/set-spans', rowId: 'nope', spans: [{ columnId: 'c1', span: 1 }] }),
      'NOT_FOUND',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'row/set-spans', rowId: 'r1', spans: [] }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'row/set-spans',
          rowId: 'r1',
          spans: [{ columnId: 'c1', span: 0 }],
        }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'row/set-spans',
          rowId: 'r1',
          spans: [
            { columnId: 'c1', span: 2 },
            { columnId: 'c1', span: 3 },
          ],
        }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'row/set-spans',
          rowId: 'r1',
          spans: [{ columnId: 'c-otra', span: 2 }],
        }),
      'NOT_FOUND',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'row/set-spans',
          rowId: 'r1',
          spans: [
            { columnId: 'c1', span: 8 },
            { columnId: 'c2', span: 8 },
          ],
        }),
      'ROW_CAPACITY',
    );
  });

  it('limita a 200 filas por sección', () => {
    const rows = Array.from({ length: 200 }, (_, i) =>
      createRow({ id: `r-${i}`, columns: [createColumn({ id: `c-${i}`, span: 12 })] }),
    );
    const doc = createDocument({
      id: 'big',
      sections: [createSection({ id: 's1', rows })],
    });
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'row/insert',
          sectionId: 's1',
          row: createRow({ id: 'r-extra' }),
        }),
      'LIMIT',
    );
  });
});

describe('column/*', () => {
  it('inserta columnas si cabe el ancho', () => {
    let doc = applyCommand(sampleDocument(), {
      type: 'column/update',
      columnId: 'c1',
      span: 4,
    });
    doc = applyCommand(doc, {
      type: 'column/insert',
      rowId: 'r1',
      column: createColumn({ id: 'c9', span: 2 }),
      index: 1,
    });
    expect(doc.sections[0]?.rows[0]?.columns.map((column) => column.id)).toEqual([
      'c1',
      'c9',
      'c2',
    ]);
    expect(doc.sections[0]?.rows[0]?.columns.map((column) => column.span)).toEqual([4, 2, 6]);
  });

  it('rechaza columnas que no caben en la fila', () => {
    const doc = sampleDocument();
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'column/insert',
          rowId: 'r1',
          column: createColumn({ id: 'c9', span: 1 }),
        }),
      'ROW_CAPACITY',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'column/insert',
          rowId: 'r2',
          column: createColumn({ id: 'c9', span: 1 }),
        }),
      'ROW_CAPACITY',
    );

    const twelveColumns = Array.from({ length: 12 }, (_, i) =>
      createColumn({ id: `c-${i}`, span: 1 }),
    );
    const full = createDocument({
      id: 'full',
      sections: [
        createSection({
          id: 's1',
          rows: [createRow({ id: 'r1', columns: twelveColumns })],
        }),
      ],
    });
    expectCommandError(
      () =>
        applyCommand(full, {
          type: 'column/insert',
          rowId: 'r1',
          column: createColumn({ id: 'c-extra', span: 1 }),
        }),
      'ROW_CAPACITY',
    );
  });

  it('valida nodos, IDs, índices y existencia', () => {
    const doc = sampleDocument();
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'column/insert',
          rowId: 'nope',
          column: createColumn({ id: 'c9', span: 1 }),
        }),
      'NOT_FOUND',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'column/insert',
          rowId: 'r2',
          column: createColumn({ id: 'c3', span: 1 }),
        }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'column/insert',
          rowId: 'r2',
          column: { id: 'c9', span: 12, blocks: 'no' } as unknown as ReturnType<typeof createColumn>,
        }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'column/remove', columnId: 'nope' }),
      'NOT_FOUND',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'column/move', columnId: 'nope', toIndex: 0 }),
      'NOT_FOUND',
    );
  });

  it('elimina columnas y protege la última', () => {
    const doc = sampleDocument();
    const removed = applyCommand(doc, { type: 'column/remove', columnId: 'c2' });
    expect(removed.sections[0]?.rows[0]?.columns.map((column) => column.id)).toEqual(['c1']);
    expectCommandError(
      () => applyCommand(doc, { type: 'column/remove', columnId: 'c3' }),
      'LAST_COLUMN',
    );
  });

  it('mueve columnas dentro de una fila y entre filas', () => {
    let doc = applyCommand(sampleDocument(), { type: 'column/move', columnId: 'c1', toIndex: 1 });
    expect(doc.sections[0]?.rows[0]?.columns.map((column) => column.id)).toEqual(['c2', 'c1']);

    doc = sampleDocument();
    doc = applyCommand(doc, { type: 'column/update', columnId: 'c3', span: 6 });
    doc = applyCommand(doc, { type: 'column/update', columnId: 'c4', span: 6 });
    const across = applyCommand(doc, {
      type: 'column/move',
      columnId: 'c1',
      toRowId: 'r2',
      toIndex: 1,
    });
    expect(across.sections[0]?.rows[0]?.columns.map((column) => column.id)).toEqual(['c2']);
    expect(across.sections[0]?.rows[1]?.columns.map((column) => column.id)).toEqual(['c3', 'c1']);

    const second = applyCommand(across, {
      type: 'column/move',
      columnId: 'c2',
      toRowId: 'r3',
      toIndex: 0,
    });
    expect(second.sections[0]?.rows[0]?.columns).toEqual([]);
    expect(second.sections[1]?.rows[0]?.columns.map((column) => column.id)).toEqual(['c2', 'c4']);

    expectCommandError(
      () =>
        applyCommand(sampleDocument(), {
          type: 'column/move',
          columnId: 'c1',
          toRowId: 'r2',
          toIndex: 1,
        }),
      'ROW_CAPACITY',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'column/move', columnId: 'c1', toRowId: 'r2', toIndex: 9 }),
      'INVALID_INDEX',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'column/move', columnId: 'c1', toRowId: 'nope', toIndex: 0 }),
      'NOT_FOUND',
    );
  });

  it('actualiza span y ajustes de columna', () => {
    const doc = sampleDocument();
    const updated = applyCommand(doc, {
      type: 'column/update',
      columnId: 'c1',
      span: 4,
      settings: { verticalAlign: 'end' },
    });
    expect(updated.sections[0]?.rows[0]?.columns[0]).toMatchObject({
      span: 4,
      settings: { verticalAlign: 'end' },
    });

    const spanOnly = applyCommand(updated, { type: 'column/update', columnId: 'c1', span: 5 });
    expect(spanOnly.sections[0]?.rows[0]?.columns[0]?.settings).toEqual({ verticalAlign: 'end' });

    const cleared = applyCommand(spanOnly, {
      type: 'column/update',
      columnId: 'c1',
      settings: null,
    });
    expect(cleared.sections[0]?.rows[0]?.columns[0]?.settings).toBeUndefined();
    expect(doc.sections[0]?.rows[0]?.columns[0]?.span).toBe(6);

    expectCommandError(
      () => applyCommand(doc, { type: 'column/update', columnId: 'c1', span: 0 }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'column/update', columnId: 'c1', span: 7 }),
      'ROW_CAPACITY',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'column/update',
          columnId: 'c1',
          settings: { verticalAlign: 'arriba' as 'start' },
        }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'column/update', columnId: 'nope', span: 1 }),
      'NOT_FOUND',
    );
  });
});

describe('block/*', () => {
  it('inserta, elimina y mueve bloques', () => {
    const doc = sampleDocument();
    const snapshot = structuredClone(doc);
    const insertedBlock = createBlock('button', { id: 'b-new' });

    const atStart = applyCommand(doc, {
      type: 'block/insert',
      columnId: 'c1',
      block: insertedBlock,
      index: 0,
    });
    expect(atStart.sections[0]?.rows[0]?.columns[0]?.blocks.map((block) => block.id)).toEqual([
      'b-new',
      'b1',
      'b2',
    ]);

    const appended = applyCommand(doc, {
      type: 'block/insert',
      columnId: 'c2',
      block: createBlock('spacer', { id: 'b-sp' }),
    });
    expect(appended.sections[0]?.rows[0]?.columns[1]?.blocks.map((block) => block.id)).toEqual([
      'b3',
      'b-sp',
    ]);

    const moved = applyCommand(doc, { type: 'block/move', blockId: 'b1', toColumnId: 'c1', toIndex: 1 });
    expect(moved.sections[0]?.rows[0]?.columns[0]?.blocks.map((block) => block.id)).toEqual([
      'b2',
      'b1',
    ]);

    const across = applyCommand(doc, {
      type: 'block/move',
      blockId: 'b1',
      toColumnId: 'c2',
      toIndex: 0,
    });
    expect(across.sections[0]?.rows[0]?.columns[0]?.blocks.map((block) => block.id)).toEqual(['b2']);
    expect(across.sections[0]?.rows[0]?.columns[1]?.blocks.map((block) => block.id)).toEqual([
      'b1',
      'b3',
    ]);

    const removed = applyCommand(doc, { type: 'block/remove', blockId: 'b1' });
    expect(removed.sections[0]?.rows[0]?.columns[0]?.blocks.map((block) => block.id)).toEqual([
      'b2',
    ]);

    expect(doc).toEqual(snapshot);
  });

  it('valida bloques, IDs, índices y destinos', () => {
    const doc = sampleDocument();
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'block/insert',
          columnId: 'nope',
          block: createBlock('text', { id: 'b-x' }),
        }),
      'NOT_FOUND',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'block/insert',
          columnId: 'c1',
          block: createBlock('text', { id: 'b1' }),
        }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'block/insert',
          columnId: 'c1',
          block: { id: 'b-x', type: 'desconocido', props: {} },
        }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'block/insert',
          columnId: 'c1',
          block: { id: 'b-x', type: 'heading', props: { text: 'x', level: 9 } },
        }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'block/insert',
          columnId: 'c1',
          block: createBlock('text', { id: 'b-x' }),
          index: 9,
        }),
      'INVALID_INDEX',
    );
    expectCommandError(() => applyCommand(doc, { type: 'block/remove', blockId: 'nope' }), 'NOT_FOUND');
    expectCommandError(
      () => applyCommand(doc, { type: 'block/move', blockId: 'nope', toColumnId: 'c1', toIndex: 0 }),
      'NOT_FOUND',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'block/move', blockId: 'b1', toColumnId: 'nope', toIndex: 0 }),
      'NOT_FOUND',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'block/move', blockId: 'b1', toColumnId: 'c2', toIndex: 9 }),
      'INVALID_INDEX',
    );
  });

  it('duplica bloques con nuevo ID', () => {
    const doc = sampleDocument();
    const duplicated = applyCommand(doc, { type: 'block/duplicate', blockId: 'b1', newId: 'b1c' });
    expect(duplicated.sections[0]?.rows[0]?.columns[0]?.blocks.map((block) => block.id)).toEqual([
      'b1',
      'b1c',
      'b2',
    ]);
    const copy = duplicated.sections[0]?.rows[0]?.columns[0]?.blocks[1];
    expect(copy?.props).toEqual({ html: '<p>Hola <strong>mundo</strong></p>' });
    expect(copy).not.toBe(doc.sections[0]?.rows[0]?.columns[0]?.blocks[0]);

    const intoOther = applyCommand(doc, {
      type: 'block/duplicate',
      blockId: 'b1',
      newId: 'b1c',
      toColumnId: 'c2',
      toIndex: 0,
    });
    expect(intoOther.sections[0]?.rows[0]?.columns[1]?.blocks.map((block) => block.id)).toEqual([
      'b1c',
      'b3',
    ]);

    expectCommandError(
      () => applyCommand(doc, { type: 'block/duplicate', blockId: 'b1', newId: 'b2' }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'block/duplicate', blockId: 'b1', newId: 'mal id' }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'block/duplicate', blockId: 'nope', newId: 'b-x' }),
      'NOT_FOUND',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'block/duplicate',
          blockId: 'b1',
          newId: 'b-x',
          toColumnId: 'nope',
        }),
      'NOT_FOUND',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'block/duplicate',
          blockId: 'b1',
          newId: 'b-x',
          toColumnId: 'c2',
          toIndex: 9,
        }),
      'INVALID_INDEX',
    );
  });

  it('actualiza props (merge) y meta', () => {
    const doc = sampleDocument();
    const updated = applyCommand(doc, {
      type: 'block/update',
      blockId: 'b2',
      props: { text: 'Nuevo' },
    });
    expect(updated.sections[0]?.rows[0]?.columns[0]?.blocks[1]?.props).toEqual({
      text: 'Nuevo',
      level: 2,
      align: 'center',
    });
    expect(doc.sections[0]?.rows[0]?.columns[0]?.blocks[1]?.props).toEqual({
      text: 'Título <raro>',
      level: 2,
      align: 'center',
    });

    const withMeta = applyCommand(updated, {
      type: 'block/update',
      blockId: 'b2',
      meta: { label: 'Hero title' },
    });
    expect(withMeta.sections[0]?.rows[0]?.columns[0]?.blocks[1]?.meta).toEqual({
      label: 'Hero title',
    });

    const cleared = applyCommand(withMeta, { type: 'block/update', blockId: 'b2', meta: null });
    expect(cleared.sections[0]?.rows[0]?.columns[0]?.blocks[1]?.meta).toBeUndefined();

    expect(
      applyCommand(cleared, { type: 'block/update', blockId: 'b2' }),
    ).toBe(cleared);

    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'block/update',
          blockId: 'b2',
          props: { level: 9 },
        }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'block/update',
          blockId: 'b2',
          props: { extra: true },
        }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'block/update',
          blockId: 'b2',
          meta: { label: 3 as unknown as string },
        }),
      'INVALID_VALUE',
    );
    expectCommandError(
      () => applyCommand(doc, { type: 'block/update', blockId: 'nope', props: {} }),
      'NOT_FOUND',
    );
  });

  it('limita a 500 bloques por columna', () => {
    const blocks = Array.from({ length: 500 }, (_, i) => createBlock('spacer', { id: `b-${i}` }));
    const doc = createDocument({
      id: 'big',
      sections: [
        createSection({
          id: 's1',
          rows: [
            createRow({
              id: 'r1',
              columns: [createColumn({ id: 'c1', span: 12, blocks })],
            }),
          ],
        }),
      ],
    });
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'block/insert',
          columnId: 'c1',
          block: createBlock('spacer', { id: 'b-extra' }),
        }),
      'LIMIT',
    );
    expectCommandError(
      () =>
        applyCommand(doc, {
          type: 'block/duplicate',
          blockId: 'b-0',
          newId: 'b-extra',
        }),
      'LIMIT',
    );
  });
});

describe('document/replace y comandos desconocidos', () => {
  it('document/replace valida el documento', () => {
    const doc = sampleDocument();
    const replaced = applyCommand(doc, { type: 'document/replace', document: doc });
    expect(replaced).toEqual(doc);

    const invalid = structuredClone(doc);
    invalid.sections[0]!.rows[0]!.columns[0]!.blocks[0]!.type = 'desconocido';
    expectCommandError(
      () => applyCommand(doc, { type: 'document/replace', document: invalid }),
      'INVALID_VALUE',
    );
  });

  it('un comando desconocido lanza INVALID_VALUE', () => {
    const doc = sampleDocument();
    expectCommandError(
      () => applyCommand(doc, { type: 'no/existe' } as unknown as Command),
      'INVALID_VALUE',
    );
  });
});
