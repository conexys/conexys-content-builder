import { act, createRef, useState } from 'react';
import type { Ref } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { Document } from '@conexys/content-builder-schema';
import type { EditorChangeEvent } from '@conexys/content-builder-core';
import { Editor } from '@conexys/content-builder-core';
import { ContentBuilder, defaultSanitizeHtml } from '../src/index';
import type { ContentBuilderHandle, ContentBuilderProps } from '../src/index';
import { makeDocument, makeUnsafeDocument } from './fixtures';
import { render } from './helpers';

interface ControlledProps extends Omit<ContentBuilderProps, 'value' | 'onChange'> {
  initialDocument: Document;
  onChangeSpy?: (document: Document, event: EditorChangeEvent) => void;
  handleRef?: Ref<ContentBuilderHandle>;
}

function Controlled({ initialDocument, onChangeSpy, handleRef, ...rest }: ControlledProps) {
  const [document, setDocument] = useState(initialDocument);
  return (
    <ContentBuilder
      {...rest}
      ref={handleRef}
      value={document}
      onChange={(next, event) => {
        setDocument(next);
        onChangeSpy?.(next, event);
      }}
    />
  );
}

function editText(container: HTMLElement, html: string): HTMLElement {
  const editable = container.querySelector<HTMLElement>('.ccb-block--text');
  if (!editable) throw new Error('No hay bloque de texto editable');
  act(() => {
    editable.focus();
    editable.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    editable.innerHTML = html;
    editable.dispatchEvent(new Event('input', { bubbles: true }));
    editable.blur();
    editable.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
  });
  return editable;
}

describe('ContentBuilder: render y props', () => {
  it('renderiza el documento, aplica className/style/tema e inyecta estilos', () => {
    const { container } = render(
      <ContentBuilder
        value={makeDocument()}
        className="demo"
        style={{ marginTop: 8 }}
        theme={{ '--ccb-color-accent': '#0f766e' }}
      />,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.classList.contains('ccb-react-root')).toBe(true);
    expect(wrapper.classList.contains('demo')).toBe(true);
    expect(wrapper.style.marginTop).toBe('8px');
    expect(container.querySelectorAll('.ccb-block')).toHaveLength(7);
    expect(container.querySelector('.ccb-block--text')?.textContent).toBe('Hola mundo');
    expect(container.querySelector('[data-ccb-id="b-heading"] h2')?.textContent).toBe('Título');
    expect(
      container.querySelector<HTMLElement>('.ccb-document')?.style.getPropertyValue(
        '--ccb-color-accent',
      ),
    ).toBe('#0f766e');
    expect(
      document.head.querySelector('style[data-ccb-styles="editor"]')?.textContent,
    ).toContain('.ccb-editor--edit');
  });

  it('respeta injectStyles=false', () => {
    render(<ContentBuilder value={makeDocument()} injectStyles={false} />);
    expect(document.head.querySelector('style[data-ccb-styles="editor"]')).toBeNull();
  });

  it('acepta defaultValue y, sin documento, crea uno vacío', () => {
    const withDefault = render(<ContentBuilder defaultValue={makeDocument()} />);
    expect(withDefault.container.querySelector('.ccb-block--text')?.textContent).toBe(
      'Hola mundo',
    );

    const empty = render(<ContentBuilder />);
    expect(empty.container.querySelector('.ccb-document')).not.toBeNull();
    expect(empty.container.querySelectorAll('.ccb-block')).toHaveLength(0);
  });

  it('cambia entre modo edición y presentación con editable', () => {
    const document = makeDocument();
    const { container, rerender } = render(
      <ContentBuilder value={document} editable={false} />,
    );
    expect(container.querySelector('[contenteditable]')).toBeNull();

    rerender(<ContentBuilder value={document} editable />);
    expect(
      container.querySelector('.ccb-block--text')?.getAttribute('contenteditable'),
    ).toBe('true');

    rerender(<ContentBuilder value={document} editable={false} />);
    expect(container.querySelector('[contenteditable]')).toBeNull();
  });

  it('sanea el HTML por defecto con DOMPurify', () => {
    const { container } = render(<ContentBuilder value={makeUnsafeDocument()} />);
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(container.querySelector('[onclick]')).toBeNull();
    expect(
      container.querySelector('[data-ccb-id="b-unsafe-text"]')?.textContent,
    ).toContain('Hola');
    expect(defaultSanitizeHtml('<b>ok</b><script>alert(1)</script>')).toBe('<b>ok</b>');
  });

  it('usa un sanitizeHtml personalizado si se pasa', () => {
    const sanitizer = vi.fn((html: string) => html.replace(/<script[\s\S]*?<\/script>/gi, ''));
    const { container } = render(
      <ContentBuilder value={makeUnsafeDocument()} sanitizeHtml={sanitizer} />,
    );
    expect(sanitizer).toHaveBeenCalled();
    expect(container.querySelector('script')).toBeNull();
  });

  it('actualiza el tema al cambiar la prop theme', () => {
    const document = makeDocument();
    const { container, rerender } = render(
      <ContentBuilder value={document} theme={{ '--ccb-color-accent': '#0f766e' }} />,
    );
    const root = () => container.querySelector<HTMLElement>('.ccb-document');
    expect(root()?.style.getPropertyValue('--ccb-color-accent')).toBe('#0f766e');

    rerender(
      <ContentBuilder value={document} theme={{ '--ccb-color-accent': '#ff0000' }} />,
    );
    expect(root()?.style.getPropertyValue('--ccb-color-accent')).toBe('#ff0000');

    rerender(<ContentBuilder value={document} />);
    expect(root()?.style.getPropertyValue('--ccb-color-accent')).toBe('');
  });

  it('llama a onEditorReady con el Editor y el DomEditor', () => {
    const ready = vi.fn();
    render(<ContentBuilder value={makeDocument()} onEditorReady={ready} />);
    expect(ready).toHaveBeenCalledTimes(1);
    expect(ready.mock.calls[0]?.[0]).toBeInstanceOf(Editor);
    expect(ready.mock.calls[0]?.[1]).toBeDefined();
  });
});

describe('ContentBuilder: valor controlado y edición', () => {
  it('propaga ediciones de texto a onChange y mantiene el nodo DOM', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );

    const editable = editText(container, '<p>Hola <strong>React</strong></p>');
    expect(spy).toHaveBeenCalledTimes(1);
    const [document, event] = spy.mock.calls[0] as [Document, EditorChangeEvent];
    expect(
      document.sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props['html'],
    ).toBe('<p>Hola <strong>React</strong></p>');
    expect(event.source).toBe('dispatch');
    expect(container.querySelector('.ccb-block--text')).toBe(editable);
    expect(editable.innerHTML).toBe('<p>Hola <strong>React</strong></p>');
  });

  it('deshace y rehace a través del handle, notificando onChange', () => {
    const spy = vi.fn();
    const handle = createRef<ContentBuilderHandle>();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} handleRef={handle} />,
    );
    expect(handle.current?.editor).not.toBeNull();
    expect(handle.current?.domEditor).not.toBeNull();

    editText(container, '<p>Hola <strong>React</strong></p>');
    expect(spy).toHaveBeenCalledTimes(1);

    act(() => {
      handle.current?.editor?.undo();
    });
    expect(spy).toHaveBeenCalledTimes(2);
    expect((spy.mock.calls[1]?.[1] as EditorChangeEvent).source).toBe('undo');
    expect(container.querySelector('.ccb-block--text')?.innerHTML).toBe(
      '<p>Hola <strong>mundo</strong></p>',
    );

    act(() => {
      handle.current?.editor?.redo();
    });
    expect(spy).toHaveBeenCalledTimes(3);
    expect((spy.mock.calls[2]?.[1] as EditorChangeEvent).source).toBe('redo');
    expect(container.querySelector('.ccb-block--text')?.innerHTML).toBe(
      '<p>Hola <strong>React</strong></p>',
    );
  });

  it('sincroniza un value externo sin disparar onChange', () => {
    let setExternalDocument: ((document: Document) => void) | null = null;
    const spy = vi.fn();
    function ExternalHarness() {
      const [document, setDocument] = useState<Document>(() => makeDocument());
      setExternalDocument = setDocument;
      return <ContentBuilder value={document} onChange={spy} />;
    }

    const { container } = render(<ExternalHarness />);
    editText(container, '<p>Interno</p>');
    expect(spy).toHaveBeenCalledTimes(1);

    const external = makeDocument();
    external.sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props = {
      html: '<p>Externo</p>',
    };
    act(() => {
      setExternalDocument?.(external);
    });
    expect(container.querySelector('.ccb-block--text')?.innerHTML).toBe('<p>Externo</p>');
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('gestiona selección con onSelect y el handle', () => {
    const onSelect = vi.fn();
    const handle = createRef<ContentBuilderHandle>();
    const { container } = render(
      <ContentBuilder ref={handle} value={makeDocument()} onSelect={onSelect} />,
    );
    const block = container.querySelector<HTMLElement>('[data-ccb-id="b-text"]');
    expect(block).not.toBeNull();
    act(() => {
      block!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onSelect).toHaveBeenLastCalledWith({
      id: 'b-text',
      kind: 'block',
      blockType: 'text',
    });
    expect(handle.current?.getSelection()).toEqual({
      id: 'b-text',
      kind: 'block',
      blockType: 'text',
    });
    expect(block!.classList.contains('ccb-selected')).toBe(true);

    act(() => {
      handle.current?.select(null);
    });
    expect(handle.current?.getSelection()).toBeNull();
    expect(onSelect).toHaveBeenLastCalledWith(null);
  });
});
