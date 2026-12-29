import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createDocument } from '@conexys/content-builder-core';
import type { Document } from '@conexys/content-builder-schema';
import type { EditorChangeEvent } from '@conexys/content-builder-core';
import { ContentBuilder } from '../src/index';
import type { ContentBuilderProps } from '../src/index';
import { makeDocument } from './fixtures';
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

function clickControl(element: Element | null, label: string): void {
  if (!(element instanceof HTMLElement)) throw new Error(`No existe el control ${label}`);
  act(() => {
    element.click();
  });
}

function button(container: HTMLElement, label: string): HTMLButtonElement {
  const element = container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);
  if (!element) throw new Error(`No existe el botón ${label}`);
  return element;
}

function field(
  panel: HTMLElement,
  label: string,
): HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  const labelElement = Array.from(panel.querySelectorAll('label')).find((item) =>
    (item.textContent ?? '').trim().startsWith(label),
  );
  const control = labelElement?.querySelector('input, select, textarea');
  if (!control) throw new Error(`No existe el campo ${label}`);
  return control as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
}

function setControlValue(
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
  if (!last) throw new Error('No hay llamadas a onChange');
  return last[0] as Document;
}

describe('ContentBuilder: toolbar contextual', () => {
  it('muestra acciones y mueve, duplica y elimina un bloque', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );

    selectNode(container, 'b-text');
    const toolbar = container.querySelector<HTMLElement>('[role="toolbar"]');
    expect(toolbar).not.toBeNull();
    expect(toolbar?.textContent).toContain('bloque');
    expect(button(container, 'Mover arriba').disabled).toBe(true);
    expect(button(container, 'Mover abajo').disabled).toBe(false);

    selectNode(container, 'b-heading');
    expect(button(container, 'Mover arriba').disabled).toBe(false);
    expect(button(container, 'Mover abajo').disabled).toBe(true);

    clickControl(button(container, 'Mover arriba'), 'Mover arriba');
    expect(
      lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks.map((block) => block.id),
    ).toEqual(['b-heading', 'b-text']);

    selectNode(container, 'b-heading');
    clickControl(button(container, 'Duplicar'), 'Duplicar');
    const duplicated = lastDocument(spy);
    const blocks = duplicated.sections[0]!.rows[0]!.columns[0]!.blocks;
    expect(blocks).toHaveLength(3);
    expect(blocks[0]!.id).toBe('b-heading');

    clickControl(button(container, 'Eliminar'), 'Eliminar');
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks).toHaveLength(2);
    expect(container.querySelector('[role="toolbar"]')).toBeNull();
  });

  it('acciona columnas, filas y secciones (y oculta duplicar)', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );

    selectNode(container, 'c2');
    expect(container.querySelector('[role="toolbar"]')?.textContent).toContain('columna');
    expect(container.querySelector('[aria-label="Duplicar"]')).toBeNull();
    clickControl(button(container, 'Mover arriba'), 'Mover arriba');
    expect(
      lastDocument(spy).sections[0]!.rows[0]!.columns.map((column) => column.id),
    ).toEqual(['c2', 'c1']);

    selectNode(container, 'c2');
    clickControl(button(container, 'Eliminar'), 'Eliminar');
    expect(
      lastDocument(spy).sections[0]!.rows[0]!.columns.map((column) => column.id),
    ).toEqual(['c1']);

    selectNode(container, 'r1');
    expect(container.querySelector('[role="toolbar"]')?.textContent).toContain('fila');
    expect(button(container, 'Mover arriba').disabled).toBe(true);
    expect(button(container, 'Mover abajo').disabled).toBe(true);
    clickControl(button(container, 'Eliminar'), 'Eliminar');
    expect(lastDocument(spy).sections[0]!.rows).toEqual([]);
  });

  it('mueve un bloque hacia abajo con la toolbar', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );
    selectNode(container, 'b-text');
    clickControl(button(container, 'Mover abajo'), 'Mover abajo');
    expect(
      lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks.map((block) => block.id),
    ).toEqual(['b-heading', 'b-text']);
  });

  it('elimina secciones y deshabilita borrar en la única columna', () => {
    const spy = vi.fn();
    const first = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );
    selectNode(first.container, 's1');
    expect(first.container.querySelector('[role="toolbar"]')?.textContent).toContain('sección');
    clickControl(button(first.container, 'Eliminar'), 'Eliminar');
    expect(lastDocument(spy).sections).toEqual([]);

    const single = createDocument({
      id: 'single',
      sections: [
        {
          id: 's1',
          rows: [
            {
              id: 'r1',
              columns: [{ id: 'only', span: 12, blocks: [] }],
            },
          ],
        },
      ],
    });
    const second = render(
      <Controlled initialDocument={single} onChangeSpy={vi.fn()} />,
    );
    selectNode(second.container, 'only');
    expect(button(second.container, 'Eliminar').disabled).toBe(true);
  });
});

describe('ContentBuilder: biblioteca de bloques', () => {
  it('abre la biblioteca y añade un bloque en la columna destino', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );

    clickControl(button(container, 'Añadir bloque'), 'Añadir bloque');
    const panel = container.querySelector<HTMLElement>('[aria-label="Biblioteca de bloques"]');
    expect(panel).not.toBeNull();
    expect(panel?.querySelectorAll('.ccb-library-item')).toHaveLength(20);
    clickControl(button(container, 'Cerrar biblioteca'), 'Cerrar biblioteca');
    expect(container.querySelector('[aria-label="Biblioteca de bloques"]')).toBeNull();
    clickControl(button(container, 'Añadir bloque'), 'Añadir bloque');
    const reopened = container.querySelector<HTMLElement>('[aria-label="Biblioteca de bloques"]');

    const titleItem = Array.from(reopened!.querySelectorAll<HTMLButtonElement>('.ccb-library-item')).find(
      (item) => (item.textContent ?? '').startsWith('Título'),
    );
    clickControl(titleItem ?? null, 'Título');
    expect(
      lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks.map((block) => block.type),
    ).toContain('heading');
    expect(container.querySelector('[aria-label="Biblioteca de bloques"]')).toBeNull();
  });

  it('filtra por búsqueda, categoría y favoritos', () => {
    const { container } = render(<Controlled initialDocument={makeDocument()} />);
    clickControl(button(container, 'Añadir bloque'), 'Añadir bloque');
    const panel = container.querySelector<HTMLElement>('[aria-label="Biblioteca de bloques"]');
    if (!panel) throw new Error('Sin panel de biblioteca');

    const search = panel.querySelector<HTMLInputElement>('[aria-label="Buscar bloques"]');
    if (!search) throw new Error('Sin buscador');
    setControlValue(search, 'acordeón');
    expect(panel.querySelectorAll('.ccb-library-item')).toHaveLength(1);
    expect(panel.querySelector('.ccb-library-item')?.textContent).toContain('Acordeón');

    setControlValue(search, 'no-existe-este-bloque');
    expect(panel.querySelectorAll('.ccb-library-item')).toHaveLength(0);
    expect(panel.textContent).toContain('Sin resultados');

    setControlValue(search, '');
    const category = panel.querySelector<HTMLSelectElement>('[aria-label="Categoría de bloques"]');
    if (!category) throw new Error('Sin selector de categoría');
    setControlValue(category, 'advanced');
    expect(panel.querySelectorAll('.ccb-library-item')).toHaveLength(5);
    setControlValue(category, 'all');

    const favoriteButton = panel.querySelector<HTMLButtonElement>(
      '[aria-label="Añadir Título a favoritos"]',
    );
    if (!favoriteButton) throw new Error('Sin botón de favorito');
    clickControl(favoriteButton, 'Añadir Título a favoritos');
    const favoritesOnly = panel.querySelector<HTMLInputElement>('.ccb-library-fav-filter input');
    if (!favoritesOnly) throw new Error('Sin filtro de favoritos');
    clickControl(favoritesOnly, 'Solo favoritos');
    expect(panel.querySelectorAll('.ccb-library-item')).toHaveLength(1);
    expect(panel.querySelector('.ccb-library-item')?.textContent).toContain('Título');
    expect(
      window.localStorage.getItem('ccb-library-favorites-v1'),
    ).toContain('heading');
  });

  it('inserta en la columna seleccionada y avisa si no hay columnas', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );
    selectNode(container, 'c2');
    clickControl(button(container, 'Añadir bloque'), 'Añadir bloque');
    const panel = container.querySelector<HTMLElement>('[aria-label="Biblioteca de bloques"]');
    const dividerItem = Array.from(
      panel!.querySelectorAll<HTMLButtonElement>('.ccb-library-item'),
    ).find((item) => (item.textContent ?? '').startsWith('Separador'));
    clickControl(dividerItem ?? null, 'Separador');
    expect(
      lastDocument(spy).sections[0]!.rows[0]!.columns[1]!.blocks.map((block) => block.type),
    ).toContain('divider');

    const empty = render(
      <Controlled initialDocument={createDocument({ id: 'empty', sections: [] })} />,
    );
    clickControl(button(empty.container, 'Añadir bloque'), 'Añadir bloque');
    expect(empty.container.textContent).toContain('No hay columnas');
  });
});

describe('ContentBuilder: panel de ajustes', () => {
  it('edita props de todos los bloques incorporados', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );

    selectNode(container, 'b-heading');
    clickControl(button(container, 'Ajustes del bloque'), 'Ajustes del bloque');
    let panel = container.querySelector<HTMLElement>('.ccb-settings-panel');
    expect(panel).not.toBeNull();
    setControlValue(field(panel!, 'Texto'), 'Nuevo título');
    setControlValue(field(panel!, 'Nivel'), '3');
    setControlValue(field(panel!, 'Alineación'), 'right');
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks[1]!.props).toEqual({
      text: 'Nuevo título',
      level: 3,
      align: 'right',
    });

    selectNode(container, 'b-image');
    panel = container.querySelector<HTMLElement>('.ccb-settings-panel');
    expect(panel?.getAttribute('aria-label')).toContain('image');
    setControlValue(field(panel!, 'URL de imagen'), 'https://example.com/b.png');
    setControlValue(field(panel!, 'Texto alternativo'), 'Nuevo alt');
    setControlValue(field(panel!, 'Pie de foto'), 'Nuevo pie');
    setControlValue(field(panel!, 'Enlace'), 'https://example.com');
    setControlValue(field(panel!, 'Alineación'), 'left');
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[1]!.blocks[0]!.props).toMatchObject({
      src: 'https://example.com/b.png',
      alt: 'Nuevo alt',
      caption: 'Nuevo pie',
      href: 'https://example.com',
      align: 'left',
    });

    selectNode(container, 'b-button');
    panel = container.querySelector<HTMLElement>('.ccb-settings-panel');
    setControlValue(field(panel!, 'Etiqueta'), 'Nuevo botón');
    setControlValue(field(panel!, 'Enlace'), '/go');
    setControlValue(field(panel!, 'Variante'), 'outline');
    setControlValue(field(panel!, 'Alineación'), 'right');
    const newTab = field(panel!, 'Abrir en pestaña nueva') as HTMLInputElement;
    act(() => {
      newTab.click();
    });
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[1]!.blocks[1]!.props).toEqual({
      label: 'Nuevo botón',
      href: '/go',
      variant: 'outline',
      align: 'right',
      newTab: true,
    });

    selectNode(container, 'b-divider');
    panel = container.querySelector<HTMLElement>('.ccb-settings-panel');
    setControlValue(field(panel!, 'Estilo'), 'dotted');
    setControlValue(field(panel!, 'Color'), '#112233');
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[1]!.blocks[2]!.props).toEqual({
      style: 'dotted',
      color: '#112233',
    });

    selectNode(container, 'b-spacer');
    panel = container.querySelector<HTMLElement>('.ccb-settings-panel');
    setControlValue(field(panel!, 'Altura (px)'), '40');
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[1]!.blocks[3]!.props).toEqual({
      height: 40,
    });

    selectNode(container, 'b-html');
    panel = container.querySelector<HTMLElement>('.ccb-settings-panel');
    setControlValue(field(panel!, 'HTML'), '<p>Nuevo</p>');
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[1]!.blocks[4]!.props).toEqual({
      html: '<p>Nuevo</p>',
    });

    selectNode(container, 'b-text');
    panel = container.querySelector<HTMLElement>('.ccb-settings-panel');
    expect(panel?.textContent).toContain('se edita directamente en el lienzo');
    expect(field(panel!, 'Alineación')).not.toBeNull();
    expect(field(panel!, 'Tamaño de letra (px)')).not.toBeNull();
    expect(field(panel!, 'Interlineado')).not.toBeNull();
    expect(field(panel!, 'Espaciado entre letras (px)')).not.toBeNull();

    clickControl(button(container, 'Cerrar ajustes'), 'Cerrar ajustes');
    expect(container.querySelector('.ccb-settings-panel')).toBeNull();
  });

  it('cierra el panel de ajustes al seleccionar un nodo que no es bloque', () => {
    const { container } = render(<Controlled initialDocument={makeDocument()} />);
    selectNode(container, 'b-heading');
    clickControl(button(container, 'Ajustes del bloque'), 'Ajustes del bloque');
    expect(container.querySelector('.ccb-settings-panel')).not.toBeNull();
    selectNode(container, 'c1');
    expect(container.querySelector('.ccb-settings-panel')).toBeNull();
  });

  it('muestra el formulario numérico del espaciador', () => {
    const { container } = render(<Controlled initialDocument={makeDocument()} />);
    selectNode(container, 'b-spacer');
    clickControl(button(container, 'Ajustes del bloque'), 'Ajustes del bloque');
    const panel = container.querySelector<HTMLElement>('.ccb-settings-panel');
    expect(panel?.querySelector('input[type="number"]')).not.toBeNull();
  });
});

describe('ContentBuilder: teclado y preview', () => {
  it('atajos: borrar, deshacer, rehacer, duplicar y Escape', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );
    const key = (keyName: string, options: KeyboardEventInit = {}) => {
      act(() => {
        window.dispatchEvent(
          new KeyboardEvent('keydown', { key: keyName, bubbles: true, cancelable: true, ...options }),
        );
      });
    };

    selectNode(container, 'b-heading');
    key('Delete');
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks.map((block) => block.id)).toEqual([
      'b-text',
    ]);
    key('z', { ctrlKey: true });
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks.map((block) => block.id)).toEqual([
      'b-text',
      'b-heading',
    ]);
    key('y', { ctrlKey: true });
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks.map((block) => block.id)).toEqual([
      'b-text',
    ]);
    key('z', { metaKey: true });
    key('z', { metaKey: true, shiftKey: true });
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks.map((block) => block.id)).toEqual([
      'b-text',
    ]);
    key('z', { metaKey: true });
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks.map((block) => block.id)).toEqual([
      'b-text',
      'b-heading',
    ]);

    selectNode(container, 'b-text');
    key('d', { ctrlKey: true });
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks).toHaveLength(3);

    selectNode(container, 'b-text');
    clickControl(button(container, 'Añadir bloque'), 'Añadir bloque');
    expect(container.querySelector('[aria-label="Biblioteca de bloques"]')).not.toBeNull();
    key('Escape');
    expect(container.querySelector('[aria-label="Biblioteca de bloques"]')).toBeNull();

    selectNode(container, 'b-text');
    clickControl(button(container, 'Ajustes del bloque'), 'Ajustes del bloque');
    expect(container.querySelector('.ccb-settings-panel')).not.toBeNull();
    key('Escape');
    expect(container.querySelector('.ccb-settings-panel')).toBeNull();

    selectNode(container, 'b-text');
    key('Escape');
    expect(container.querySelector('[role="toolbar"]')).toBeNull();
  });

  it('ignora atajos cuando el foco está en un input', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );
    selectNode(container, 'b-heading');
    clickControl(button(container, 'Ajustes del bloque'), 'Ajustes del bloque');
    const panel = container.querySelector<HTMLElement>('.ccb-settings-panel')!;
    const input = field(panel, 'Texto') as HTMLInputElement;
    input.focus();
    const callsBefore = spy.mock.calls.length;
    act(() => {
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }),
      );
    });
    expect(spy.mock.calls.length).toBe(callsBefore);
  });

  it('aplica preview desktop/tablet/mobile', () => {
    const doc = makeDocument();
    const { container, rerender } = render(<ContentBuilder value={doc} preview="mobile" />);
    expect(container.querySelector('.ccb-react-viewport--mobile')).not.toBeNull();
    expect(
      document.head.querySelector('style[data-ccb-styles="editor"]')?.textContent,
    ).toContain('.ccb-react-viewport--mobile');

    rerender(<ContentBuilder value={doc} preview="tablet" />);
    expect(container.querySelector('.ccb-react-viewport--tablet')).not.toBeNull();

    rerender(<ContentBuilder value={doc} />);
    expect(container.querySelector('.ccb-react-viewport--desktop')).not.toBeNull();
  });
});

describe('ContentBuilder: resizer de columnas', () => {
  it('arrastra el separador y actualiza los spans', () => {
    const rect = (left: number, top: number, width: number, height: number): DOMRect =>
      ({
        x: left,
        y: top,
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
        toJSON: () => ({}),
      }) as DOMRect;

    const spyRect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        if (this.classList.contains('ccb-react-viewport')) return rect(0, 0, 600, 400);
        if (this.classList.contains('ccb-row')) return rect(0, 0, 600, 200);
        if (this.classList.contains('ccb-column')) {
          const id = this.getAttribute('data-ccb-id');
          if (id === 'c1') return rect(0, 0, 300, 200);
          if (id === 'c2') return rect(300, 0, 300, 200);
        }
        return rect(0, 0, 0, 0);
      },
    );

    try {
      const spy = vi.fn();
      const { container } = render(
        <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
      );
      const resizer = container.querySelector<HTMLElement>('.ccb-column-resizer');
      expect(resizer).not.toBeNull();
      expect(resizer?.style.left).toBe('300px');

      act(() => {
        resizer!.dispatchEvent(
          new MouseEvent('pointerdown', {
            bubbles: true,
            cancelable: true,
            button: 0,
            clientX: 300,
          }),
        );
        window.dispatchEvent(new MouseEvent('pointermove', { clientX: 350 }));
      });
      act(() => {
        window.dispatchEvent(new MouseEvent('pointerup', { clientX: 350 }));
      });

      expect(spy).toHaveBeenCalled();
      const spans = lastDocument(spy).sections[0]!.rows[0]!.columns.map((column) => column.span);
      expect(spans).toEqual([8, 4]);
    } finally {
      spyRect.mockRestore();
    }
  });

  it('no despacha si el arrastre termina sin cambio', () => {
    const rect = (left: number, top: number, width: number, height: number): DOMRect =>
      ({
        x: left,
        y: top,
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
        toJSON: () => ({}),
      }) as DOMRect;
    const spyRect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        if (this.classList.contains('ccb-react-viewport')) return rect(0, 0, 600, 400);
        if (this.classList.contains('ccb-row')) return rect(0, 0, 600, 200);
        if (this.classList.contains('ccb-column')) {
          const id = this.getAttribute('data-ccb-id');
          if (id === 'c1') return rect(0, 0, 300, 200);
          if (id === 'c2') return rect(300, 0, 300, 200);
        }
        return rect(0, 0, 0, 0);
      },
    );

    try {
      const spy = vi.fn();
      const { container } = render(
        <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
      );
      const resizer = container.querySelector<HTMLElement>('.ccb-column-resizer');
      expect(resizer).not.toBeNull();
      act(() => {
        resizer!.dispatchEvent(
          new MouseEvent('pointerdown', {
            bubbles: true,
            cancelable: true,
            button: 0,
            clientX: 300,
          }),
        );
        window.dispatchEvent(new MouseEvent('pointerup', { clientX: 300 }));
      });
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spyRect.mockRestore();
    }
  });
});
