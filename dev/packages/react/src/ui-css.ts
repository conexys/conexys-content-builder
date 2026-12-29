import { EDITOR_CSS } from '@conexys/content-builder-dom';

/** Reglas propias de la capa React (toolbar, biblioteca, ajustes, DnD, preview). */
export const REACT_UI_CSS = `/* UI de edición (F4) */
.ccb-react-root { position: relative; }
.ccb-react-viewport {
  position: relative;
  width: 100%;
  margin-left: auto;
  margin-right: auto;
  min-width: 0;
}
.ccb-react-viewport--tablet { max-width: 768px; }
.ccb-react-viewport--mobile { max-width: 390px; }
.ccb-react-viewport--mobile .ccb-row--stack { flex-direction: column; }
.ccb-react-viewport--mobile .ccb-row--stack > .ccb-column {
  flex: 0 0 100% !important;
  width: 100%;
  max-width: 100%;
}
.ccb-react-overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  pointer-events: none;
}
.ccb-react-block-error {
  padding: 12px;
  border: 1px dashed #ef4444;
  border-radius: 8px;
  background: #fef2f2;
  color: #991b1b;
  font-size: 14px;
}

/* Toolbar flotante */
.ccb-editor-toolbar {
  position: absolute;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border-radius: 8px;
  background: #0f172a;
  color: #f8fafc;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.28);
  pointer-events: auto;
  white-space: nowrap;
}
.ccb-toolbar-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 26px;
  padding: 0 7px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
}
.ccb-toolbar-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.15); }
.ccb-toolbar-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.ccb-toolbar-btn--drag { cursor: grab; touch-action: none; }
.ccb-toolbar-btn--drag:active { cursor: grabbing; }
.ccb-toolbar-btn--active { background: rgba(94, 234, 212, 0.22); color: #99f6e4; }
.ccb-toolbar-btn--danger:hover:not(:disabled) { background: rgba(248, 113, 113, 0.3); }
.ccb-toolbar-sep { width: 1px; height: 18px; margin: 0 2px; background: rgba(255, 255, 255, 0.22); }
.ccb-toolbar-label {
  padding: 0 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: #cbd5e1;
}

/* Botón y panel de biblioteca */
.ccb-library-trigger {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 30;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 10px;
  border: 1px solid #cbd5e1;
  border-radius: 999px;
  background: #ffffff;
  color: #0f172a;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12);
}
.ccb-library-trigger:hover { border-color: #0f766e; color: #0f766e; }
.ccb-library-panel {
  position: absolute;
  top: 44px;
  left: 8px;
  z-index: 40;
  width: 236px;
  max-height: 320px;
  overflow: auto;
  padding: 10px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 14px 36px rgba(15, 23, 42, 0.18);
  pointer-events: auto;
}
.ccb-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}
.ccb-panel-title { margin: 0; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; color: #475569; }
.ccb-panel-close {
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 6px;
  background: #f1f5f9;
  color: #475569;
  font: inherit;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
.ccb-panel-close:hover { background: #e2e8f0; }
.ccb-library-list { display: flex; flex-direction: column; gap: 4px; }
.ccb-library-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1px;
  width: 100%;
  padding: 7px 9px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: #f8fafc;
  color: #0f172a;
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: grab;
  touch-action: none;
}
.ccb-library-item:hover { border-color: #99f6e4; background: #f0fdfa; }
.ccb-library-item:active { cursor: grabbing; }
.ccb-library-item small { color: #64748b; font-size: 11px; }
.ccb-library-group { margin: 8px 4px 3px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #94a3b8; }

.ccb-library-panel { width: 264px; max-height: 380px; }
.ccb-library-tools { display: flex; flex-direction: column; gap: 6px; margin-bottom: 8px; }
.ccb-library-search {
  width: 100%;
  padding: 6px 8px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #ffffff;
  color: #0f172a;
  font: inherit;
  font-size: 12px;
}
.ccb-library-filters { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.ccb-library-filters select {
  flex: 1;
  min-width: 0;
  padding: 4px 6px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #ffffff;
  color: #0f172a;
  font: inherit;
  font-size: 11px;
}
.ccb-library-fav-filter {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #475569;
  font-size: 11px;
  white-space: nowrap;
  cursor: pointer;
}
.ccb-library-row { display: flex; align-items: stretch; gap: 4px; }
.ccb-library-row .ccb-library-item { flex: 1; min-width: 0; }
.ccb-library-star {
  width: 28px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #ffffff;
  color: #94a3b8;
  font-size: 13px;
  cursor: pointer;
}
.ccb-library-star:hover { color: #b45309; border-color: #fcd34d; }
.ccb-library-star[aria-pressed='true'] { color: #b45309; background: #fffbeb; border-color: #fcd34d; }
.ccb-library-empty { margin: 10px 4px; color: #64748b; font-size: 12px; }

/* Drop zones del drag & drop */
.ccb-drop-zone { position: absolute; pointer-events: none; box-sizing: border-box; }
.ccb-drop-zone--over {
  border-radius: 6px;
  background: rgba(15, 118, 110, 0.1);
  outline: 2px dashed rgba(15, 118, 110, 0.55);
  outline-offset: -3px;
}
.ccb-drag-preview {
  padding: 8px 12px;
  border-radius: 8px;
  background: #0f172a;
  color: #f8fafc;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.3);
}

/* Resizer de columnas */
.ccb-column-resizer {
  position: absolute;
  z-index: 25;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 12px;
  margin-left: -6px;
  pointer-events: auto;
  cursor: col-resize;
  touch-action: none;
}
.ccb-column-resizer::after {
  content: '';
  width: 2px;
  height: 28px;
  border-radius: 2px;
  background: rgba(37, 99, 235, 0.55);
  opacity: 0.55;
}
.ccb-column-resizer:hover::after { opacity: 1; background: #2563eb; }

/* Panel de ajustes del bloque */
.ccb-settings-panel {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 40;
  width: 272px;
  max-height: calc(100% - 16px);
  overflow: auto;
  padding: 12px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 14px 36px rgba(15, 23, 42, 0.18);
  pointer-events: auto;
  font-size: 13px;
}
.ccb-settings-panel label { display: flex; flex-direction: column; gap: 3px; margin-bottom: 8px; font-size: 12px; color: #475569; }
.ccb-settings-panel input[type='text'],
.ccb-settings-panel input[type='number'],
.ccb-settings-panel input[type='url'],
.ccb-settings-panel select,
.ccb-settings-panel textarea {
  width: 100%;
  padding: 6px 8px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #ffffff;
  color: #0f172a;
  font: inherit;
  font-size: 13px;
}
.ccb-settings-panel textarea { min-height: 84px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
.ccb-settings-panel input[type='color'] { width: 100%; height: 32px; padding: 2px; border: 1px solid #cbd5e1; border-radius: 6px; background: #ffffff; }
.ccb-settings-check { flex-direction: row !important; align-items: center; gap: 6px !important; }
.ccb-settings-note { margin: 6px 0 0; font-size: 12px; line-height: 1.45; color: #64748b; }
.ccb-settings-warning { margin: 6px 0 0; font-size: 11px; line-height: 1.4; color: #b45309; }
.ccb-settings-actions { display: flex; justify-content: flex-end; margin-top: 8px; }
.ccb-settings-apply {
  padding: 5px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #f8fafc;
  color: #0f172a;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.ccb-settings-apply:hover { border-color: #0f766e; color: #0f766e; }

/* Acciones para añadir contenido y diálogo de nueva sección */
.ccb-add-actions {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 30;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-width: calc(100% - 16px);
  pointer-events: none;
}
.ccb-add-actions .ccb-library-trigger { position: static; top: auto; left: auto; }
.ccb-section-modal { width: 380px; max-width: 100%; }
.ccb-section-modal label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 8px;
  font-size: 12px;
  color: #475569;
}
.ccb-section-modal select {
  padding: 6px 8px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #ffffff;
  color: #0f172a;
  font: inherit;
  font-size: 13px;
}
.ccb-section-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px; }
.ccb-settings-apply--primary { background: #0f766e; border-color: #0f766e; color: #ffffff; }
.ccb-settings-apply--primary:hover { background: #115e59; color: #ffffff; }

/* F6: modal reutilizable, recursos, pickers y texto rico */
.ccb-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  padding: 8px;
  background: rgba(15, 23, 42, 0.32);
  pointer-events: auto;
}
.ccb-modal-backdrop--dialog { align-items: center; justify-content: center; padding: 16px; }
.ccb-modal-backdrop--panel { align-items: flex-start; justify-content: flex-end; }
.ccb-modal {
  position: relative;
  box-sizing: border-box;
  max-height: calc(100vh - 32px);
  overflow: auto;
  padding: 14px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 18px 48px rgba(15, 23, 42, 0.24);
  pointer-events: auto;
}
.ccb-modal-backdrop .ccb-settings-panel {
  position: relative;
  top: auto;
  right: auto;
  z-index: 1;
  width: 304px;
  max-width: 100%;
  max-height: calc(100vh - 16px);
}
.ccb-media-modal { width: 560px; max-width: 100%; }
.ccb-media-search {
  width: 100%;
  margin-bottom: 8px;
  padding: 6px 8px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font: inherit;
  font-size: 12px;
}
.ccb-media-list { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; }
.ccb-media-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  color: #0f172a;
  font: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.ccb-media-item:hover { border-color: #0f766e; background: #f0fdfa; }
.ccb-media-thumb { width: 54px; height: 40px; object-fit: cover; border-radius: 5px; background: #e2e8f0; }
.ccb-media-kind {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 54px;
  height: 40px;
  border-radius: 5px;
  background: #e2e8f0;
  color: #475569;
  font-size: 10px;
  font-weight: 700;
}
.ccb-media-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ccb-media-meta strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ccb-media-meta small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #64748b; }

.ccb-asset-field { margin-bottom: 8px; }
.ccb-asset-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.ccb-asset-file { display: none; }
.ccb-asset-status { margin: 5px 0 0; font-size: 11px; color: #475569; }

.ccb-color-picker { margin-bottom: 8px; }
.ccb-color-swatches, .ccb-icon-grid { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }
.ccb-color-swatch {
  width: 18px;
  height: 18px;
  padding: 0;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  cursor: pointer;
}
.ccb-color-swatch[aria-pressed='true'] { outline: 2px solid #0f766e; outline-offset: 1px; }
.ccb-icon-picker { margin-bottom: 8px; }
.ccb-icon-btn {
  padding: 4px 6px;
  border: 1px solid #cbd5e1;
  border-radius: 5px;
  background: #ffffff;
  color: #475569;
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}
.ccb-icon-btn[aria-pressed='true'] { border-color: #0f766e; background: #f0fdfa; color: #0f766e; font-weight: 700; }

.ccb-settings-item {
  margin: 0 0 8px;
  padding: 8px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
}
.ccb-settings-item-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px; font-size: 12px; }
.ccb-settings-row { display: flex; align-items: center; gap: 4px; margin-bottom: 4px; }
.ccb-settings-row input { flex: 1; min-width: 0; }
.ccb-settings-add { margin-bottom: 8px; }
.ccb-settings-remove { padding: 3px 6px; font-size: 11px; color: #b91c1c; }
.ccb-settings-remove:hover:not(:disabled) { border-color: #b91c1c; color: #b91c1c; }
.ccb-settings-apply:disabled { opacity: 0.45; cursor: not-allowed; }

.ccb-rich-toolbar {
  position: absolute;
  z-index: 31;
  display: flex;
  flex-direction: column;
  gap: 3px;
  max-width: calc(100% - 16px);
  padding: 4px;
  border-radius: 8px;
  background: #0f172a;
  color: #f8fafc;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.28);
  pointer-events: auto;
  white-space: nowrap;
  font-size: 12px;
}
.ccb-rich-row { display: flex; align-items: center; gap: 2px; flex-wrap: wrap; }
.ccb-rich-select {
  height: 24px;
  max-width: 118px;
  padding: 0 4px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 5px;
  background: #1e293b;
  color: #f8fafc;
  font: inherit;
  font-size: 11px;
}
.ccb-rich-color { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: #cbd5e1; }
.ccb-rich-color input[type='color'] { width: 24px; height: 24px; padding: 0; border: 0; background: transparent; }
.ccb-rich-link-panel { display: flex; align-items: center; gap: 4px; }
.ccb-rich-link-panel input {
  flex: 1;
  min-width: 0;
  height: 26px;
  padding: 0 6px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 5px;
  background: #ffffff;
  color: #0f172a;
  font: inherit;
  font-size: 11px;
}
.ccb-rich-error { margin: 2px 0 0; color: #fca5a5; font-size: 11px; }


/* F7-B: plantillas, snippets y plugins */
.ccb-templates-modal { width: 760px; max-width: 100%; }
.ccb-organizer-tabs { display: flex; gap: 6px; margin-bottom: 8px; }
.ccb-organizer-tab {
  padding: 5px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #ffffff;
  color: #334155;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.ccb-organizer-tab--active { border-color: #0f766e; background: #f0fdfa; color: #0f766e; font-weight: 700; }
.ccb-organizer-columns { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 12px; }
.ccb-template-list, .ccb-snippet-list { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0; list-style: none; max-height: 300px; overflow: auto; }
.ccb-template-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  width: 100%;
  padding: 7px 9px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  color: #0f172a;
  font: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.ccb-template-item small { color: #64748b; font-size: 10px; }
.ccb-template-item--active { border-color: #0f766e; background: #f0fdfa; }
.ccb-template-detail-head { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 6px; font-size: 12px; color: #475569; }
.ccb-template-preview {
  max-height: 230px;
  overflow: auto;
  padding: 8px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #ffffff;
}
.ccb-template-preview .ccb-document { padding: 0; }
.ccb-template-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.ccb-organizer-save { display: flex; align-items: flex-end; gap: 8px; margin-top: 10px; }
.ccb-organizer-save label { flex: 1; display: flex; flex-direction: column; gap: 3px; font-size: 12px; color: #475569; }
.ccb-organizer-save input { padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 6px; font: inherit; font-size: 12px; }
.ccb-snippet-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
}
.ccb-snippet-name { flex: 1; display: flex; flex-direction: column; gap: 2px; font-size: 12px; }
.ccb-snippet-name small { color: #64748b; font-size: 10px; }
`;

/** Hoja completa del componente React: base + editor + UI. */
export const CONTENT_BUILDER_CSS = `${EDITOR_CSS}\n${REACT_UI_CSS}
/* F7-C: accesibilidad y foco visible */
.ccb-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.ccb-react-root button:focus-visible,
.ccb-react-root input:focus-visible,
.ccb-react-root select:focus-visible,
.ccb-react-root textarea:focus-visible,
.ccb-react-viewport:focus-visible,
.ccb-react-root [role='separator']:focus-visible {
  outline: 2px solid #0f766e;
  outline-offset: 2px;
}
.ccb-react-root [contenteditable='true']:focus-visible { outline: 2px solid #0f766e; outline-offset: 2px; }

/* F7-C: buscar y reemplazar */
.ccb-search-modal { width: 420px; max-width: 100%; }
.ccb-search-modal label { display: flex; flex-direction: column; gap: 3px; margin-bottom: 8px; font-size: 12px; color: #475569; }
.ccb-search-modal input { padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 6px; font: inherit; font-size: 13px; }
.ccb-search-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px; }
`;
