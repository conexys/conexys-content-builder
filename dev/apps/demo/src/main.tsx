import { StrictMode, useCallback, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ContentBuilder,
  defaultSanitizeHtml,
  renderDocumentToStandaloneHtml,
} from '@conexys/content-builder';
import type {
  AutosaveAdapter,
  AutosaveState,
  ContentBuilderHandle,
  Document,
  DomSelection,
  EditorChangeEvent,
  Locale,
  MediaLibrary,
  PreviewMode,
  UploadAdapter,
} from '@conexys/content-builder';
import { demoComponents, demoPlugin, demoRegistry } from './customBlocks';
import { createSampleDocument } from './sample';
import './demo.css';

interface HistoryState {
  revision: number;
  canUndo: boolean;
  canRedo: boolean;
}

const PREVIEWS: ReadonlyArray<{ mode: PreviewMode; label: string }> = [
  { mode: 'desktop', label: 'Escritorio' },
  { mode: 'tablet', label: 'Tableta' },
  { mode: 'mobile', label: 'Móvil' },
];


/** Biblioteca de medios de ejemplo (sin backend): recursos locales de la demo. */
const demoMediaLibrary: MediaLibrary = {
  async list({ kind } = {}) {
    if (kind === 'video') {
      return [
        {
          id: 'video-demo',
          name: 'Vídeo de ejemplo',
          url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
        },
      ];
    }
    if (kind === 'audio') {
      return [
        {
          id: 'audio-demo',
          name: 'Audio de ejemplo',
          url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3',
        },
      ];
    }
    return [
      { id: 'hero-svg', name: 'Ilustración hero', url: '/hero.svg' },
      { id: 'hero-svg-2', name: 'Ilustración alternativa', url: '/hero.svg?variant=2' },
    ];
  },
};

/** Adaptador de subida de ejemplo: simula el backend devolviendo recursos locales. */
const demoUploadAdapter: UploadAdapter = {
  async upload(file, context) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    if (context?.kind === 'video') {
      return {
        name: file.name,
        url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
      };
    }
    if (context?.kind === 'audio') {
      return {
        name: file.name,
        url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3',
      };
    }
    return { name: file.name, url: '/hero.svg' };
  },
};

/** Adaptador de autoguardado de ejemplo: debounce + guardado en localStorage. */
const demoAutosaveAdapter: AutosaveAdapter = {
  delayMs: 300,
  async save(document) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    try {
      window.localStorage.setItem('ccb-demo-autosave', JSON.stringify(document));
    } catch {
      // almacenamiento no disponible: el adaptador sigue resolviendo
    }
  },
};

function DemoApp() {
  const [doc, setDoc] = useState<Document>(() => createSampleDocument());
  const [history, setHistory] = useState<HistoryState>({
    revision: 0,
    canUndo: false,
    canRedo: false,
  });
  const [selection, setSelection] = useState<DomSelection | null>(null);
  const [editable, setEditable] = useState(true);
  const [preview, setPreview] = useState<PreviewMode>('desktop');
  const [locale, setLocale] = useState<Locale>('es');
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr');
  const [autosaveState, setAutosaveState] = useState<AutosaveState>({
    status: 'idle',
    revision: null,
  });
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

  const selectionLabel = selection
    ? `${selection.kind}${selection.blockType ? `:${selection.blockType}` : ''} (${selection.id})`
    : 'ninguna';

  function exportHtml(): void {
    const html = renderDocumentToStandaloneHtml(doc, {
      sanitizeHtml: defaultSanitizeHtml,
      title: 'Demo F7-C — @conexys/content-builder',
      registry: demoRegistry,
      dir: direction,
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'demo-content-builder.html';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="demo-shell">
      <header className="demo-topbar">
        <div className="demo-brand">
          content-builder
          <span>demo F7-C · React</span>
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
          <button id="btn-export" type="button" onClick={exportHtml}>
            Exportar HTML
          </button>
          <div className="demo-preview-group" role="group" aria-label="Ancho de previsualización">
            {PREVIEWS.map((item) => (
              <button
                key={item.mode}
                type="button"
                className={
                  preview === item.mode
                    ? 'demo-preview-btn demo-preview-btn--active'
                    : 'demo-preview-btn'
                }
                aria-pressed={preview === item.mode}
                onClick={() => setPreview(item.mode)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <label className="demo-toggle">
            <input
              id="toggle-edit"
              type="checkbox"
              checked={editable}
              onChange={(event) => setEditable(event.target.checked)}
            />
            Modo edición
          </label>
          <label className="demo-toggle">
            Idioma
            <select
              id="select-locale"
              aria-label="Idioma"
              value={locale}
              onChange={(event) => setLocale(event.target.value as Locale)}
            >
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
          </label>
          <label className="demo-toggle">
            <input
              id="toggle-rtl"
              type="checkbox"
              checked={direction === 'rtl'}
              onChange={(event) => setDirection(event.target.checked ? 'rtl' : 'ltr')}
            />
            RTL
          </label>
          <span id="autosave-status" className="demo-status">
            autosave: {autosaveState.status}
          </span>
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
            preview={preview}
            locale={locale}
            dir={direction}
            autosaveAdapter={demoAutosaveAdapter}
            onAutosaveStatus={setAutosaveState}
            registry={demoRegistry}
            components={demoComponents}
            uploadAdapter={demoUploadAdapter}
            mediaLibrary={demoMediaLibrary}
            plugins={[demoPlugin]}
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
            Demo de <code>&lt;ContentBuilder /&gt;</code>: selecciona un bloque y usa la
            toolbar flotante para arrastrar, mover, duplicar, eliminar o abrir sus ajustes.
            Pulsa <strong>＋ Bloque</strong> para la biblioteca (clic o arrastra a una
            columna) o <strong>＋ Sección</strong> para crear una sección nueva con el número
            de columnas que elijas. Arrastra los separadores entre columnas para redimensionar.
            El bloque «Aviso React» es un componente custom que cambia de tono. Selecciona el
            texto del hero para la barra de formato rico; en imágenes, vídeo o audio puedes
            subir un archivo o elegir de la biblioteca de medios. Pulsa <strong>Plantillas</strong>
            para aplicar/guardar plantillas y snippets, o la acción ★ de plugin en la toolbar.
          </p>
          <pre id="json" className="demo-json" tabIndex={0} aria-label="Documento JSON">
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
