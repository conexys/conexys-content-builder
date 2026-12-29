import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { Document } from '@conexys/content-builder-schema';
import type { EditorChangeEvent } from '@conexys/content-builder-core';
import { ContentBuilder, defaultSanitizeHtml } from '../src/index';
import type {
  BlockComponentProps,
  ContentBuilderProps,
  MediaLibrary,
  UploadAdapter,
} from '../src/index';
import { customRegistry, makeCustomDocument, makeDocument, makeUnsafeDocument } from './fixtures';
import { render } from './helpers';

interface ControlledProps extends Omit<ContentBuilderProps, 'value' | 'onChange'> {
  initialDocument: Document;
  onChangeSpy?: (document: Document, event: EditorChangeEvent) => void;
}

function Controlled({ initialDocument, onChangeSpy, ...rest }: ControlledProps) {
  const [document, setDocument] = useState(initialDocument);
  return (
    <ContentBuilder
      {...rest}
      value={document}
      onChange={(next, event) => {
        setDocument(next);
        onChangeSpy?.(next, event);
      }}
    />
  );
}

function selectNode(container: HTMLElement, id: string): void {
  const element = container.querySelector<HTMLElement>(`[data-ccb-id="${id}"]`);
  if (!element) throw new Error(`No existe el nodo ${id}`);
  act(() => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

function setValue(
  control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  value: string,
): void {
  const prototype =
    control instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : control instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
  act(() => {
    if (setter) setter.call(control, value);
    else control.value = value;
    control.dispatchEvent(
      new Event(control instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }),
    );
  });
}

function lastDocument(spy: ReturnType<typeof vi.fn>): Document {
  const calls = spy.mock.calls;
  const last = calls[calls.length - 1];
  if (!last) throw new Error('Sin onChange');
  return last[0] as Document;
}

function openBlockPanel(container: HTMLElement, id: string): HTMLElement {
  selectNode(container, id);
  const button = container.querySelector<HTMLButtonElement>('[aria-label="Ajustes del bloque"]');
  if (!button) throw new Error('Sin botón de ajustes');
  act(() => button.click());
  const panel = container.querySelector<HTMLElement>('.ccb-settings-panel');
  if (!panel) throw new Error('Sin panel de ajustes');
  return panel;
}

describe('F6: toolbar de texto rico', () => {
  it('aplica alineación y estilos base al bloque de texto', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );
    selectNode(container, 'b-text');
    const toolbar = container.querySelector<HTMLElement>('[aria-label="Formato de texto"]');
    expect(toolbar).not.toBeNull();

    const click = (label: string) => {
      const button = toolbar!.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);
      if (!button) throw new Error(`Sin botón ${label}`);
      act(() => button.click());
    };
    click('Alinear centro');
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props['align']).toBe(
      'center',
    );

    setValue(toolbar!.querySelector<HTMLSelectElement>('[aria-label="Tamaño de letra"]')!, '24');
    setValue(toolbar!.querySelector<HTMLSelectElement>('[aria-label="Interlineado"]')!, '1.8');
    setValue(
      toolbar!.querySelector<HTMLSelectElement>('[aria-label="Espaciado entre letras"]')!,
      '1',
    );
    const props = lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props;
    expect(props).toMatchObject({ fontSize: 24, lineHeight: 1.8, letterSpacing: 1 });
  });

  it('ejecuta comandos de formato y confirma la edición en el editor', () => {
    const execCommand = vi.fn(() => true);
    Object.defineProperty(document, 'execCommand', {
      value: execCommand,
      configurable: true,
      writable: true,
    });
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );
    selectNode(container, 'b-text');
    const toolbar = container.querySelector<HTMLElement>('[aria-label="Formato de texto"]')!;
    const editable = container.querySelector<HTMLElement>('.ccb-block--text')!;
    editable.focus();

    const click = (label: string) => {
      const button = toolbar.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);
      if (!button) throw new Error(`Sin botón ${label}`);
      act(() => button.click());
    };
    click('Negrita');
    expect(execCommand).toHaveBeenCalledWith('bold', false, undefined);
    click('Cursiva');
    expect(execCommand).toHaveBeenCalledWith('italic', false, undefined);
    click('Subrayado');
    expect(execCommand).toHaveBeenCalledWith('underline', false, undefined);
    click('Lista con viñetas');
    expect(execCommand).toHaveBeenCalledWith('insertUnorderedList', false, undefined);
    click('Lista numerada');
    expect(execCommand).toHaveBeenCalledWith('insertOrderedList', false, undefined);

    const blockSelect = toolbar.querySelector<HTMLSelectElement>(
      '[aria-label="Formato de bloque"]',
    )!;
    act(() => {
      blockSelect.value = 'h2';
      blockSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(execCommand).toHaveBeenCalledWith('formatBlock', false, '<h2>');

    const color = toolbar.querySelector<HTMLInputElement>('[aria-label="Color de texto"]')!;
    setValue(color, '#ff0000');
    expect(execCommand).toHaveBeenCalledWith('foreColor', false, '#ff0000');

    delete (document as { execCommand?: unknown }).execCommand;
  });

  it('valida los enlaces y rechaza javascript:', () => {
    const execCommand = vi.fn(() => true);
    Object.defineProperty(document, 'execCommand', {
      value: execCommand,
      configurable: true,
      writable: true,
    });
    const { container } = render(<Controlled initialDocument={makeDocument()} />);
    selectNode(container, 'b-text');
    const toolbar = container.querySelector<HTMLElement>('[aria-label="Formato de texto"]')!;
    const linkButton = toolbar.querySelector<HTMLButtonElement>('[aria-label="Enlace"]')!;
    act(() => linkButton.click());
    const urlInput = toolbar.querySelector<HTMLInputElement>('[aria-label="URL del enlace"]')!;
    setValue(urlInput, 'javascript:alert(1)');
    act(() => toolbar.querySelector<HTMLButtonElement>('[aria-label="Aplicar enlace"]')!.click());
    expect(toolbar.querySelector('[role="alert"]')?.textContent).toContain('URL no válida');
    expect(execCommand).not.toHaveBeenCalledWith('createLink', false, expect.anything());

    setValue(urlInput, 'https://example.com/docs');
    act(() => toolbar.querySelector<HTMLButtonElement>('[aria-label="Aplicar enlace"]')!.click());
    expect(execCommand).toHaveBeenCalledWith('createLink', false, 'https://example.com/docs');
    act(() => toolbar.querySelector<HTMLButtonElement>('[aria-label="Enlace"]')!.click());
    act(() => toolbar.querySelector<HTMLButtonElement>('[aria-label="Quitar enlace"]')!.click());
    expect(execCommand).toHaveBeenCalledWith('unlink', false, undefined);
    delete (document as { execCommand?: unknown }).execCommand;
  });

  it('solo aparece para bloques de texto', () => {
    const { container } = render(<Controlled initialDocument={makeDocument()} />);
    selectNode(container, 'b-heading');
    expect(container.querySelector('[aria-label="Formato de texto"]')).toBeNull();
  });
});

describe('F6: gestor de recursos desacoplado', () => {
  it('sin adaptadores solo muestra el campo URL y un aviso', () => {
    const { container } = render(<Controlled initialDocument={makeDocument()} />);
    const panel = openBlockPanel(container, 'b-image');
    expect(panel.querySelector('[aria-label="Subir URL de imagen"]')).toBeNull();
    expect(panel.querySelector('[aria-label="Abrir biblioteca para URL de imagen"]')).toBeNull();
    expect(panel.textContent).toContain('Sin gestor de recursos');
  });

  it('sube un archivo con uploadAdapter y actualiza la URL del bloque', async () => {
    const uploadAdapter: UploadAdapter = {
      upload: vi.fn(async () => 'https://cdn.example.com/subida.png'),
      accept: 'image/*',
      maxSizeBytes: 1000,
    };
    const spy = vi.fn();
    const { container } = render(
      <Controlled
        initialDocument={makeDocument()}
        onChangeSpy={spy}
        uploadAdapter={uploadAdapter}
      />,
    );
    const panel = openBlockPanel(container, 'b-image');
    const fileInput = panel.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File(['abc'], 'foto.png', { type: 'image/png' });
    Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
    await act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      await Promise.resolve();
    });
    expect(uploadAdapter.upload).toHaveBeenCalledWith(file, { kind: 'image' });
    expect(
      lastDocument(spy).sections[0]!.rows[0]!.columns[1]!.blocks[0]!.props['src'],
    ).toBe('https://cdn.example.com/subida.png');
  });

  it('rechaza archivos demasiado grandes y errores del adaptador', async () => {
    const uploadAdapter: UploadAdapter = {
      upload: vi.fn(async () => 'https://cdn.example.com/subida.png'),
      maxSizeBytes: 2,
    };
    const spy = vi.fn();
    const { container } = render(
      <Controlled
        initialDocument={makeDocument()}
        onChangeSpy={spy}
        uploadAdapter={uploadAdapter}
      />,
    );
    const panel = openBlockPanel(container, 'b-image');
    const fileInput = panel.querySelector<HTMLInputElement>('input[type="file"]')!;
    const big = new File(['demasiado grande'], 'grande.png', { type: 'image/png' });
    Object.defineProperty(fileInput, 'files', { value: [big], configurable: true });
    await act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      await Promise.resolve();
    });
    expect(panel.textContent).toContain('tamaño máximo');
    expect(uploadAdapter.upload).not.toHaveBeenCalled();

    const failing: UploadAdapter = { upload: vi.fn(async () => Promise.reject(new Error('x'))) };
    const second = render(
      <Controlled
        initialDocument={makeDocument()}
        uploadAdapter={failing}
      />,
    );
    const panel2 = openBlockPanel(second.container, 'b-image');
    const input2 = panel2.querySelector<HTMLInputElement>('input[type="file"]')!;
    const small = new File(['a'], 'a.png', { type: 'image/png' });
    Object.defineProperty(input2, 'files', { value: [small], configurable: true });
    await act(async () => {
      input2.dispatchEvent(new Event('change', { bubbles: true }));
      await Promise.resolve();
    });
    expect(panel2.textContent).toContain('No se pudo subir');
  });

  it('elige un recurso de mediaLibrary en el modal reutilizable', async () => {
    const mediaLibrary: MediaLibrary = {
      list: vi.fn(async () => [
        { id: 'a1', name: 'Foto uno', url: 'https://cdn.example.com/uno.png' },
        { id: 'a2', name: 'Foto dos', url: 'https://cdn.example.com/dos.png' },
      ]),
    };
    const spy = vi.fn();
    const { container } = render(
      <Controlled
        initialDocument={makeDocument()}
        onChangeSpy={spy}
        mediaLibrary={mediaLibrary}
      />,
    );
    const panel = openBlockPanel(container, 'b-image');
    const open = panel.querySelector<HTMLButtonElement>(
      '[aria-label="Abrir biblioteca para URL de imagen"]',
    )!;
    await act(async () => {
      open.click();
      await Promise.resolve();
    });
    expect(mediaLibrary.list).toHaveBeenCalledWith({ kind: 'image' });
    const dialog = container.querySelector('[role="dialog"][aria-label="Biblioteca de medios"]');
    expect(dialog).not.toBeNull();
    const search = dialog!.querySelector<HTMLInputElement>('[aria-label="Buscar en la biblioteca"]')!;
    setValue(search, 'dos');
    expect(dialog!.textContent).not.toContain('Foto uno');
    const item = dialog!.querySelector<HTMLButtonElement>('[aria-label="Elegir Foto dos"]')!;
    act(() => item.click());
    expect(
      lastDocument(spy).sections[0]!.rows[0]!.columns[1]!.blocks[0]!.props['src'],
    ).toBe('https://cdn.example.com/dos.png');
    expect(container.querySelector('[aria-label="Biblioteca de medios"]')).toBeNull();
  });

  it('muestra error si la biblioteca falla y permite cerrar el modal con Escape', async () => {
    const mediaLibrary: MediaLibrary = {
      list: vi.fn(async () => Promise.reject(new Error('caído'))),
    };
    const { container } = render(
      <Controlled initialDocument={makeDocument()} mediaLibrary={mediaLibrary} />,
    );
    const panel = openBlockPanel(container, 'b-image');
    await act(async () => {
      panel
        .querySelector<HTMLButtonElement>('[aria-label="Abrir biblioteca para URL de imagen"]')!
        .click();
      await Promise.resolve();
    });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      'No se pudo cargar la biblioteca',
    );
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(container.querySelector('[aria-label="Biblioteca de medios"]')).toBeNull();
  });

  it('pasa los adaptadores a bloques custom', () => {
    const uploadAdapter: UploadAdapter = { upload: vi.fn(async () => 'x') };
    const mediaLibrary: MediaLibrary = { list: vi.fn(async () => []) };
    const seen: Array<{ upload?: unknown; media?: unknown }> = [];
    function Custom(props: BlockComponentProps) {
      seen.push({ upload: props.uploadAdapter, media: props.mediaLibrary });
      return <div>custom</div>;
    }
    const { container } = render(
      <ContentBuilder
        value={makeCustomDocument()}
        registry={customRegistry}
        components={{ callout: Custom }}
        uploadAdapter={uploadAdapter}
        mediaLibrary={mediaLibrary}
      />,
    );
    expect(container.textContent).toContain('custom');
    expect(seen.length).toBeGreaterThan(0);
    expect(seen[0]).toEqual({ upload: uploadAdapter, media: mediaLibrary });
  });
});

describe('F6: saneado de HTML (XSS)', () => {
  it('sanea el HTML peligroso al renderizar en el DOM', () => {
    const { container } = render(<ContentBuilder value={makeUnsafeDocument()} />);
    expect(container.querySelector('script')).toBeNull();
    expect(container.innerHTML).not.toContain('onerror');
    expect(container.innerHTML).not.toContain('onclick');
    expect(container.querySelector('.ccb-block--text')?.textContent).toContain('Hola');
  });

  it('defaultSanitizeHtml conserva formato rico pero elimina scripts y manejadores', () => {
    const clean = defaultSanitizeHtml(
      '<p><strong>Hola</strong><img src="x" onerror="alert(1)"><script>alert(2)</script></p>',
    );
    expect(clean).toContain('<strong>Hola</strong>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
  });

  it('el bloque de texto acepta estilos nuevos y los renderiza en la exportación', () => {
    const doc = makeDocument();
    const first = doc.sections[0]!.rows[0]!.columns[0]!.blocks[0]!;
    const next: Document = {
      ...doc,
      sections: [
        {
          ...doc.sections[0]!,
          rows: [
            {
              ...doc.sections[0]!.rows[0]!,
              columns: [
                {
                  ...doc.sections[0]!.rows[0]!.columns[0]!,
                  blocks: [
                    { ...first, props: { ...first.props, align: 'center', fontSize: 22 } },
                    ...doc.sections[0]!.rows[0]!.columns[0]!.blocks.slice(1),
                  ],
                },
                ...doc.sections[0]!.rows[0]!.columns.slice(1),
              ],
            },
          ],
        },
      ],
    };
    const { container } = render(<ContentBuilder value={next} />);
    const style = container.querySelector<HTMLElement>('.ccb-block--text')?.getAttribute('style');
    expect(style).toContain('text-align:center');
    expect(style).toContain('font-size:22px');
  });
});
