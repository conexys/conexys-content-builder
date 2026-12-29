import { StrictMode, useCallback, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ContentBuilder, findBlock, findRow } from '@conexys/content-builder';
import type {
  ContentBuilderHandle,
  Document,
  DomSelection,
  EditorChangeEvent,
} from '@conexys/content-builder';
import { demoComponents, demoRegistry } from './customBlocks';
import { createSampleDocument } from './sample';
import './demo.css';

interface HistoryState {
  revision: number;
  canUndo: boolean;
  canRedo: boolean;
}

function firstColumnId(source: Document): string | null {
  for (const section of source.sections) {
    for (const row of section.rows) {
      const column = row.columns[0];
      if (column) return column.id;
    }
  }
  return null;
}

function targetColumnId(source: Document, selection: DomSelection | null): string | null {
  if (selection) {
    if (selection.kind === 'column') return selection.id;
    if (selection.kind === 'block') {
      return findBlock(source, selection.id)?.column.id ?? firstColumnId(source);
    }
    if (selection.kind === 'row') {
      return findRow(source, selection.id)?.row.columns[0]?.id ?? firstColumnId(source);
    }
    if (selection.kind === 'section') {
      const section = source.sections.find((item) => item.id === selection.id);
      return section?.rows[0]?.columns[0]?.id ?? firstColumnId(source);
    }
  }
  return firstColumnId(source);
}

function DemoApp() {
  const [doc, setDoc] = useState<Document>(() => createSampleDocument());
  const [history, setHistory] = useState<HistoryState>({
    revision: 0,
    canUndo: false,
    canRedo: false,
  });
  const [selection, setSelection] = useState<DomSelection | null>(null);
  const [editable, setEditable] = useState(true);
  const handle = useRef<ContentBuilderHandle>(null);

  const handleChange = useCallback((next: Document, event: EditorChangeEvent) => {
    setDoc(next);
    setHistory({
      revision: event.revision,
      canUndo: event.canUndo,
      canRedo: event.canRedo,
    });
  }, []);

  const handleSelect = useCallback((next: DomSelection | null) => {
    setSelection(next);
  }, []);

  const columnId = targetColumnId(doc, selection);
  const canAdd = editable && columnId !== null;

  function addBlock(kind: 'text' | 'heading'): void {
    if (!editable || !columnId) return;
    const editor = handle.current?.editor;
    if (!editor) return;
    const block = editor.insertBlock(
      columnId,
      kind,
      kind === 'text' ? { props: { html: '' } } : { props: { text: '' } },
    );
    handle.current?.select({ id: block.id, kind: 'block', blockType: kind });
    const blockSelector = `[data-ccb-id="${block.id}"]`;
    const element = window.document.querySelector<HTMLElement>(
      `${blockSelector}[data-ccb-editable], ${blockSelector} [data-ccb-editable]`,
    );
    element?.focus();
  }

  const selectionLabel = selection
    ? `${selection.kind}${selection.blockType ? `:${selection.blockType}` : ''} (${selection.id})`
    : 'ninguna';

  return (
    <div className="demo-shell">
      <header className="demo-topbar">
        <div className="demo-brand">
          content-builder
          <span>demo F3 · React</span>
        </div>
        <div className="demo-actions">
          <button
            id="btn-undo"
            type="button"
            disabled={!history.canUndo}
            onClick={() => handle.current?.editor?.undo()}
          >
            Deshacer
          </button>
          <button
            id="btn-redo"
            type="button"
            disabled={!history.canRedo}
            onClick={() => handle.current?.editor?.redo()}
          >
            Rehacer
          </button>
          <button
            id="btn-add-text"
            type="button"
            disabled={!canAdd}
            onClick={() => addBlock('text')}
          >
            Añadir párrafo
          </button>
          <button
            id="btn-add-heading"
            type="button"
            disabled={!canAdd}
            onClick={() => addBlock('heading')}
          >
            Añadir título
          </button>
          <label className="demo-toggle">
            <input
              id="toggle-edit"
              type="checkbox"
              checked={editable}
              onChange={(event) => setEditable(event.target.checked)}
            />
            Modo edición
          </label>
        </div>
      </header>
      <main className="demo-main">
        <section className="demo-canvas-wrap" aria-label="Editor">
          <ContentBuilder
            ref={handle}
            value={doc}
            onChange={handleChange}
            onSelect={handleSelect}
            editable={editable}
            registry={demoRegistry}
            components={demoComponents}
            className="demo-canvas"
          />
        </section>
        <aside className="demo-side" aria-label="Panel del documento">
          <div className="demo-side-head">
            <h2>Documento JSON</h2>
            <span id="status" className="demo-status">
              rev {history.revision} · {doc.sections.length} secciones · selección:{' '}
              {selectionLabel}
            </span>
          </div>
          <p className="demo-hint">
            Demo con el componente React controlado{' '}
            <code>&lt;ContentBuilder value onChange /&gt;</code>. Haz clic en un texto o
            título y escribe; al salir del bloque el cambio se confirma y el JSON se
            actualiza. El bloque «Aviso React» es un componente custom que cambia de tono
            con <code>updateProps</code>. Añadir párrafo o título lo hace en la columna
            seleccionada.
          </p>
          <pre id="json" className="demo-json">
            {JSON.stringify(doc, null, 2)}
          </pre>
        </aside>
      </main>
    </div>
  );
}

const app = document.getElementById('app');
if (!app) throw new Error('No existe #app');

createRoot(app).render(
  <StrictMode>
    <DemoApp />
  </StrictMode>,
);
