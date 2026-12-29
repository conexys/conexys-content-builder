import { BASE_CSS } from '@conexys/content-builder-core';

/** Reglas propias del editor (no forman parte del export de presentación). */
export const EDITOR_ONLY_CSS = `/* Estados de edición (ccb-editor) */
.ccb-editor--edit .ccb-block { position: relative; }
.ccb-editor--edit .ccb-block:not(.ccb-selected):hover {
  outline: 1px dashed rgba(37, 99, 235, 0.45);
  outline-offset: 4px;
}
.ccb-editor--edit [data-ccb-id].ccb-selected {
  outline: 2px solid var(--ccb-color-accent);
  outline-offset: 4px;
}
.ccb-editor--edit [data-ccb-editable] {
  outline: none;
  cursor: text;
  caret-color: var(--ccb-color-accent);
}
.ccb-editor--edit .ccb-block--text[contenteditable="true"] {
  min-height: 1.65em;
}
.ccb-editor--edit [data-ccb-editable].ccb-editable--empty::before {
  content: attr(data-placeholder);
  color: var(--ccb-color-muted);
  opacity: 0.65;
  font-weight: 400;
  pointer-events: none;
}
.ccb-editor--edit .ccb-block--button a,
.ccb-editor--edit .ccb-block--image a,
.ccb-editor--edit .ccb-block--image img {
  pointer-events: none;
}
.ccb-editor--edit .ccb-block--image img {
  user-select: none;
  -webkit-user-drag: none;
}
.ccb-editor--edit .ccb-block--text a {
  cursor: text;
}
`;

/** Hoja de estilos completa para una página con el editor: base + estados. */
export const EDITOR_CSS = `${BASE_CSS}\n${EDITOR_ONLY_CSS}`;
