import DOMPurify from 'dompurify';
import { Editor, findBlock, findRow } from '@conexys/content-builder-core';
import type { EditorSnapshot } from '@conexys/content-builder-core';
import { DomEditor, EDITOR_CSS } from '@conexys/content-builder-dom';
import { createSampleDocument } from './sample';
import './demo.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('No existe #app');

app.innerHTML = `
  <div class="demo-shell">
    <header class="demo-topbar">
      <div class="demo-brand">
        content-builder
        <span>demo F2 · renderizador DOM</span>
      </div>
      <div class="demo-actions">
        <button id="btn-undo" type="button">Deshacer</button>
        <button id="btn-redo" type="button">Rehacer</button>
        <button id="btn-add-text" type="button">Añadir párrafo</button>
        <button id="btn-add-heading" type="button">Añadir título</button>
        <label class="demo-toggle">
          <input id="toggle-edit" type="checkbox" checked />
          Modo edición
        </label>
      </div>
    </header>
    <main class="demo-main">
      <section class="demo-canvas-wrap" aria-label="Editor">
        <div id="editor" class="demo-canvas"></div>
      </section>
      <aside class="demo-side" aria-label="Panel del documento">
        <div class="demo-side-head">
          <h2>Documento JSON</h2>
          <span id="status" class="demo-status">…</span>
        </div>
        <p class="demo-hint">
          Haz clic en un texto o título y escribe. Al salir del bloque, el cambio se confirma
          y el JSON se actualiza. Añadir párrafo o título lo hace en la columna seleccionada
          (o en la primera si no hay selección).
        </p>
        <pre id="json" class="demo-json"></pre>
      </aside>
    </main>
  </div>
`;

const style = document.createElement('style');
style.dataset.demo = 'editor-styles';
style.textContent = EDITOR_CSS;
document.head.append(style);

function requireElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`No existe #${id}`);
  return element as unknown as T;
}

const editorHost = requireElement<HTMLDivElement>('editor');
const jsonPane = requireElement<HTMLPreElement>('json');
const statusElement = requireElement<HTMLSpanElement>('status');
const undoButton = requireElement<HTMLButtonElement>('btn-undo');
const redoButton = requireElement<HTMLButtonElement>('btn-redo');
const addTextButton = requireElement<HTMLButtonElement>('btn-add-text');
const addHeadingButton = requireElement<HTMLButtonElement>('btn-add-heading');
const modeToggle = requireElement<HTMLInputElement>('toggle-edit');

const sanitizeHtml = (html: string): string =>
  String(DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }));

const editor = new Editor(createSampleDocument());
const domEditor = new DomEditor(editorHost, editor, { sanitizeHtml, mode: 'edit' });

function firstColumnId(): string | null {
  for (const section of editor.document.sections) {
    for (const row of section.rows) {
      const column = row.columns[0];
      if (column) return column.id;
    }
  }
  return null;
}

function targetColumnId(): string | null {
  const selection = domEditor.selection;
  if (selection) {
    if (selection.kind === 'column') return selection.id;
    if (selection.kind === 'block') {
      return findBlock(editor.document, selection.id)?.column.id ?? firstColumnId();
    }
    if (selection.kind === 'row') {
      return findRow(editor.document, selection.id)?.row.columns[0]?.id ?? firstColumnId();
    }
    if (selection.kind === 'section') {
      const section = editor.document.sections.find((item) => item.id === selection.id);
      return section?.rows[0]?.columns[0]?.id ?? firstColumnId();
    }
  }
  return firstColumnId();
}

function updateUi(snapshot: EditorSnapshot = editor.getSnapshot()): void {
  undoButton.disabled = !snapshot.canUndo;
  redoButton.disabled = !snapshot.canRedo;
  jsonPane.textContent = JSON.stringify(snapshot.document, null, 2);

  const selection = domEditor.selection;
  const selectionLabel = selection
    ? `${selection.kind}${selection.blockType ? `:${selection.blockType}` : ''} (${selection.id})`
    : 'ninguna';
  statusElement.textContent = `rev ${snapshot.revision} · ${snapshot.document.sections.length} secciones · selección: ${selectionLabel}`;

  const canAdd = domEditor.mode === 'edit' && targetColumnId() !== null;
  addTextButton.disabled = !canAdd;
  addHeadingButton.disabled = !canAdd;
  modeToggle.checked = domEditor.mode === 'edit';
  document.body.classList.toggle('demo-view-mode', domEditor.mode === 'view');
}

function addBlock(kind: 'text' | 'heading'): void {
  if (domEditor.mode !== 'edit') return;
  const columnId = targetColumnId();
  if (!columnId) return;
  const block = editor.insertBlock(
    columnId,
    kind,
    kind === 'text' ? { props: { html: '' } } : { props: { text: '' } },
  );
  domEditor.select({ id: block.id, kind: 'block', blockType: kind });
  const blockSelector = `[data-ccb-id="${block.id}"]`;
  const editable = editorHost.querySelector<HTMLElement>(
    `${blockSelector}[data-ccb-editable], ${blockSelector} [data-ccb-editable]`,
  );
  editable?.focus();
  updateUi();
}

undoButton.addEventListener('click', () => {
  editor.undo();
});

redoButton.addEventListener('click', () => {
  editor.redo();
});

addTextButton.addEventListener('click', () => addBlock('text'));
addHeadingButton.addEventListener('click', () => addBlock('heading'));

modeToggle.addEventListener('change', () => {
  domEditor.setMode(modeToggle.checked ? 'edit' : 'view');
  updateUi();
});

editor.subscribe((event) => updateUi(event));
domEditor.subscribeSelection(() => updateUi());
updateUi();
