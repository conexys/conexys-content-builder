import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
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

function openSectionDialog(container: HTMLElement): HTMLElement {
  const button = container.querySelector<HTMLButtonElement>('[aria-label="Añadir sección"]');
  if (!button) throw new Error('No existe el botón Añadir sección');
  act(() => button.click());
  const dialog = container.querySelector<HTMLElement>('[role="dialog"][aria-label="Nueva sección"]');
  if (!dialog) throw new Error('No se abrió el diálogo Nueva sección');
  return dialog;
}

function chooseColumns(dialog: HTMLElement, columns: number): void {
  const select = dialog.querySelector<HTMLSelectElement>('[aria-label="Número de columnas"]');
  if (!select) throw new Error('No existe el selector de columnas');
  act(() => {
    select.value = String(columns);
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function createSection(container: HTMLElement): void {
  const button = container.querySelector<HTMLButtonElement>('[aria-label="Crear sección"]');
  if (!button) throw new Error('No existe el botón Crear sección');
  act(() => button.click());
}

function lastDocument(spy: ReturnType<typeof vi.fn>): Document {
  const calls = spy.mock.calls;
  const last = calls[calls.length - 1];
  if (!last) throw new Error('Sin onChange');
  return last[0] as Document;
}

describe('Secciones nuevas: diálogo y columnas', () => {
  it('crea una sección de 3 columnas después de la sección seleccionada', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );

    selectNode(container, 's1');
    const dialog = openSectionDialog(container);
    expect(dialog.textContent).toContain('después de la sección seleccionada');
    chooseColumns(dialog, 3);
    createSection(container);

    const doc = lastDocument(spy);
    expect(doc.sections).toHaveLength(2);
    const created = doc.sections[1]!;
    expect(created.id).not.toBe('s1');
    expect(created.rows).toHaveLength(1);
    expect(created.rows[0]!.columns.map((column) => column.span)).toEqual([4, 4, 4]);
    expect(created.rows[0]!.columns.every((column) => column.blocks.length === 0)).toBe(true);
    expect(container.querySelector('[role="dialog"][aria-label="Nueva sección"]')).toBeNull();
    expect(container.querySelector('.ccb-selected')?.getAttribute('data-ccb-id')).toBe(created.id);
  });

  it('crea al final sin selección, con 2 columnas por defecto, y deshace en un paso', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );

    const dialog = openSectionDialog(container);
    expect(dialog.textContent).toContain('al final del documento');
    createSection(container);
    const doc = lastDocument(spy);
    expect(doc.sections).toHaveLength(2);
    expect(doc.sections[1]!.rows[0]!.columns.map((column) => column.span)).toEqual([6, 6]);

    // ContentBuilder no tiene botón Deshacer propio; usamos el atajo global.
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }),
      );
    });
    expect(lastDocument(spy).sections).toHaveLength(1);
  });

  it('inserta entre secciones cuando hay una posterior y permite cambiar columnas', () => {
    const spy = vi.fn();
    const first = render(<Controlled initialDocument={makeDocument()} onChangeSpy={spy} />);
    openSectionDialog(first.container);
    createSection(first.container);
    expect(lastDocument(spy).sections).toHaveLength(2);

    // Selecciona la primera sección y crea una nueva entre ambas con 5 columnas.
    selectNode(first.container, 's1');
    const dialog = openSectionDialog(first.container);
    chooseColumns(dialog, 5);
    createSection(first.container);
    const doc = lastDocument(spy);
    expect(doc.sections).toHaveLength(3);
    expect(doc.sections[0]!.id).toBe('s1');
    expect(doc.sections[1]!.rows[0]!.columns.map((column) => column.span)).toEqual([3, 3, 2, 2, 2]);
    expect(doc.sections[2]!.rows[0]!.columns.map((column) => column.span)).toEqual([6, 6]);
  });

  it('cierra el diálogo con Escape y no inserta nada', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );
    openSectionDialog(container);
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(container.querySelector('[role="dialog"][aria-label="Nueva sección"]')).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });
});
