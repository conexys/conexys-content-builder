import { act, createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createColumn,
  createDocument,
  createRow,
  createSection,
} from '@conexys/content-builder-core';
import type { Document } from '@conexys/content-builder-schema';
import { ContentBuilder } from '../src/index';
import type { ContentBuilderHandle } from '../src/index';
import { applyDropToEditor } from '../src/drop';
import { zoneKindForDrag } from '../src/dnd';
import { makeDocument } from './fixtures';
import { render } from './helpers';

function makeRect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    toJSON: () => ({}),
  } as DOMRect;
}

function mockLayout(layout: Record<string, [number, number, number, number]>): void {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    const id = this.getAttribute('data-ccb-id');
    const entry = id ? layout[id] : undefined;
    if (entry) return makeRect(entry[0], entry[1], entry[2], entry[3]);
    if (this.classList.contains('ccb-react-viewport') || this.classList.contains('ccb-react-host')) {
      return makeRect(0, 0, 600, 400);
    }
    return makeRect(0, 0, 0, 0);
  });
}

function makeRowDocument(): Document {
  return createDocument({
    id: 'doc-rows',
    sections: [
      createSection({
        id: 's1',
        rows: [
          createRow({ id: 'r1', columns: [createColumn({ id: 'c1', blocks: [] })] }),
          createRow({ id: 'r2', columns: [createColumn({ id: 'c2', blocks: [] })] }),
        ],
      }),
    ],
  });
}

function makeSectionDocument(): Document {
  return createDocument({
    id: 'doc-sections',
    sections: [
      createSection({
        id: 's1',
        rows: [createRow({ id: 'r1', columns: [createColumn({ id: 'c1', blocks: [] })] })],
      }),
      createSection({
        id: 's2',
        rows: [createRow({ id: 'r2', columns: [createColumn({ id: 'c2', blocks: [] })] })],
      }),
    ],
  });
}

function makeFullRowDocument(): Document {
  return createDocument({
    id: 'doc-full',
    sections: [
      createSection({
        id: 's1',
        rows: [
          createRow({ id: 'r1', columns: [createColumn({ id: 'c1', span: 12, blocks: [] })] }),
          createRow({ id: 'r2', columns: [createColumn({ id: 'c2', span: 12, blocks: [] })] }),
        ],
      }),
    ],
  });
}

function mount(document: Document) {
  const handle = createRef<ContentBuilderHandle>();
  const rendered = render(<ContentBuilder ref={handle} defaultValue={document} />);
  const editor = handle.current?.editor;
  const host = rendered.container.querySelector<HTMLElement>('.ccb-react-host');
  if (!editor || !host) throw new Error('No se montó el editor');
  return { handle, editor, host, container: rendered.container };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('zoneKindForDrag', () => {
  it('asigna la zona destino a cada origen', () => {
    expect(zoneKindForDrag('block')).toBe('column');
    expect(zoneKindForDrag('library-block')).toBe('column');
    expect(zoneKindForDrag('column')).toBe('row');
    expect(zoneKindForDrag('row')).toBe('section');
    expect(zoneKindForDrag('section')).toBe('root');
  });
});

describe('applyDropToEditor: bloques y biblioteca', () => {
  it('mueve un bloque dentro de su columna y entre columnas', () => {
    mockLayout({
      'b-text': [0, 0, 220, 100],
      'b-heading': [0, 100, 220, 100],
      'b-image': [300, 0, 200, 100],
      'b-button': [300, 100, 200, 100],
      'b-divider': [300, 200, 200, 100],
      'b-spacer': [300, 300, 200, 100],
      'b-html': [300, 400, 200, 100],
    });
    const { editor, host } = mount(makeDocument());

    let result = { changed: false } as { changed: boolean };
    act(() => {
      result = applyDropToEditor(
        host,
        editor,
        { kind: 'block', id: 'b-text' },
        { zoneKind: 'column', zoneId: 'c1' },
        { x: 100, y: 260 },
      );
    });
    expect(result.changed).toBe(true);
    expect(
      editor.document.sections[0]!.rows[0]!.columns[0]!.blocks.map((block) => block.id),
    ).toEqual(['b-heading', 'b-text']);

    // Soltar en la misma posición no es un cambio.
    act(() => {
      result = applyDropToEditor(
        host,
        editor,
        { kind: 'block', id: 'b-heading' },
        { zoneKind: 'column', zoneId: 'c1' },
        { x: 100, y: 50 },
      );
    });
    expect(result.changed).toBe(false);

    act(() => {
      result = applyDropToEditor(
        host,
        editor,
        { kind: 'block', id: 'b-heading' },
        { zoneKind: 'column', zoneId: 'c2' },
        { x: 320, y: 100 },
      );
    });
    expect(result.changed).toBe(true);
    expect(
      editor.document.sections[0]!.rows[0]!.columns[1]!.blocks.map((block) => block.id),
    ).toEqual(['b-image', 'b-heading', 'b-button', 'b-divider', 'b-spacer', 'b-html']);
  });

  it('inserta bloques de la biblioteca por tipo en el índice correcto', () => {
    mockLayout({
      'b-text': [0, 0, 220, 100],
      'b-heading': [0, 100, 220, 100],
    });
    const { editor, host } = mount(makeDocument());

    let result: ReturnType<typeof applyDropToEditor> = { changed: false };
    act(() => {
      result = applyDropToEditor(
        host,
        editor,
        { kind: 'library-block', blockType: 'heading', label: 'Título' },
        { zoneKind: 'column', zoneId: 'c1' },
        { x: 100, y: 60 },
      );
    });
    expect(result.changed).toBe(true);
    expect(result.libraryInserted).toBe(true);
    expect(result.selection?.kind).toBe('block');
    expect(result.selection?.blockType).toBe('heading');

    const blocks = editor.document.sections[0]!.rows[0]!.columns[0]!.blocks;
    expect(blocks).toHaveLength(3);
    expect(blocks[1]?.type).toBe('heading');
    expect(result.selection?.id).toBe(blocks[1]?.id);
  });

  it('ignora bibliotecas sin tipo y destinos inválidos', () => {
    const { editor, host } = mount(makeDocument());
    expect(
      applyDropToEditor(
        host,
        editor,
        { kind: 'library-block' },
        { zoneKind: 'column', zoneId: 'c1' },
        { x: 0, y: 0 },
      ).changed,
    ).toBe(false);
    expect(
      applyDropToEditor(
        host,
        editor,
        { kind: 'block', id: 'nope' },
        { zoneKind: 'column', zoneId: 'c1' },
        { x: 0, y: 0 },
      ).changed,
    ).toBe(false);
    expect(
      applyDropToEditor(
        host,
        editor,
        { kind: 'block', id: 'b-text' },
        { zoneKind: 'column', zoneId: 'noexiste' },
        { x: 0, y: 0 },
      ).changed,
    ).toBe(false);
    expect(
      applyDropToEditor(
        null,
        editor,
        { kind: 'block', id: 'b-text' },
        { zoneKind: 'column', zoneId: 'c1' },
        { x: 0, y: 0 },
      ).changed,
    ).toBe(false);
  });
});

describe('applyDropToEditor: columnas, filas y secciones', () => {
  it('mueve columnas dentro de la fila y evita no-ops', () => {
    mockLayout({
      c1: [0, 0, 300, 200],
      c2: [300, 0, 300, 200],
    });
    const { editor, host } = mount(makeDocument());

    let result: ReturnType<typeof applyDropToEditor> = { changed: false };
    act(() => {
      result = applyDropToEditor(
        host,
        editor,
        { kind: 'column', id: 'c1' },
        { zoneKind: 'row', zoneId: 'r1' },
        { x: 500, y: 100 },
      );
    });
    expect(result.changed).toBe(true);
    expect(editor.document.sections[0]!.rows[0]!.columns.map((column) => column.id)).toEqual([
      'c2',
      'c1',
    ]);

    act(() => {
      result = applyDropToEditor(
        host,
        editor,
        { kind: 'column', id: 'c2' },
        { zoneKind: 'row', zoneId: 'r1' },
        { x: 50, y: 100 },
      );
    });
    expect(result.changed).toBe(false);
  });

  it('devuelve false si la fila destino no tiene capacidad para la columna', () => {
    mockLayout({
      c1: [0, 0, 600, 100],
      c2: [0, 100, 600, 100],
    });
    const { editor, host } = mount(makeFullRowDocument());
    const result = applyDropToEditor(
      host,
      editor,
      { kind: 'column', id: 'c1' },
      { zoneKind: 'row', zoneId: 'r2' },
      { x: 500, y: 150 },
    );
    expect(result.changed).toBe(false);
  });

  it('mueve filas dentro de la sección', () => {
    mockLayout({
      r1: [0, 0, 600, 100],
      r2: [0, 100, 600, 100],
    });
    const { editor, host } = mount(makeRowDocument());

    let result: ReturnType<typeof applyDropToEditor> = { changed: false };
    act(() => {
      result = applyDropToEditor(
        host,
        editor,
        { kind: 'row', id: 'r1' },
        { zoneKind: 'section', zoneId: 's1' },
        { x: 100, y: 160 },
      );
    });
    expect(result.changed).toBe(true);
    expect(editor.document.sections[0]!.rows.map((row) => row.id)).toEqual(['r2', 'r1']);

    act(() => {
      result = applyDropToEditor(
        host,
        editor,
        { kind: 'row', id: 'r2' },
        { zoneKind: 'section', zoneId: 's1' },
        { x: 100, y: 50 },
      );
    });
    expect(result.changed).toBe(false);
  });

  it('mueve secciones en la raíz del documento', () => {
    mockLayout({
      s1: [0, 0, 600, 100],
      s2: [0, 100, 600, 100],
    });
    const { editor, host } = mount(makeSectionDocument());

    let result: ReturnType<typeof applyDropToEditor> = { changed: false };
    act(() => {
      result = applyDropToEditor(
        host,
        editor,
        { kind: 'section', id: 's1' },
        { zoneKind: 'root', zoneId: 'document' },
        { x: 100, y: 160 },
      );
    });
    expect(result.changed).toBe(true);
    expect(editor.document.sections.map((section) => section.id)).toEqual(['s2', 's1']);

    act(() => {
      result = applyDropToEditor(
        host,
        editor,
        { kind: 'section', id: 's2' },
        { zoneKind: 'root', zoneId: 'document' },
        { x: 100, y: 50 },
      );
    });
    expect(result.changed).toBe(false);
  });

  it('ignora orígenes sin id o destinos inexistentes', () => {
    const { editor, host } = mount(makeRowDocument());
    expect(
      applyDropToEditor(host, editor, { kind: 'block' }, { zoneKind: 'column', zoneId: 'c1' }, { x: 0, y: 0 })
        .changed,
    ).toBe(false);
    expect(
      applyDropToEditor(host, editor, { kind: 'column' }, { zoneKind: 'row', zoneId: 'r1' }, { x: 0, y: 0 })
        .changed,
    ).toBe(false);
    expect(
      applyDropToEditor(host, editor, { kind: 'column', id: 'c1' }, { zoneKind: 'row', zoneId: 'noexiste' }, { x: 0, y: 0 })
        .changed,
    ).toBe(false);
    expect(
      applyDropToEditor(host, editor, { kind: 'column', id: 'nope' }, { zoneKind: 'row', zoneId: 'r1' }, { x: 0, y: 0 })
        .changed,
    ).toBe(false);
    expect(
      applyDropToEditor(host, editor, { kind: 'row' }, { zoneKind: 'section', zoneId: 's1' }, { x: 0, y: 0 })
        .changed,
    ).toBe(false);
    expect(
      applyDropToEditor(host, editor, { kind: 'row', id: 'r1' }, { zoneKind: 'section', zoneId: 'noexiste' }, { x: 0, y: 0 })
        .changed,
    ).toBe(false);
    expect(
      applyDropToEditor(host, editor, { kind: 'row', id: 'nope' }, { zoneKind: 'section', zoneId: 's1' }, { x: 0, y: 0 })
        .changed,
    ).toBe(false);
    expect(
      applyDropToEditor(host, editor, { kind: 'section' }, { zoneKind: 'root', zoneId: 'document' }, { x: 0, y: 0 })
        .changed,
    ).toBe(false);
    expect(
      applyDropToEditor(host, editor, { kind: 'section', id: 'nope' }, { zoneKind: 'root', zoneId: 'document' }, { x: 0, y: 0 })
        .changed,
    ).toBe(false);
  });
});
