import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  builtinBlocks,
  createBlockRegistry,
  defineBlock,
} from '@conexys/content-builder-schema';
import type { Document } from '@conexys/content-builder-schema';
import {
  CommandError,
  Editor,
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
} from '../src/index.js';
import type { EditorChangeEvent } from '../src/index.js';
import { sampleDocument, sequence } from './helpers.js';

function firstColumnId(editor: Editor): string {
  const id = editor.document.sections[0]?.rows[0]?.columns[0]?.id;
  if (!id) throw new Error('El documento no tiene columna');
  return id;
}

describe('Editor: estado y snapshots', () => {
  it('crea un documento editable por defecto', () => {
    const editor = new Editor(undefined, { idFactory: sequence('id') });
    expect(editor.document.sections).toHaveLength(1);
    expect(editor.document.id).toBe('id-1');
    expect(editor.revision).toBe(0);
    expect(editor.canUndo).toBe(false);
    expect(editor.canRedo).toBe(false);
    expect(editor.getSnapshot()).toEqual({
      document: editor.document,
      canUndo: false,
      canRedo: false,
      revision: 0,
    });
    expect(editor.getSnapshot()).toBe(editor.getSnapshot());
  });

  it('acepta un documento inicial y lo valida', () => {
    const doc = sampleDocument();
    const editor = new Editor(doc);
    expect(editor.document).toEqual(doc);
    expect(editor.document).not.toBe(doc);

    const invalid = { version: 1, id: 'doc', sections: 'no' } as unknown as Document;
    expect(() => new Editor(invalid)).toThrow('Documento inicial inválido');
  });

  it('valida historyLimit', () => {
    expect(() => new Editor(undefined, { historyLimit: -1 })).toThrow(RangeError);
    expect(() => new Editor(undefined, { historyLimit: 1.5 })).toThrow(RangeError);
  });

  it('usa el registro personalizado y propaga la fábrica de IDs', () => {
    const custom = defineBlock({
      type: 'badge',
      label: 'Badge',
      category: 'basic',
      propsSchema: z.strictObject({ text: z.string() }),
      defaultProps: { text: 'Nuevo' },
    });
    const registry = createBlockRegistry(...builtinBlocks, custom);
    const doc = createDocument(
      {
        id: 'doc',
        sections: [
          createSection({
            id: 's1',
            rows: [
              createRow({
                id: 'r1',
                columns: [
                  createColumn({
                    id: 'c1',
                    span: 12,
                    blocks: [createBlock('badge', { id: 'b1' }, { registry })],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
      { registry },
    );

    expect(() => new Editor(doc)).toThrow('Documento inicial inválido');
    const editor = new Editor(doc, { registry, idFactory: sequence('n') });
    const block = editor.insertBlock('c1', 'badge', { props: { text: 'Hola' } });
    expect(block.id).toBe('n-1');
    expect(editor.document.sections[0]?.rows[0]?.columns[0]?.blocks).toHaveLength(2);
  });
});

describe('Editor: dispatch, historial y eventos', () => {
  it('aplica comandos, notifica y actualiza el snapshot', () => {
    const editor = new Editor(undefined, { idFactory: sequence('n') });
    const columnId = firstColumnId(editor);
    const events: EditorChangeEvent[] = [];
    editor.subscribe((event) => events.push(event));

    const before = editor.getSnapshot();
    const block = editor.insertBlock(columnId, 'text', { props: { html: '<p>Hola</p>' } });

    expect(block.id).toBe('n-5');
    expect(editor.revision).toBe(1);
    expect(editor.canUndo).toBe(true);
    expect(editor.canRedo).toBe(false);
    expect(editor.document.sections[0]?.rows[0]?.columns[0]?.blocks).toEqual([block]);
    expect(editor.getSnapshot()).not.toBe(before);
    expect(editor.document).not.toBe(before.document);

    expect(events).toHaveLength(1);
    const event = events[0]!;
    expect(event.source).toBe('dispatch');
    expect(event.command).toMatchObject({ type: 'block/insert', columnId });
    expect(event.document).toBe(editor.document);
    expect(event.previousDocument).toBe(before.document);
    expect(event.revision).toBe(1);
    expect(event.canUndo).toBe(true);
  });

  it('un comando no-op no añade historial ni eventos', () => {
    const editor = new Editor(sampleDocument());
    let calls = 0;
    editor.subscribe(() => {
      calls += 1;
    });
    const before = editor.document;
    const result = editor.dispatch({ type: 'block/update', blockId: 'b1' });
    expect(result).toBe(before);
    expect(editor.document).toBe(before);
    expect(editor.revision).toBe(0);
    expect(calls).toBe(0);
  });

  it('deshace y rehace pasos, y descarta el futuro al despachar', () => {
    const editor = new Editor(sampleDocument());
    const doc0 = editor.document;
    const events: EditorChangeEvent[] = [];
    editor.subscribe((event) => events.push(event));

    editor.dispatch({ type: 'block/update', blockId: 'b1', props: { html: '<p>2</p>' } });
    const doc2 = editor.document;
    editor.dispatch({ type: 'block/update', blockId: 'b1', props: { html: '<p>3</p>' } });
    const doc3 = editor.document;

    expect(editor.undo()).toBe(true);
    expect(editor.document).toEqual(doc2);
    expect(editor.canRedo).toBe(true);
    expect(events.at(-1)).toMatchObject({ source: 'undo', command: undefined, revision: 3 });

    expect(editor.undo()).toBe(true);
    expect(editor.document).toEqual(doc0);
    expect(editor.canUndo).toBe(false);
    expect(editor.undo()).toBe(false);

    expect(editor.redo()).toBe(true);
    expect(editor.document).toEqual(doc2);
    expect(events.at(-1)).toMatchObject({ source: 'redo', revision: 5 });

    editor.dispatch({ type: 'block/update', blockId: 'b1', props: { html: '<p>4</p>' } });
    expect(editor.canRedo).toBe(false);
    expect(editor.redo()).toBe(false);

    expect(editor.document.sections[0]?.rows[0]?.columns[0]?.blocks[0]?.props).toEqual({
      html: '<p>4</p>',
    });
    expect(doc3).not.toEqual(editor.document);
  });

  it('respeta historyLimit', () => {
    const editor = new Editor(sampleDocument(), { historyLimit: 2 });
    editor.dispatch({ type: 'block/update', blockId: 'b1', props: { html: 'v1' } });
    editor.dispatch({ type: 'block/update', blockId: 'b1', props: { html: 'v2' } });
    editor.dispatch({ type: 'block/update', blockId: 'b1', props: { html: 'v3' } });

    expect(editor.undo()).toBe(true);
    expect(editor.document.sections[0]?.rows[0]?.columns[0]?.blocks[0]?.props).toEqual({ html: 'v2' });
    expect(editor.undo()).toBe(true);
    expect(editor.document.sections[0]?.rows[0]?.columns[0]?.blocks[0]?.props).toEqual({ html: 'v1' });
    expect(editor.undo()).toBe(false);

    expect(editor.redo()).toBe(true);
    expect(editor.redo()).toBe(true);
    expect(editor.redo()).toBe(false);
  });

  it('historyLimit 0 desactiva el historial', () => {
    const editor = new Editor(sampleDocument(), { historyLimit: 0 });
    editor.dispatch({ type: 'block/update', blockId: 'b1', props: { html: 'x' } });
    expect(editor.canUndo).toBe(false);
    expect(editor.undo()).toBe(false);
  });

  it('permite desuscribirse y notifica a varios listeners', () => {
    const editor = new Editor(sampleDocument());
    const calls: string[] = [];
    const unsubscribeFirst = editor.subscribe(() => calls.push('primero'));
    editor.subscribe(() => calls.push('segundo'));

    editor.dispatch({ type: 'block/update', blockId: 'b1', props: { html: 'x' } });
    expect(calls).toEqual(['primero', 'segundo']);

    unsubscribeFirst();
    editor.dispatch({ type: 'block/update', blockId: 'b1', props: { html: 'y' } });
    expect(calls).toEqual(['primero', 'segundo', 'segundo']);
  });

  it('replaceDocument pasa por validación y por el historial', () => {
    const editor = new Editor(sampleDocument());
    const replacement = createDocument({ id: 'otro', sections: [] });
    const result = editor.replaceDocument(replacement);
    expect(result.id).toBe('otro');
    expect(editor.canUndo).toBe(true);

    const invalid = structuredClone(replacement);
    (invalid as { sections: unknown }).sections = 'no';
    expect(() => editor.replaceDocument(invalid)).toThrow(CommandError);
  });

  it('createBlock del editor no despacha y usa su fábrica de IDs', () => {
    const editor = new Editor(undefined, { idFactory: sequence('b') });
    const before = editor.document;
    const block = editor.createBlock('heading', { props: { text: 'Hola' } });
    expect(block.id).toBe('b-5');
    expect(editor.document).toBe(before);
    expect(editor.createId()).toBe('b-6');
  });
});
