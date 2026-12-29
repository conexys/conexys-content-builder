import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { Editor } from '@conexys/content-builder-core';
import {
  useContentBuilder,
  useEditorSnapshot,
  useEditorState,
} from '../src/index';
import { makeDocument } from './fixtures';
import { render } from './helpers';

function SnapshotView({ editor }: { editor: Editor }) {
  const snapshot = useEditorSnapshot(editor);
  const alias = useEditorState(editor);
  const firstHtml = snapshot.document.sections[0]?.rows[0]?.columns[0]?.blocks[0]?.props['html'];
  return (
    <output data-testid="snapshot">
      {snapshot.revision}:{alias.revision}:{String(firstHtml)}
    </output>
  );
}

function HookView() {
  const builder = useContentBuilder({ initialDocument: makeDocument(), historyLimit: 5 });
  const column = builder.document.sections[0]!.rows[0]!.columns[0]!;
  const blocks = column.blocks;
  return (
    <div>
      <output data-testid="rev">{builder.revision}</output>
      <output data-testid="can-undo">{String(builder.canUndo)}</output>
      <output data-testid="can-redo">{String(builder.canRedo)}</output>
      <output data-testid="count">{blocks.length}</output>
      <output data-testid="html">{String(blocks[0]?.props['html'] ?? '')}</output>
      <button
        type="button"
        data-testid="add"
        onClick={() => {
          builder.insertBlock(column.id, 'text', { props: { html: '<p>Nuevo</p>' } });
        }}
      >
        add
      </button>
      <button
        type="button"
        data-testid="dispatch"
        onClick={() => {
          builder.dispatch({
            type: 'block/update',
            blockId: blocks[0]!.id,
            props: { html: '<p>Dispatch</p>' },
          });
        }}
      >
        dispatch
      </button>
      <button
        type="button"
        data-testid="undo"
        onClick={() => {
          builder.undo();
        }}
      >
        undo
      </button>
      <button
        type="button"
        data-testid="redo"
        onClick={() => {
          builder.redo();
        }}
      >
        redo
      </button>
      <button
        type="button"
        data-testid="replace"
        onClick={() => {
          builder.replaceDocument(makeDocument());
        }}
      >
        replace
      </button>
      <button
        type="button"
        data-testid="create"
        onClick={() => {
          builder.createBlock('spacer', { id: 'created-spacer' });
        }}
      >
        create
      </button>
    </div>
  );
}

function DefaultHookView() {
  const builder = useContentBuilder();
  return (
    <output data-testid="default-rev">
      {builder.revision}:{builder.document.sections.length}
    </output>
  );
}

describe('hooks', () => {
  it('useEditorSnapshot y useEditorState se suscriben al editor', () => {
    const editor = new Editor(makeDocument());
    const { container } = render(<SnapshotView editor={editor} />);
    const output = () => container.querySelector('[data-testid="snapshot"]')?.textContent;
    expect(output()).toBe('0:0:<p>Hola <strong>mundo</strong></p>');

    act(() => {
      editor.dispatch({
        type: 'block/update',
        blockId: 'b-text',
        props: { html: '<p>Actualizado</p>' },
      });
    });
    expect(output()).toBe('1:1:<p>Actualizado</p>');
  });

  it('useContentBuilder expone snapshot y acciones', () => {
    const { container } = render(<HookView />);
    const text = (id: string) => container.querySelector(`[data-testid="${id}"]`)?.textContent;
    expect(text('rev')).toBe('0');
    expect(text('can-undo')).toBe('false');
    expect(text('can-redo')).toBe('false');
    expect(text('count')).toBe('2');

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="add"]')!.click();
    });
    expect(text('count')).toBe('3');
    expect(text('rev')).toBe('1');
    expect(text('can-undo')).toBe('true');

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="undo"]')!.click();
    });
    expect(text('count')).toBe('2');
    expect(text('rev')).toBe('2');
    expect(text('can-redo')).toBe('true');

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="redo"]')!.click();
    });
    expect(text('count')).toBe('3');
    expect(text('rev')).toBe('3');

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="dispatch"]')!.click();
    });
    expect(text('html')).toBe('<p>Dispatch</p>');

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="replace"]')!.click();
    });
    expect(text('count')).toBe('2');

    const revisionBeforeCreate = text('rev');
    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="create"]')!.click();
    });
    expect(text('rev')).toBe(revisionBeforeCreate);
  });

  it('useContentBuilder crea un documento por defecto', () => {
    const { container } = render(<DefaultHookView />);
    expect(container.querySelector('[data-testid="default-rev"]')?.textContent).toBe('0:1');
  });
});
