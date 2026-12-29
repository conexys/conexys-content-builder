import { CommandError, findBlock, renderDocumentToHtml } from '@conexys/content-builder-core';
import type { BlockHtmlRenderer, Editor, EditorChangeEvent } from '@conexys/content-builder-core';
import type { BlockRegistry } from '@conexys/content-builder-schema';

export type DomEditorMode = 'edit' | 'view';

export type DomSelectionKind = 'section' | 'row' | 'column' | 'block';

export interface DomSelection {
  id: string;
  kind: DomSelectionKind;
  blockType?: string;
}

export type DomSelectionListener = (selection: DomSelection | null) => void;

export interface DomEditorOptions {
  /** Modo inicial. `edit` por defecto. */
  mode?: DomEditorMode;
  /** Registro de bloques; por defecto, el del editor. */
  registry?: BlockRegistry;
  /** Renderers HTML personalizados (se pasan al render de core). */
  renderers?: Readonly<Record<string, BlockHtmlRenderer>>;
  /**
   * Saneador de HTML (DOMPurify). Obligatorio en modo edición; opcional en
   * presentación (mismo comportamiento que el export).
   */
  sanitizeHtml?: (html: string) => string;
  /** Variables CSS de tema aplicadas inline al elemento raíz `.ccb-document`. */
  theme?: Readonly<Record<string, string>>;
  /**
   * Tipos de bloque cuyo contenido gestiona un adaptador externo (p. ej. React):
   * la reconciliación actualiza sus atributos pero no su `innerHTML`.
   */
  opaqueBlockTypes?: ReadonlySet<string>;
  /** Dirección del documento (`ltr`/`rtl`); se aplica a `.ccb-document`. */
  dir?: 'ltr' | 'rtl';
  /** Textos de placeholder para edición inline (i18n). */
  placeholders?: { text?: string; heading?: string };
}

/** Atributos que gestiona el editor y no se copian del HTML canónico. */
const EDITOR_ATTRIBUTES = new Set([
  'contenteditable',
  'spellcheck',
  'data-ccb-editable',
  'data-placeholder',
]);

function asElement(target: EventTarget | null): Element | null {
  if (!target || typeof target !== 'object') return null;
  const candidate = target as unknown as Element;
  return typeof candidate.closest === 'function' ? candidate : null;
}

function firstChildWithClass(parent: Element, className: string): Element | null {
  for (const child of Array.from(parent.children)) {
    if (child.classList.contains(className)) return child;
  }
  return null;
}

function syncAttributes(live: Element, next: Element): void {
  for (const attribute of Array.from(live.attributes)) {
    if (EDITOR_ATTRIBUTES.has(attribute.name)) continue;
    if (!next.hasAttribute(attribute.name)) live.removeAttribute(attribute.name);
  }
  for (const attribute of Array.from(next.attributes)) {
    if (EDITOR_ATTRIBUTES.has(attribute.name)) continue;
    if (live.getAttribute(attribute.name) !== attribute.value) {
      live.setAttribute(attribute.name, attribute.value);
    }
  }
}

interface SyncContext {
  /** Todos los nodos vivos con `data-ccb-id` antes de reconciliar. */
  liveById: Map<string, Element>;
}

/**
 * Reconcilia los hijos directos con `data-ccb-id` del padre vivo contra el
 * padre nuevo: reutiliza nodos existentes (también si vienen de otro padre),
 * los mueve, elimina los que faltan y clona los nuevos.
 */
function syncKeyedChildren(
  liveParent: Element,
  nextParent: Element,
  context: SyncContext,
  syncChild: (live: Element, next: Element, context: SyncContext) => void,
): void {
  const nextChildren = Array.from(nextParent.children);
  const nextChildIds = new Set<string>();
  for (const child of nextChildren) {
    const id = child.getAttribute('data-ccb-id');
    if (id) nextChildIds.add(id);
  }

  // Los hijos directos que siguen perteneciendo a este padre; el resto se
  // desengancha (puede reutilizarse en otro padre vía context.liveById).
  const directById = new Map<string, Element>();
  for (const child of Array.from(liveParent.children)) {
    const id = child.getAttribute('data-ccb-id');
    if (id && nextChildIds.has(id)) directById.set(id, child);
    else child.remove();
  }

  let index = 0;
  for (const nextChild of nextChildren) {
    const id = nextChild.getAttribute('data-ccb-id');
    let liveChild: Element | undefined = id ? directById.get(id) : undefined;
    if (!liveChild && id) liveChild = context.liveById.get(id);
    if (liveChild) {
      syncChild(liveChild, nextChild, context);
    } else {
      liveChild = nextChild.cloneNode(true) as Element;
    }
    const currentAtIndex = liveParent.children[index] ?? null;
    if (currentAtIndex !== liveChild) liveParent.insertBefore(liveChild, currentAtIndex);
    index += 1;
  }

  while (liveParent.children.length > index) {
    const extra = liveParent.children[liveParent.children.length - 1];
    if (!extra) break;
    extra.remove();
  }
}

function isEditableEmpty(element: HTMLElement): boolean {
  const text = (element.textContent ?? '').replace(/\u00a0/g, ' ').trim();
  if (text.length > 0) return false;
  return element.querySelector('img, video, iframe, hr') === null;
}

function insertTextAtSelection(editable: HTMLElement, text: string): boolean {
  const document = editable.ownerDocument;
  const selection = document.getSelection();
  if (!selection) return false;

  let range: Range;
  if (selection.rangeCount > 0) {
    const current = selection.getRangeAt(0);
    if (editable.contains(current.commonAncestorContainer)) {
      range = current;
    } else {
      range = document.createRange();
      range.selectNodeContents(editable);
      range.collapse(false);
    }
  } else {
    range = document.createRange();
    range.selectNodeContents(editable);
    range.collapse(false);
  }

  range.deleteContents();
  const textNode = document.createTextNode(text);
  range.insertNode(textNode);
  range.setStartAfter(textNode);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
  return true;
}

function insertHtmlAtSelection(editable: HTMLElement, html: string): boolean {
  const document = editable.ownerDocument;
  const selection = document.getSelection();
  if (!selection) return false;

  let range: Range;
  if (selection.rangeCount > 0) {
    const current = selection.getRangeAt(0);
    if (editable.contains(current.commonAncestorContainer)) {
      range = current;
    } else {
      range = document.createRange();
      range.selectNodeContents(editable);
      range.collapse(false);
    }
  } else {
    range = document.createRange();
    range.selectNodeContents(editable);
    range.collapse(false);
  }

  const template = document.createElement('template');
  template.innerHTML = html;
  const fragment = template.content.cloneNode(true);
  const last = fragment.lastChild;
  range.deleteContents();
  range.insertNode(fragment);
  if (last) {
    const after = document.createRange();
    after.setStartAfter(last);
    after.collapse(true);
    selection.removeAllRanges();
    selection.addRange(after);
  } else {
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
  }
  return true;
}

function textFromHtml(html: string): string {
  const element = document.createElement('div');
  element.innerHTML = html;
  return element.textContent ?? '';
}

function selectionEquals(a: DomSelection | null, b: DomSelection | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.id === b.id && a.kind === b.kind && a.blockType === b.blockType;
}

/**
 * Adaptador DOM vanilla sobre un `Editor`.
 *
 * - Renderiza el documento usando el HTML canónico de `core` y lo reconcilia
 *   por `data-ccb-id` (sin VDOM propio).
 * - En modo edición permite editar inline bloques `text` y `heading`.
 * - La selección y la edición activa son estado del adaptador, no del motor.
 */
export class DomEditor {
  readonly #container: HTMLElement;
  readonly #editor: Editor;
  readonly #registry: BlockRegistry;
  readonly #renderers: Readonly<Record<string, BlockHtmlRenderer>> | undefined;
  readonly #sanitizeHtml: ((html: string) => string) | undefined;
  readonly #selectionListeners = new Set<DomSelectionListener>();
  readonly #unsubscribeEditor: () => void;

  #mode: DomEditorMode;
  #root: HTMLElement | null = null;
  #selection: DomSelection | null = null;
  #editingBlockId: string | null = null;
  #editableDirty = false;
  #committingBlockId: string | null = null;
  #destroyed = false;
  #theme: Readonly<Record<string, string>> | undefined;
  readonly #opaqueBlockTypes: ReadonlySet<string>;
  #placeholders: { text: string; heading: string };
  readonly #themeKeys = new Set<string>();
  #dir: 'ltr' | 'rtl' | undefined;

  constructor(container: HTMLElement, editor: Editor, options: DomEditorOptions = {}) {
    const mode = options.mode ?? 'edit';
    if (mode === 'edit' && !options.sanitizeHtml) {
      throw new Error(
        'DomEditor: sanitizeHtml es obligatorio en modo edición (inyecta DOMPurify)',
      );
    }

    this.#container = container;
    this.#editor = editor;
    this.#registry = options.registry ?? editor.registry;
    this.#renderers = options.renderers;
    this.#sanitizeHtml = options.sanitizeHtml;
    this.#theme = options.theme;
    this.#opaqueBlockTypes = options.opaqueBlockTypes ?? new Set();
    this.#dir = options.dir;
    this.#placeholders = {
      text: options.placeholders?.text ?? 'Escribe un texto…',
      heading: options.placeholders?.heading ?? 'Escribe un título…',
    };
    this.#mode = mode;

    this.#container.replaceChildren();
    this.#unsubscribeEditor = editor.subscribe((event) => this.#handleEditorChange(event));

    this.#container.addEventListener('click', this.#onClick);
    this.#container.addEventListener('focusin', this.#onFocusIn);
    this.#container.addEventListener('focusout', this.#onFocusOut);
    this.#container.addEventListener('input', this.#onInput);
    this.#container.addEventListener('paste', this.#onPaste);
    this.#container.addEventListener('keydown', this.#onKeyDown);

    this.#mount();
  }

  get editor(): Editor {
    return this.#editor;
  }

  get mode(): DomEditorMode {
    return this.#mode;
  }

  get selection(): DomSelection | null {
    return this.#selection;
  }

  /** Cambia entre modo edición y presentación. */
  setMode(mode: DomEditorMode): void {
    if (this.#destroyed || mode === this.#mode) return;
    if (mode === 'edit' && !this.#sanitizeHtml) {
      throw new Error(
        'DomEditor: sanitizeHtml es obligatorio en modo edición (inyecta DOMPurify)',
      );
    }
    this.#flushEditing();
    this.#mode = mode;
    if (mode === 'view') this.#setSelection(null);
    this.#decorate();
    this.#applySelectionClass();
  }

  /** Fuerza una reconciliación con el documento actual del editor. */
  refresh(): void {
    if (this.#destroyed) return;
    this.#reconcile();
  }

  /** Actualiza la dirección del documento (`ltr`/`rtl`). */
  setDir(dir?: 'ltr' | 'rtl'): void {
    if (this.#destroyed || dir === this.#dir) return;
    this.#dir = dir;
    const root = this.#root;
    if (!root) return;
    if (dir) root.setAttribute('dir', dir);
    else root.removeAttribute('dir');
  }

  /** Actualiza los placeholders de edición inline (p. ej. al cambiar de idioma). */
  setPlaceholders(placeholders: { text?: string; heading?: string }): void {
    if (this.#destroyed) return;
    const next = {
      text: placeholders.text ?? 'Escribe un texto…',
      heading: placeholders.heading ?? 'Escribe un título…',
    };
    if (next.text === this.#placeholders.text && next.heading === this.#placeholders.heading) return;
    this.#placeholders = next;
    this.#decorate();
  }

  /** Actualiza las variables CSS de tema aplicadas a la raíz. */
  setTheme(theme?: Readonly<Record<string, string>>): void {
    if (this.#destroyed) return;
    this.#theme = theme;
    this.#applyTheme();
  }

  /** Selecciona un nodo (solo en modo edición). */
  select(selection: DomSelection | null): void {
    if (this.#destroyed) return;
    this.#setSelection(selection);
  }

  /**
   * Confirma la edición inline activa y actualiza el documento. Útil para
   * toolbars de formato que modifican el DOM editable sin quitar el foco.
   */
  commitEditing(): void {
    if (this.#destroyed || this.#mode !== 'edit') return;
    const document = this.#container.ownerDocument;
    const active = document.activeElement;
    let editable = active ? this.#findEditable(active) : null;
    if (!editable) {
      const selection = document.getSelection();
      const anchor = selection?.anchorNode ?? null;
      if (anchor) {
        const target = anchor.nodeType === 3 ? anchor.parentElement : (anchor as Element);
        editable = this.#findEditable(target);
      }
    }
    if (!editable) return;
    const block = this.#blockElementOf(editable);
    const blockId = block?.getAttribute('data-ccb-id');
    if (!blockId) return;
    const kind = editable.getAttribute('data-ccb-editable') === 'heading' ? 'heading' : 'text';
    this.#editableDirty = false;
    this.#commitEditable(editable, blockId, kind);
  }

  /** Suscribe cambios de selección; devuelve la función de baja. */
  subscribeSelection(listener: DomSelectionListener): () => void {
    this.#selectionListeners.add(listener);
    return () => {
      this.#selectionListeners.delete(listener);
    };
  }

  /** Desmonta el editor: confirma edición activa, quita listeners y vacía el contenedor. */
  destroy(): void {
    if (this.#destroyed) return;
    this.#flushEditing();
    this.#destroyed = true;
    this.#unsubscribeEditor();
    this.#container.removeEventListener('click', this.#onClick);
    this.#container.removeEventListener('focusin', this.#onFocusIn);
    this.#container.removeEventListener('focusout', this.#onFocusOut);
    this.#container.removeEventListener('input', this.#onInput);
    this.#container.removeEventListener('paste', this.#onPaste);
    this.#container.removeEventListener('keydown', this.#onKeyDown);
    this.#selection = null;
    this.#selectionListeners.clear();
    this.#root = null;
    this.#editingBlockId = null;
    this.#editableDirty = false;
    this.#container.replaceChildren();
  }

  /* ---------------------------------------------------------------------- */
  /* Render y reconciliación                                                 */
  /* ---------------------------------------------------------------------- */

  #buildHtml(): string {
    return renderDocumentToHtml(this.#editor.document, {
      registry: this.#registry,
      renderers: this.#renderers,
      sanitizeHtml: this.#sanitizeHtml,
      dir: this.#dir,
    });
  }

  #mount(): void {
    const document = this.#container.ownerDocument;
    const holder = document.createElement('div');
    holder.innerHTML = this.#buildHtml();
    const nextRoot = holder.firstElementChild as HTMLElement | null;
    if (!nextRoot) throw new Error('DomEditor: el documento no ha generado una raíz');
    this.#root = nextRoot;
    this.#container.replaceChildren(nextRoot);
    this.#decorate();
    this.#applySelectionClass();
  }

  #reconcile(): void {
    const liveRoot =
      this.#root && this.#root.parentElement === this.#container ? this.#root : null;
    if (!liveRoot) {
      this.#mount();
      return;
    }

    const document = this.#container.ownerDocument;
    const holder = document.createElement('div');
    holder.innerHTML = this.#buildHtml();
    const nextRoot = holder.firstElementChild as HTMLElement | null;
    if (!nextRoot) return;

    const liveById = new Map<string, Element>();
    for (const element of Array.from(liveRoot.querySelectorAll('[data-ccb-id]'))) {
      const id = element.getAttribute('data-ccb-id');
      if (id && !liveById.has(id)) liveById.set(id, element);
    }
    const context: SyncContext = { liveById };
    this.#syncRoot(liveRoot, nextRoot, context);
    this.#pruneEditingState();
    this.#decorate();
    this.#pruneSelection();
    this.#applySelectionClass();
  }

  #handleEditorChange(event: EditorChangeEvent): void {
    if (this.#destroyed) return;
    if (
      event.source === 'dispatch' &&
      event.command?.type === 'block/update' &&
      this.#committingBlockId !== null &&
      event.command.blockId === this.#committingBlockId
    ) {
      // El DOM ya refleja el contenido recién confirmado por el propio editor.
      return;
    }
    this.#reconcile();
  }

  #syncRoot(live: HTMLElement, next: HTMLElement, context: SyncContext): void {
    syncAttributes(live, next);
    syncKeyedChildren(live, next, context, (liveSection, nextSection, ctx) =>
      this.#syncSection(liveSection, nextSection, ctx),
    );
  }

  #syncSection(live: Element, next: Element, context: SyncContext): void {
    syncAttributes(live, next);
    const liveInner = firstChildWithClass(live, 'ccb-section__inner');
    const nextInner = firstChildWithClass(next, 'ccb-section__inner');
    if (!liveInner || !nextInner) {
      if (live.innerHTML !== next.innerHTML) live.innerHTML = next.innerHTML;
      return;
    }
    syncAttributes(liveInner, nextInner);
    syncKeyedChildren(liveInner, nextInner, context, (liveRow, nextRow, ctx) =>
      this.#syncRow(liveRow, nextRow, ctx),
    );
  }

  #syncRow(live: Element, next: Element, context: SyncContext): void {
    syncAttributes(live, next);
    syncKeyedChildren(live, next, context, (liveColumn, nextColumn, ctx) =>
      this.#syncColumn(liveColumn, nextColumn, ctx),
    );
  }

  #syncColumn(live: Element, next: Element, context: SyncContext): void {
    syncAttributes(live, next);
    syncKeyedChildren(live, next, context, (liveBlock, nextBlock, ctx) =>
      this.#syncBlock(liveBlock, nextBlock, ctx),
    );
  }

  #syncBlock(live: Element, next: Element, _context: SyncContext): void {
    syncAttributes(live, next);
    const type = next.getAttribute('data-ccb-type');
    if (type && this.#opaqueBlockTypes.has(type)) return;
    const id = live.getAttribute('data-ccb-id');
    const active = this.#container.ownerDocument.activeElement;
    const isEditing =
      (type === 'text' || type === 'heading') &&
      (id === this.#editingBlockId || (active !== null && live.contains(active)));
    if (isEditing) return;
    if (live.innerHTML !== next.innerHTML) live.innerHTML = next.innerHTML;
  }

  /* ---------------------------------------------------------------------- */
  /* Decoración de edición                                                   */
  /* ---------------------------------------------------------------------- */

  #decorate(): void {
    const root = this.#root;
    if (!root) return;
    const edit = this.#mode === 'edit';
    root.classList.toggle('ccb-editor--edit', edit);

    if (!edit) {
      this.#stripEditorAttributes(root);
      this.#applyTheme();
      return;
    }

    // Limpia atributos de edición que hayan quedado en nodos que ya no son editables.
    for (const element of Array.from(root.querySelectorAll<HTMLElement>('[data-ccb-editable]'))) {
      if (!this.#isAllowedEditable(element)) {
        this.#removeEditorAttributes(element);
      }
    }

    for (const block of Array.from(
      root.querySelectorAll<HTMLElement>('.ccb-block--text'),
    )) {
      if (block.getAttribute('data-ccb-editable') !== 'text') {
        block.setAttribute('contenteditable', 'true');
        block.setAttribute('spellcheck', 'true');
        block.setAttribute('data-ccb-editable', 'text');
      }
      if (block.getAttribute('data-placeholder') !== this.#placeholders.text) {
        block.setAttribute('data-placeholder', this.#placeholders.text);
      }
      block.classList.toggle('ccb-editable--empty', isEditableEmpty(block));
    }

    const headings = root.querySelectorAll<HTMLElement>(
      '.ccb-block--heading h1, .ccb-block--heading h2, .ccb-block--heading h3, ' +
        '.ccb-block--heading h4, .ccb-block--heading h5, .ccb-block--heading h6',
    );
    for (const heading of Array.from(headings)) {
      if (heading.getAttribute('data-ccb-editable') !== 'heading') {
        heading.setAttribute('contenteditable', 'true');
        heading.setAttribute('spellcheck', 'true');
        heading.setAttribute('data-ccb-editable', 'heading');
      }
      if (heading.getAttribute('data-placeholder') !== this.#placeholders.heading) {
        heading.setAttribute('data-placeholder', this.#placeholders.heading);
      }
      heading.classList.toggle('ccb-editable--empty', isEditableEmpty(heading));
    }

    for (const stale of Array.from(
      root.querySelectorAll<HTMLElement>('.ccb-editable--empty:not([data-ccb-editable])'),
    )) {
      stale.classList.remove('ccb-editable--empty');
    }

    this.#applyTheme();
  }

  #applyTheme(): void {
    const root = this.#root;
    if (!root) return;
    for (const key of this.#themeKeys) root.style.removeProperty(key);
    this.#themeKeys.clear();
    if (!this.#theme) return;
    for (const [key, value] of Object.entries(this.#theme)) {
      if (!/^--[a-z0-9-]+$/i.test(key)) continue;
      if (/[;{}<>]/.test(value)) continue;
      root.style.setProperty(key, value.trim());
      this.#themeKeys.add(key);
    }
  }

  #isAllowedEditable(element: HTMLElement): boolean {
    const kind = element.getAttribute('data-ccb-editable');
    if (kind === 'text') {
      return element.classList.contains('ccb-block--text') && element.classList.contains('ccb-block');
    }
    if (kind === 'heading') {
      return (
        /^H[1-6]$/.test(element.tagName) &&
        element.closest('.ccb-block--heading') !== null
      );
    }
    return false;
  }

  #stripEditorAttributes(root: HTMLElement): void {
    for (const element of Array.from(
      root.querySelectorAll<HTMLElement>(
        '[contenteditable], [data-ccb-editable], [data-placeholder], [spellcheck]',
      ),
    )) {
      this.#removeEditorAttributes(element);
    }
    for (const element of Array.from(
      root.querySelectorAll<HTMLElement>('.ccb-selected, .ccb-editable--empty'),
    )) {
      element.classList.remove('ccb-selected', 'ccb-editable--empty');
    }
  }

  #removeEditorAttributes(element: HTMLElement): void {
    element.removeAttribute('contenteditable');
    element.removeAttribute('spellcheck');
    element.removeAttribute('data-ccb-editable');
    element.removeAttribute('data-placeholder');
    element.classList.remove('ccb-editable--empty');
  }

  #pruneEditingState(): void {
    if (!this.#editingBlockId) return;
    const active = this.#container.ownerDocument.activeElement;
    const activeEditable = active ? this.#findEditable(active) : null;
    const blockGone = !findBlock(this.#editor.document, this.#editingBlockId);
    if (blockGone || !activeEditable) {
      this.#editingBlockId = null;
      this.#editableDirty = false;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Selección                                                               */
  /* ---------------------------------------------------------------------- */

  #setSelection(selection: DomSelection | null): void {
    const normalized =
      selection && this.#mode === 'edit' && this.#findElementById(selection.id)
        ? selection
        : null;
    if (selectionEquals(this.#selection, normalized)) {
      this.#applySelectionClass();
      return;
    }
    this.#selection = normalized;
    this.#applySelectionClass();
    for (const listener of [...this.#selectionListeners]) listener(this.#selection);
  }

  #applySelectionClass(): void {
    const root = this.#root;
    if (!root) return;
    for (const element of Array.from(root.querySelectorAll('.ccb-selected'))) {
      element.classList.remove('ccb-selected');
    }
    if (this.#mode !== 'edit' || !this.#selection) return;
    const element = this.#findElementById(this.#selection.id);
    if (element) element.classList.add('ccb-selected');
  }

  #pruneSelection(): void {
    if (!this.#selection) return;
    if (this.#mode !== 'edit' || !this.#findElementById(this.#selection.id)) {
      this.#setSelection(null);
    }
  }

  #findElementById(id: string): HTMLElement | null {
    const root = this.#root;
    if (!root) return null;
    for (const element of Array.from(root.querySelectorAll<HTMLElement>('[data-ccb-id]'))) {
      if (element.getAttribute('data-ccb-id') === id) return element;
    }
    return null;
  }

  #describeSelection(element: Element): DomSelection | null {
    const id = element.getAttribute('data-ccb-id');
    if (!id) return null;
    if (element.classList.contains('ccb-block')) {
      const blockType = element.getAttribute('data-ccb-type');
      return blockType ? { id, kind: 'block', blockType } : { id, kind: 'block' };
    }
    if (element.classList.contains('ccb-column')) return { id, kind: 'column' };
    if (element.classList.contains('ccb-row')) return { id, kind: 'row' };
    if (element.classList.contains('ccb-section')) return { id, kind: 'section' };
    return null;
  }

  /* ---------------------------------------------------------------------- */
  /* Edición inline                                                          */
  /* ---------------------------------------------------------------------- */

  #findEditable(target: EventTarget | null): HTMLElement | null {
    const element = asElement(target);
    if (!element) return null;
    const editable = element.closest('[data-ccb-editable]') as HTMLElement | null;
    if (!editable || !this.#root?.contains(editable)) return null;
    return editable;
  }

  #blockElementOf(editable: HTMLElement): HTMLElement | null {
    return editable.closest('[data-ccb-type]') as HTMLElement | null;
  }

  #flushEditing(): void {
    const active = this.#container.ownerDocument.activeElement;
    if (active && this.#root?.contains(active)) {
      const editable = this.#findEditable(active);
      if (editable) {
        const block = this.#blockElementOf(editable);
        const blockId = block?.getAttribute('data-ccb-id') ?? null;
        const dirty = this.#editableDirty;
        const kind = editable.getAttribute('data-ccb-editable') === 'heading' ? 'heading' : 'text';
        this.#editingBlockId = null;
        this.#editableDirty = false;
        if (dirty && blockId) this.#commitEditable(editable, blockId, kind);
        if (typeof (active as HTMLElement).blur === 'function') (active as HTMLElement).blur();
        return;
      }
    }
    this.#editingBlockId = null;
    this.#editableDirty = false;
  }

  #commitEditable(editable: HTMLElement, blockId: string, kind: 'text' | 'heading'): void {
    const location = findBlock(this.#editor.document, blockId);
    if (!location) return;
    const block = location.block;

    if (kind === 'text') {
      if (block.type !== 'text') return;
      const raw = isEditableEmpty(editable) ? '' : editable.innerHTML;
      const sanitize = this.#sanitizeHtml;
      const clean = sanitize ? sanitize(raw) : raw;
      if (editable.innerHTML !== clean) editable.innerHTML = clean;
      // El esquema del bloque text garantiza que `html` es string.
      const current = block.props['html'] as string;
      if (clean === current) return;
      this.#dispatchPropsUpdate(blockId, { html: clean });
      return;
    }

    if (block.type !== 'heading') return;
    const text = (editable.textContent ?? '')
      .replace(/\u00a0/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if ((editable.textContent ?? '') !== text) editable.textContent = text;
    // El esquema del bloque heading garantiza que `text` es string.
    const current = block.props['text'] as string;
    if (text === current) return;
    this.#dispatchPropsUpdate(blockId, { text });
  }

  #dispatchPropsUpdate(blockId: string, props: Record<string, unknown>): void {
    this.#committingBlockId = blockId;
    try {
      this.#editor.dispatch({ type: 'block/update', blockId, props });
    } catch (error) {
      if (!(error instanceof CommandError && error.code === 'NOT_FOUND')) throw error;
    } finally {
      this.#committingBlockId = null;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Eventos DOM                                                             */
  /* ---------------------------------------------------------------------- */

  #onClick = (event: Event): void => {
    if (this.#mode !== 'edit') return;
    const target = asElement(event.target);
    if (!target) return;
    if (target.closest('a')) event.preventDefault();
    const node = target.closest('[data-ccb-id]');
    if (!node || !this.#root?.contains(node)) return;
    const selection = this.#describeSelection(node);
    if (selection) this.#setSelection(selection);
  };

  #onFocusIn = (event: Event): void => {
    if (this.#mode !== 'edit') return;
    const editable = this.#findEditable(event.target);
    if (!editable) return;
    const block = this.#blockElementOf(editable);
    const id = block?.getAttribute('data-ccb-id');
    if (!block || !id) return;
    this.#editingBlockId = id;
    this.#editableDirty = false;
    const selection = this.#describeSelection(block);
    if (selection) this.#setSelection(selection);
  };

  #onFocusOut = (event: Event): void => {
    if (this.#mode !== 'edit') return;
    const editable = this.#findEditable(event.target);
    if (!editable) return;
    const related = (event as FocusEvent).relatedTarget as Node | null;
    if (related && editable.contains(related)) return;

    const block = this.#blockElementOf(editable);
    const blockId = block?.getAttribute('data-ccb-id');
    if (!blockId || this.#editingBlockId !== blockId) return;

    const dirty = this.#editableDirty;
    this.#editingBlockId = null;
    this.#editableDirty = false;
    if (!dirty) return;
    const kind = editable.getAttribute('data-ccb-editable') === 'heading' ? 'heading' : 'text';
    this.#commitEditable(editable, blockId, kind);
  };

  #onInput = (event: Event): void => {
    if (this.#mode !== 'edit') return;
    const editable = this.#findEditable(event.target);
    if (!editable) return;
    this.#editableDirty = true;
    editable.classList.toggle('ccb-editable--empty', isEditableEmpty(editable));
  };

  #onPaste = (event: Event): void => {
    if (this.#mode !== 'edit') return;
    const editable = this.#findEditable(event.target);
    if (!editable) return;
    const pasteEvent = event as ClipboardEvent;
    event.preventDefault();
    const html = pasteEvent.clipboardData?.getData('text/html') ?? '';
    const plain = pasteEvent.clipboardData?.getData('text/plain') ?? '';
    const isHeading = editable.getAttribute('data-ccb-editable') === 'heading';
    let inserted = false;

    if (isHeading) {
      const text = plain || textFromHtml(html);
      if (text) inserted = insertTextAtSelection(editable, text);
    } else if (html.trim()) {
      const clean = this.#sanitizeHtml ? this.#sanitizeHtml(html) : '';
      if (clean && insertHtmlAtSelection(editable, clean)) {
        inserted = true;
      } else if (plain) {
        inserted = insertTextAtSelection(editable, plain);
      }
    } else if (plain) {
      inserted = insertTextAtSelection(editable, plain);
    }

    if (!inserted) return;
    this.#editableDirty = true;
    editable.classList.toggle('ccb-editable--empty', isEditableEmpty(editable));
  };

  #onKeyDown = (event: Event): void => {
    if (this.#mode !== 'edit') return;
    const editable = this.#findEditable(event.target);
    if (!editable) return;
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.key === 'Enter' && editable.getAttribute('data-ccb-editable') === 'heading') {
      keyboardEvent.preventDefault();
      return;
    }
    if (keyboardEvent.key === 'Escape') {
      keyboardEvent.preventDefault();
      editable.blur();
    }
  };
}
