import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import DOMPurify from 'dompurify';
import { Editor, createSection } from '@conexys/content-builder-core';
import { DomEditor } from '../src/index.js';
import type { DomEditorOptions, DomSelection } from '../src/index.js';
import { makeDocument, makeUnsafeDocument } from './fixtures.js';

const sanitizeHtml = (html: string): string =>
  String(DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }));

let container: HTMLDivElement;
let editor: Editor;
let active: DomEditor | null = null;

beforeEach(() => {
  document.body.innerHTML = '';
  container = document.createElement('div');
  document.body.append(container);
  editor = new Editor(makeDocument());
});

afterEach(() => {
  active?.destroy();
  active = null;
  document.body.innerHTML = '';
});

function mount(options: DomEditorOptions = {}): DomEditor {
  active = new DomEditor(container, editor, { sanitizeHtml, ...options });
  return active;
}

function el<T extends Element = HTMLElement>(selector: string): T {
  const found = container.querySelector<T>(selector);
  if (!found) throw new Error(`No existe el elemento: ${selector}`);
  return found;
}

function block(id: string): HTMLElement {
  return el<HTMLElement>(`[data-ccb-id="${id}"]`);
}

function beginEdit(editable: HTMLElement): void {
  editable.focus();
  editable.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
}

function commitEdit(editable: HTMLElement): void {
  editable.dispatchEvent(new Event('input', { bubbles: true }));
  editable.blur();
  editable.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
}

describe('DomEditor: montaje y modos', () => {
  it('renderiza el documento completo en modo edición', () => {
    mount();
    const root = el('.ccb-document');
    expect(root.classList.contains('ccb-editor--edit')).toBe(true);
    expect(container.querySelectorAll('.ccb-section')).toHaveLength(1);
    expect(container.querySelectorAll('.ccb-row')).toHaveLength(1);
    expect(container.querySelectorAll('.ccb-column')).toHaveLength(2);
    expect(container.querySelectorAll('.ccb-block')).toHaveLength(7);
    expect(block('b-text').textContent).toBe('Hola mundo');
    expect(block('b-text').querySelector('strong')?.textContent).toBe('mundo');
    expect(block('b-heading').querySelector('h2')?.textContent).toBe('Título');
    expect(block('b-image').querySelector('img')?.getAttribute('src')).toBe(
      'https://example.com/a.png',
    );
    expect(block('b-image').querySelector('figcaption')?.textContent).toBe('Pie');
    expect(block('b-button').querySelector('a')?.getAttribute('href')).toBe(
      'https://example.com',
    );
    expect(block('b-divider').querySelector('hr')).not.toBeNull();
    expect(block('b-spacer').getAttribute('style')).toContain('height:16px');
    expect(block('b-html').innerHTML).toContain('<p class="aviso">Aviso <b>legal</b></p>');
  });

  it('vacía el contenedor antes de montar', () => {
    const previous = document.createElement('span');
    previous.textContent = 'viejo';
    container.append(previous);
    mount();
    expect(container.firstElementChild?.classList.contains('ccb-document')).toBe(true);
    expect(container.querySelector('span')).toBeNull();
  });

  it('en modo presentación no hay atributos de edición ni selección', () => {
    const dom = mount({ mode: 'view' });
    expect(el('.ccb-document').classList.contains('ccb-editor--edit')).toBe(false);
    expect(container.querySelector('[contenteditable]')).toBeNull();
    expect(container.querySelector('[data-ccb-editable]')).toBeNull();
    expect(container.querySelector('[data-placeholder]')).toBeNull();
    block('b-text').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dom.selection).toBeNull();
    expect(container.querySelector('.ccb-selected')).toBeNull();
  });

  it('exige sanitizeHtml en modo edición y lo permite omitir en presentación', () => {
    expect(() => new DomEditor(container, editor)).toThrow('sanitizeHtml');

    active = new DomEditor(container, editor, { mode: 'view' });
    const view = active;
    expect(container.querySelector('.ccb-block--text')?.innerHTML).toContain(
      '&lt;p&gt;Hola',
    );
    expect(container.querySelector('[data-ccb-id="b-html"]')).toBeNull();
    expect(() => view.setMode('edit')).toThrow('sanitizeHtml');
  });

  it('aplana el contenido peligroso con el sanitizador', () => {
    editor = new Editor(makeUnsafeDocument());
    mount();
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(container.querySelector('[onclick]')).toBeNull();
    expect(block('b-unsafe-text').innerHTML).toContain('Hola');
    expect(block('b-unsafe-text').innerHTML).not.toContain('script');
    expect(block('b-unsafe-html').innerHTML).toContain('Aviso');
  });

  it('cambia entre edición y presentación conservando el contenido', () => {
    const dom = mount();
    expect(container.querySelector('[contenteditable]')).not.toBeNull();

    dom.setMode('view');
    expect(dom.mode).toBe('view');
    expect(el('.ccb-document').classList.contains('ccb-editor--edit')).toBe(false);
    expect(container.querySelector('[contenteditable]')).toBeNull();
    expect(container.querySelector('.ccb-selected')).toBeNull();

    dom.setMode('edit');
    expect(dom.mode).toBe('edit');
    expect(el('.ccb-document').classList.contains('ccb-editor--edit')).toBe(true);
    expect(el('.ccb-block--text').getAttribute('contenteditable')).toBe('true');
    expect(el('.ccb-block--heading h2').getAttribute('contenteditable')).toBe('true');
    expect(dom.selection).toBeNull();
  });
});

describe('DomEditor: selección', () => {
  it('selecciona bloque, columna, fila y sección por clic', () => {
    const dom = mount();
    const seen: Array<DomSelection | null> = [];
    dom.subscribeSelection((selection) => seen.push(selection));

    block('b-text').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dom.selection).toEqual({ id: 'b-text', kind: 'block', blockType: 'text' });
    expect(block('b-text').classList.contains('ccb-selected')).toBe(true);

    el('.ccb-block--text p').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dom.selection?.id).toBe('b-text');

    block('c1').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dom.selection).toEqual({ id: 'c1', kind: 'column' });
    expect(block('c1').classList.contains('ccb-selected')).toBe(true);
    expect(block('b-text').classList.contains('ccb-selected')).toBe(false);

    block('r1').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dom.selection).toEqual({ id: 'r1', kind: 'row' });

    block('s1').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dom.selection).toEqual({ id: 's1', kind: 'section' });

    expect(seen.map((selection) => selection?.kind)).toEqual([
      'block',
      'column',
      'row',
      'section',
    ]);
  });

  it('evita la navegación de enlaces en modo edición y selecciona su bloque', () => {
    const dom = mount();
    const anchor = block('b-button').querySelector('a');
    expect(anchor).not.toBeNull();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    anchor!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(dom.selection).toEqual({ id: 'b-button', kind: 'block', blockType: 'button' });
  });

  it('permite seleccionar, limpiar y desuscribirse', () => {
    const dom = mount();
    const seen: Array<DomSelection | null> = [];
    const unsubscribe = dom.subscribeSelection((selection) => seen.push(selection));

    dom.select({ id: 'b-heading', kind: 'block', blockType: 'heading' });
    expect(dom.selection?.id).toBe('b-heading');
    dom.select({ id: 'no-existe', kind: 'block' });
    expect(dom.selection).toBeNull();
    expect(container.querySelector('.ccb-selected')).toBeNull();

    unsubscribe();
    dom.select({ id: 'b-heading', kind: 'block', blockType: 'heading' });
    expect(seen).toHaveLength(2); // heading y null; la última no notifica
    dom.select(null);
    expect(dom.selection).toBeNull();
  });

  it('mantiene la selección tras reconciliar y la limpia si el nodo desaparece', () => {
    const dom = mount();
    dom.select({ id: 'b-text', kind: 'block', blockType: 'text' });

    editor.dispatch({ type: 'block/update', blockId: 'b-heading', props: { text: 'Otro' } });
    expect(dom.selection?.id).toBe('b-text');
    expect(block('b-text').classList.contains('ccb-selected')).toBe(true);

    const newBlock = editor.insertBlock('c1', 'text', { props: { html: '' } });
    dom.select({ id: newBlock.id, kind: 'block', blockType: 'text' });
    editor.dispatch({ type: 'block/remove', blockId: newBlock.id });
    expect(dom.selection).toBeNull();
  });

  it('ignora clics en modo presentación', () => {
    const dom = mount();
    dom.setMode('view');
    block('b-text').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dom.selection).toBeNull();
  });
});

describe('DomEditor: edición inline', () => {
  it('prepara los bloques de texto y título como editables con placeholder', () => {
    mount();
    const text = el('.ccb-block--text');
    expect(text.getAttribute('contenteditable')).toBe('true');
    expect(text.getAttribute('data-ccb-editable')).toBe('text');
    expect(text.getAttribute('data-placeholder')).toBe('Escribe un texto…');

    const heading = el('.ccb-block--heading h2');
    expect(heading.getAttribute('contenteditable')).toBe('true');
    expect(heading.getAttribute('data-ccb-editable')).toBe('heading');
    expect(heading.getAttribute('data-placeholder')).toBe('Escribe un título…');

    expect(block('b-image').getAttribute('contenteditable')).toBeNull();
    expect(block('b-button').getAttribute('contenteditable')).toBeNull();
  });

  it('marca bloques vacíos para el placeholder', () => {
    editor = new Editor(makeDocument());
    const inserted = editor.insertBlock('c1', 'text', { props: { html: '' } });
    mount();
    const empty = block(inserted.id);
    expect(empty.classList.contains('ccb-editable--empty')).toBe(true);
    expect(el('.ccb-block--text').classList.contains('ccb-editable--empty')).toBe(false);
  });

  it('confirma la edición de un texto al salir del bloque y actualiza el documento', () => {
    const dom = mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    expect(dom.selection).toEqual({ id: 'b-text', kind: 'block', blockType: 'text' });

    editable.innerHTML = '<p>Hola <strong>editado</strong></p>';
    commitEdit(editable);

    const updated = editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[0]!;
    expect(updated.props['html']).toBe('<p>Hola <strong>editado</strong></p>');
    expect(editor.revision).toBe(1);
    expect(editor.canUndo).toBe(true);
    expect(block('b-text')).toBe(editable);
    expect(editable.innerHTML).toBe('<p>Hola <strong>editado</strong></p>');

    editor.undo();
    expect(block('b-text')).toBe(editable);
    expect(editable.innerHTML).toBe('<p>Hola <strong>mundo</strong></p>');

    editor.redo();
    expect(editable.innerHTML).toBe('<p>Hola <strong>editado</strong></p>');
  });

  it('confirma la edición de un título normalizando espacios y conserva sus props', () => {
    mount();
    const heading = el<HTMLElement>('.ccb-block--heading h2');
    beginEdit(heading);
    heading.textContent = '  Nuevo   título  ';
    commitEdit(heading);

    const updated = editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[1]!;
    expect(updated.props).toEqual({
      text: 'Nuevo título',
      level: 2,
      align: 'left',
    });
    expect(heading.textContent).toBe('Nuevo título');
  });

  it('no despacha nada si no ha habido cambios', () => {
    mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    editable.blur();
    editable.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    expect(editor.revision).toBe(0);
    expect(editor.canUndo).toBe(false);
  });

  it('un texto vacío se guarda como cadena vacía y muestra el placeholder', () => {
    mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    editable.innerHTML = '<br>';
    commitEdit(editable);

    const updated = editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[0]!;
    expect(updated.props['html']).toBe('');
    expect(editable.innerHTML).toBe('');
    expect(editable.classList.contains('ccb-editable--empty')).toBe(true);
  });

  it('sanea el HTML confirmado y elimina contenido peligroso', () => {
    mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    editable.innerHTML =
      '<p>Hola <strong>sí</strong></p><script>window.__xss = 1</script><img src="x" onerror="alert(1)">';
    commitEdit(editable);

    const html = editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props['html'];
    expect(html).toContain('<strong>sí</strong>');
    expect(html).not.toContain('script');
    expect(html).not.toContain('onerror');
    expect(container.querySelector('script')).toBeNull();
    expect(editable.innerHTML).not.toContain('onerror');
  });

  it('pega solo texto plano (sin interpretar HTML)', () => {
    mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    const range = document.createRange();
    range.selectNodeContents(editable);
    range.collapse(false);
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);

    const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(pasteEvent, 'clipboardData', {
      value: {
        getData: (type: string) => (type === 'text/plain' ? '<b>pegado</b>' : ''),
      },
    });
    editable.dispatchEvent(pasteEvent);
    expect(pasteEvent.defaultPrevented).toBe(true);
    expect(editable.querySelector('b')).toBeNull();
    expect(editable.textContent).toContain('<b>pegado</b>');

    editable.blur();
    editable.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    const html = editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props['html'];
    expect(html).toContain('&lt;b&gt;pegado&lt;/b&gt;');
    expect(html).not.toContain('<b>pegado</b>');
  });

  it('evita saltos de línea en títulos y permite salir con Escape', () => {
    mount();
    const heading = el<HTMLElement>('.ccb-block--heading h2');
    beginEdit(heading);

    const enterEvent = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    heading.dispatchEvent(enterEvent);
    expect(enterEvent.defaultPrevented).toBe(true);

    heading.textContent = 'Con Escape';
    heading.dispatchEvent(new Event('input', { bubbles: true }));
    const escapeEvent = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    heading.dispatchEvent(escapeEvent);
    expect(escapeEvent.defaultPrevented).toBe(true);
    expect(editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[1]!.props['text']).toBe(
      'Con Escape',
    );
  });

  it('confirma al cambiar de modo desde una edición activa', () => {
    const dom = mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    editable.innerHTML = '<p>Antes de presentación</p>';
    editable.dispatchEvent(new Event('input', { bubbles: true }));

    dom.setMode('view');
    expect(editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props['html']).toBe(
      '<p>Antes de presentación</p>',
    );
    expect(dom.mode).toBe('view');
    expect(dom.selection).toBeNull();
  });

  it('confirma la edición activa al destruir el editor', () => {
    const dom = mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    editable.innerHTML = '<p>Antes de destruir</p>';
    editable.dispatchEvent(new Event('input', { bubbles: true }));

    dom.destroy();
    expect(editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props['html']).toBe(
      '<p>Antes de destruir</p>',
    );
    expect(container.childElementCount).toBe(0);
  });
});

describe('DomEditor: reconciliación incremental', () => {
  it('reutiliza nodos por data-ccb-id al actualizar contenido, insertar, mover y eliminar', () => {
    mount();
    const textEl = block('b-text');
    const headingWrapper = block('b-heading');
    const sectionEl = block('s1');

    editor.dispatch({ type: 'block/update', blockId: 'b-heading', props: { text: 'Otro' } });
    expect(block('b-heading')).toBe(headingWrapper);
    expect(headingWrapper.querySelector('h2')?.textContent).toBe('Otro');
    expect(block('b-text')).toBe(textEl);
    expect(textEl.innerHTML).toBe('<p>Hola <strong>mundo</strong></p>');

    editor.dispatch({
      type: 'block/update',
      blockId: 'b-text',
      props: { html: '<p>Cambiado</p>' },
    });
    expect(block('b-text')).toBe(textEl);
    expect(textEl.innerHTML).toBe('<p>Cambiado</p>');

    const newBlock = editor.insertBlock('c1', 'text', { props: { html: '' } });
    const c1 = block('c1');
    expect(
      Array.from(c1.querySelectorAll(':scope > .ccb-block')).map((element) =>
        element.getAttribute('data-ccb-id'),
      ),
    ).toEqual(['b-text', 'b-heading', newBlock.id]);
    expect(block(newBlock.id).getAttribute('contenteditable')).toBe('true');
    expect(block(newBlock.id).classList.contains('ccb-editable--empty')).toBe(true);
    expect(block('b-text')).toBe(textEl);

    editor.dispatch({
      type: 'block/move',
      blockId: 'b-text',
      toColumnId: 'c2',
      toIndex: 0,
    });
    const c2 = block('c2');
    expect(
      Array.from(c2.querySelectorAll(':scope > .ccb-block')).map((element) =>
        element.getAttribute('data-ccb-id'),
      ),
    ).toEqual(['b-text', 'b-image', 'b-button', 'b-divider', 'b-spacer', 'b-html']);
    expect(block('b-text')).toBe(textEl);

    editor.dispatch({ type: 'block/remove', blockId: 'b-heading' });
    expect(container.querySelector('[data-ccb-id="b-heading"]')).toBeNull();

    const addedSection = createSection({ id: 's2', rows: [] });
    editor.dispatch({ type: 'section/insert', section: addedSection });
    expect(container.querySelectorAll('.ccb-section')).toHaveLength(2);
    expect(block('s1')).toBe(sectionEl);
  });

  it('respeta el bloque en edición cuando cambia otro bloque', () => {
    const dom = mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    editable.innerHTML = '<p>Escribiendo…</p>';
    editable.dispatchEvent(new Event('input', { bubbles: true }));

    editor.dispatch({ type: 'block/update', blockId: 'b-heading', props: { text: 'Otro' } });
    expect(block('b-text')).toBe(editable);
    expect(editable.innerHTML).toBe('<p>Escribiendo…</p>');
    expect(block('b-heading').querySelector('h2')?.textContent).toBe('Otro');
    expect(document.activeElement).toBe(editable);
    expect(dom.selection?.id).toBe('b-text');

    commitEdit(editable);
    expect(editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props['html']).toBe(
      '<p>Escribiendo…</p>',
    );
  });

  it('redibuja el contenido de un bloque que no se está editando aunque esté seleccionado', () => {
    const dom = mount();
    dom.select({ id: 'b-text', kind: 'block', blockType: 'text' });
    const textEl = block('b-text');

    editor.dispatch({
      type: 'block/update',
      blockId: 'b-text',
      props: { html: '<p>Otro contenido</p>' },
    });
    expect(block('b-text')).toBe(textEl);
    expect(textEl.innerHTML).toBe('<p>Otro contenido</p>');
    expect(textEl.classList.contains('ccb-selected')).toBe(true);
  });

  it('refresh fuerza la sincronización con el documento', () => {
    const dom = mount();
    dom.refresh();
    expect(container.querySelectorAll('.ccb-block')).toHaveLength(7);
  });
});

describe('DomEditor: destrucción y renderers', () => {
  it('al destruir quita listeners, vacía el contenedor e ignora cambios posteriores', () => {
    const dom = mount();
    const seen: Array<DomSelection | null> = [];
    dom.subscribeSelection((selection) => seen.push(selection));
    dom.select({ id: 'b-text', kind: 'block', blockType: 'text' });
    dom.destroy();

    expect(container.childElementCount).toBe(0);
    expect(dom.selection).toBeNull();
    editor.dispatch({ type: 'block/update', blockId: 'b-text', props: { html: '<p>x</p>' } });
    expect(container.childElementCount).toBe(0);
    dom.refresh();
    dom.select({ id: 'b-text', kind: 'block' });
    dom.setMode('view');
    expect(dom.mode).toBe('edit');
    expect(container.childElementCount).toBe(0);
  });

  it('pasa renderers personalizados al render de core', () => {
    mount({
      renderers: {
        heading: (headingBlock) => `<div class="custom-heading">${headingBlock.id}</div>`,
      },
    });
    expect(el('.custom-heading').textContent).toBe('b-heading');
    expect(container.querySelector('.ccb-block--heading')).toBeNull();
  });
});

describe('DomEditor: casos límite de cobertura funcional', () => {
  it('se remonta si el contenedor se vacía por fuera', () => {
    mount();
    container.replaceChildren();
    editor.dispatch({ type: 'block/update', blockId: 'b-heading', props: { text: 'Remontado' } });
    expect(container.querySelector('.ccb-document')).not.toBeNull();
    expect(block('b-heading').textContent).toBe('Remontado');
  });

  it('ignora eventos de edición en modo presentación', () => {
    const dom = mount({ mode: 'view' });
    const text = block('b-text');
    text.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    text.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    text.dispatchEvent(new Event('input', { bubbles: true }));
    text.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    text.dispatchEvent(paste);
    expect(paste.defaultPrevented).toBe(false);
    expect(dom.selection).toBeNull();
    expect(editor.revision).toBe(0);
  });

  it('normaliza selección en modo presentación e ignora nodos sin tipo', () => {
    const dom = mount();
    const fake = document.createElement('div');
    fake.setAttribute('data-ccb-id', 'fake');
    el('.ccb-document').append(fake);
    fake.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dom.selection).toBeNull();
    container.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dom.selection).toBeNull();

    dom.setMode('view');
    dom.select({ id: 'b-text', kind: 'block', blockType: 'text' });
    expect(dom.selection).toBeNull();
  });

  it('un título sin cambios no despacha al salir', () => {
    mount();
    const heading = el<HTMLElement>('.ccb-block--heading h2');
    beginEdit(heading);
    heading.dispatchEvent(new Event('input', { bubbles: true }));
    heading.blur();
    heading.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    expect(editor.revision).toBe(0);
  });

  it('un texto cuyo HTML saneado coincide no despacha al salir', () => {
    mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    editable.innerHTML = '<p>Hola <strong>mundo</strong></p>';
    commitEdit(editable);
    expect(editor.revision).toBe(0);
  });

  it('confirma un título al cambiar de modo y no despacha si no está sucio', () => {
    const dom = mount();
    const heading = el<HTMLElement>('.ccb-block--heading h2');
    beginEdit(heading);

    // Sin cambios: no debe crear historial.
    dom.setMode('view');
    expect(editor.revision).toBe(0);
    dom.setMode('edit');

    const headingAgain = el<HTMLElement>('.ccb-block--heading h2');
    beginEdit(headingAgain);
    headingAgain.textContent = 'Desde modo';
    headingAgain.dispatchEvent(new Event('input', { bubbles: true }));
    dom.setMode('view');
    expect(editor.revision).toBe(1);
    expect(
      editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[1]!.props['text'],
    ).toBe('Desde modo');
  });

  it('sale de la edición si el foco está en un nodo no editable del árbol', () => {
    const dom = mount();
    const anchor = block('b-button').querySelector('a') as HTMLAnchorElement;
    anchor.tabIndex = 0;
    anchor.focus();
    dom.setMode('view');
    expect(dom.mode).toBe('view');
  });

  it('gestiona pegado vacío, fuera de editable o sin selección', () => {
    const dom = mount();
    const editable = el<HTMLElement>('.ccb-block--text');

    // Fuera de un editable: no hace nada.
    const outside = new Event('paste', { bubbles: true, cancelable: true });
    container.dispatchEvent(outside);
    expect(outside.defaultPrevented).toBe(false);

    // Dentro, sin texto: se previene el pegado por defecto.
    const emptyPaste = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(emptyPaste, 'clipboardData', {
      value: { getData: () => '' },
    });
    editable.dispatchEvent(emptyPaste);
    expect(emptyPaste.defaultPrevented).toBe(true);

    // Sin selección previa: inserta al final del editable.
    document.getSelection()?.removeAllRanges();
    beginEdit(editable);
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(paste, 'clipboardData', {
      value: { getData: (type: string) => (type === 'text/plain' ? ' final' : '') },
    });
    editable.dispatchEvent(paste);
    expect(editable.textContent).toContain(' final');

    // Con la selección fuera del editable: también inserta al final.
    const other = document.createElement('p');
    other.textContent = 'otro';
    document.body.append(other);
    const range = document.createRange();
    range.selectNodeContents(other);
    document.getSelection()?.removeAllRanges();
    document.getSelection()?.addRange(range);
    const pasteOutsideSelection = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(pasteOutsideSelection, 'clipboardData', {
      value: { getData: (type: string) => (type === 'text/plain' ? ' fuera' : '') },
    });
    editable.dispatchEvent(pasteOutsideSelection);
    expect(editable.textContent).toContain(' fuera');
    expect(dom.mode).toBe('edit');
  });

  it('no previene teclas normales en un texto editable', () => {
    mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    const keyEvent = new KeyboardEvent('keydown', { key: 'a', bubbles: true, cancelable: true });
    editable.dispatchEvent(keyEvent);
    expect(keyEvent.defaultPrevented).toBe(false);
  });

  it('sincroniza atributos style al añadir y quitar ajustes de sección', () => {
    mount();
    const section = block('s1');
    editor.dispatch({
      type: 'section/update',
      sectionId: 's1',
      settings: { background: '#ffffff' },
    });
    expect(block('s1')).toBe(section);
    expect(section.getAttribute('style')).toContain('background:#ffffff');

    editor.dispatch({ type: 'section/update', sectionId: 's1', settings: null });
    expect(block('s1')).toBe(section);
    expect(section.hasAttribute('style')).toBe(false);
  });

  it('limpia atributos de edición en nodos que dejan de ser editables', () => {
    mount();
    const heading = el<HTMLElement>('.ccb-block--heading h2');
    beginEdit(heading);
    // Simula un atributo de edición corrupto en el título mientras tiene el foco.
    heading.setAttribute('data-ccb-editable', 'otro');
    editor.dispatch({ type: 'block/update', blockId: 'b-spacer', props: { height: 20 } });
    expect(heading.getAttribute('data-ccb-editable')).toBe('heading');
    expect(heading.getAttribute('contenteditable')).toBe('true');
  });

  it('pierde el estado de edición si el bloque desaparece mientras se edita', () => {
    mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    editable.innerHTML = '<p>Borrado</p>';
    editor.dispatch({ type: 'block/remove', blockId: 'b-text' });
    expect(container.querySelector('[data-ccb-id="b-text"]')).toBeNull();
    // Un focusout tardío no debe lanzar ni despachar.
    editable.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(editor.revision).toBe(1);
  });
});

describe('DomEditor: tema y bloques opacos', () => {
  it('aplica theme al root, lo conserva al reconciliar y setTheme lo actualiza o limpia', () => {
    const dom = mount({
      theme: {
        '--ccb-color-accent': '#0f766e',
        'bad key': 'x',
        '--ccb-break': 'red; } body { color: red',
      },
    });
    const root = el('.ccb-document');
    expect(root.style.getPropertyValue('--ccb-color-accent')).toBe('#0f766e');
    expect(root.style.getPropertyValue('--ccb-break')).toBe('');

    editor.dispatch({ type: 'section/update', sectionId: 's1', settings: { background: '#fff' } });
    expect(block('s1').getAttribute('style')).toContain('background');
    expect(root.style.getPropertyValue('--ccb-color-accent')).toBe('#0f766e');

    dom.setTheme({ '--ccb-color-accent': '#ff0000' });
    expect(root.style.getPropertyValue('--ccb-color-accent')).toBe('#ff0000');
    dom.setTheme(undefined);
    expect(root.style.getPropertyValue('--ccb-color-accent')).toBe('');
  });

  it('no sincroniza el innerHTML de los tipos declarados opacos', () => {
    mount({ opaqueBlockTypes: new Set(['heading']) });
    const heading = el('.ccb-block--heading h2');
    expect(heading.textContent).toBe('Título');

    editor.dispatch({ type: 'block/update', blockId: 'b-heading', props: { text: 'Otro' } });
    expect(
      editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[1]!.props['text'],
    ).toBe('Otro');
    expect(el('.ccb-block--heading h2').textContent).toBe('Título');
  });
});

describe('DomEditor: commitEditing (toolbar rica F6)', () => {
  it('confirma cambios programáticos del DOM sin esperar a blur', () => {
    const dom = mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    editable.innerHTML = '<p>Hola <strong>rico</strong></p>';
    dom.commitEditing();

    const updated = editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[0]!;
    expect(updated.props['html']).toBe('<p>Hola <strong>rico</strong></p>');
    expect(editable.innerHTML).toBe('<p>Hola <strong>rico</strong></p>');
  });

  it('no hace nada en modo presentación ni sin edición activa', () => {
    const dom = mount();
    dom.setMode('view');
    dom.commitEditing();
    expect(editor.revision).toBe(0);
    dom.setMode('edit');
    dom.commitEditing();
    expect(editor.revision).toBe(0);
  });
});

describe('DomEditor: dirección y placeholders F7-A', () => {
  it('aplica dir, actualiza con setDir y quita el atributo', () => {
    const dom = mount({ dir: 'rtl' });
    const root = el('.ccb-document');
    expect(root.getAttribute('dir')).toBe('rtl');
    dom.setDir('ltr');
    expect(root.getAttribute('dir')).toBe('ltr');
    dom.setDir(undefined);
    expect(root.getAttribute('dir')).toBeNull();
  });

  it('usa placeholders traducidos y los actualiza con setPlaceholders', () => {
    const dom = mount({
      placeholders: { text: 'Write some text…', heading: 'Write a heading…' },
    });
    expect(el('.ccb-block--text').getAttribute('data-placeholder')).toBe('Write some text…');
    expect(el('.ccb-block--heading h2').getAttribute('data-placeholder')).toBe('Write a heading…');
    dom.setPlaceholders({ text: 'Escribe…', heading: 'Título…' });
    expect(el('.ccb-block--text').getAttribute('data-placeholder')).toBe('Escribe…');
    expect(el('.ccb-block--heading h2').getAttribute('data-placeholder')).toBe('Título…');
  });
});


describe('DomEditor: pegado de HTML limpio F7-C', () => {
  it('sanea HTML pegado, conserva formato permitido y elimina scripts/manejadores', () => {
    mount();
    const editable = el<HTMLElement>('.ccb-block--text');
    beginEdit(editable);
    const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(pasteEvent, 'clipboardData', {
      value: {
        getData: (type: string) =>
          type === 'text/html'
            ? '<p>Hola <strong>mundo</strong><script>alert(1)</script><img src="x" onerror="alert(2)"></p>'
            : 'Hola mundo',
      },
    });
    editable.dispatchEvent(pasteEvent);
    expect(pasteEvent.defaultPrevented).toBe(true);
    expect(editable.querySelector('strong')?.textContent).toBe('mundo');
    expect(editable.querySelector('script')).toBeNull();
    expect(editable.innerHTML).not.toContain('onerror');
    commitEdit(editable);
    const html = editor.document.sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props['html'];
    expect(html).toContain('<strong>mundo</strong>');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
  });

  it('en títulos pega solo texto plano aunque el portapapeles traiga HTML', () => {
    mount();
    const heading = el<HTMLElement>('.ccb-block--heading h2');
    beginEdit(heading);
    const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(pasteEvent, 'clipboardData', {
      value: {
        getData: (type: string) => (type === 'text/html' ? '<b>Nuevo</b> <i>título</i>' : ''),
      },
    });
    heading.dispatchEvent(pasteEvent);
    expect(heading.querySelector('b')).toBeNull();
    expect(heading.textContent).toContain('Nuevo título');
  });
});
