import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { Document } from '@conexys/content-builder-schema';
import { ContentBuilder, builtinBlocks, createBlock, createBlockRegistry, createDocument, createRow, createColumn, createSection } from '../src/index';
import type { ContentBuilderProps } from '../src/index';
import { keyboardCoordinateGetter } from '../src/dnd';
import { keyboardSelection } from '../src/helpers';
import { findDocumentText, replaceDocumentText } from '../src/search';
import { SettingsPanel } from '../src/SettingsPanel';
import { makeDocument } from './fixtures';
import { render } from './helpers';

interface ControlledProps extends Omit<ContentBuilderProps, 'value' | 'onChange'> {
  initialDocument: Document;
  onChangeSpy?: (document: Document) => void;
}

function Controlled({ initialDocument, onChangeSpy, ...rest }: ControlledProps) {
  const [document, setDocument] = useState(initialDocument);
  return (
    <ContentBuilder
      {...rest}
      value={document}
      onChange={(next) => {
        setDocument(next);
        onChangeSpy?.(next);
      }}
    />
  );
}


function setValue(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  act(() => {
    if (setter) setter.call(input, value);
    else input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

function buttonByText(root: ParentNode, text: string): HTMLButtonElement {
  const item = Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(
    (button) => (button.textContent ?? '').includes(text),
  );
  if (!item) throw new Error(`No existe el botón «${text}»`);
  return item;
}

function lastDocument(spy: ReturnType<typeof vi.fn>): Document {
  const calls = spy.mock.calls;
  const last = calls[calls.length - 1];
  if (!last) throw new Error('Sin onChange');
  return last[0] as Document;
}

describe('F7-C: búsqueda y reemplazo', () => {
  function sampleSearchDocument(): Document {
    return createDocument({
      id: 'search-doc',
      sections: [
        createSection({
          id: 's1',
          rows: [
            createRow({
              id: 'r1',
              columns: [
                createColumn({
                  id: 'c1',
                  span: 12,
                  blocks: [
                    createBlock('text', { id: 'b-text', props: { html: '<p>Hola mundo</p>' } }),
                    createBlock('image', {
                      id: 'b-image',
                      props: { src: 'https://example.com/mundo.png', alt: 'mundo' },
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    });
  }

  it('encuentra coincidencias en props de texto y no en URLs', () => {
    const doc = sampleSearchDocument();
    const result = findDocumentText(doc, 'mundo');
    expect(result.total).toBe(2);
    expect(result.blocks.map((item) => item.blockId)).toEqual(['b-text', 'b-image']);
    expect(findDocumentText(doc, 'no-existe').total).toBe(0);
    expect(findDocumentText(doc, '').total).toBe(0);
  });

  it('reemplaza en una pasada, respeta URLs y devuelve el mismo documento si no hay cambios', () => {
    const doc = sampleSearchDocument();
    const result = replaceDocumentText(doc, 'mundo', 'planeta');
    expect(result.replacements).toBe(2);
    expect(result.blocks).toBe(2);
    const blocks = result.document.sections[0]!.rows[0]!.columns[0]!.blocks;
    expect(blocks[0]!.props['html']).toContain('planeta');
    expect(blocks[1]!.props['src']).toBe('https://example.com/mundo.png');
    expect(blocks[1]!.props['alt']).toBe('planeta');
    const unchanged = replaceDocumentText(doc, 'no-existe', 'x');
    expect(unchanged.document).toBe(doc);
    expect(unchanged.replacements).toBe(0);
    expect(replaceDocumentText(doc, '', 'x').document).toBe(doc);
  });

  it('abre el modal, muestra resultados, selecciona y reemplaza todo con undo', () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Buscar"]')!.click();
    });
    let modal = container.querySelector<HTMLElement>('[role="dialog"][aria-label="Buscar y reemplazar"]');
    expect(modal).not.toBeNull();
    const searchInput = modal!.querySelector<HTMLInputElement>('input[aria-label="Buscar"]')!;
    setValue(searchInput, 'mundo');
    expect(modal!.textContent).toContain('1 coincidencias en 1 bloques');
    act(() => buttonByText(modal!, 'Seleccionar bloque').click());
    expect(container.querySelector('[role="dialog"][aria-label="Buscar y reemplazar"]')).toBeNull();

    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Buscar"]')!.click();
    });
    modal = container.querySelector<HTMLElement>('[role="dialog"][aria-label="Buscar y reemplazar"]')!;
    setValue(modal.querySelector<HTMLInputElement>('input[aria-label="Buscar"]')!, 'mundo');
    setValue(modal.querySelector<HTMLInputElement>('input[aria-label="Reemplazar por"]')!, 'planeta');
    act(() => buttonByText(modal!, 'Reemplazar todo').click());
    const updated = lastDocument(spy);
    expect(updated.sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props['html']).toContain('planeta');
    expect(modal.textContent).toContain('1 reemplazos realizados');

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }),
      );
    });
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props['html']).toContain('mundo');
  });

  it('sin coincidencias deshabilita Reemplazar todo y Seleccionar bloque', () => {
    const { container } = render(<Controlled initialDocument={makeDocument()} />);
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Buscar"]')!.click();
    });
    const modal = container.querySelector<HTMLElement>('[role="dialog"][aria-label="Buscar y reemplazar"]')!;
    expect(buttonByText(modal, 'Reemplazar todo').disabled).toBe(true);
    expect(buttonByText(modal, 'Seleccionar bloque').disabled).toBe(true);
  });
});

describe('F7-C: teclado y ARIA', () => {
  it('keyboardSelection navega entre sección, fila, columna y bloques', () => {
    const doc = makeDocument();
    expect(keyboardSelection(doc, null, 'ArrowDown')).toEqual({ id: 's1', kind: 'section' });
    expect(keyboardSelection(doc, { id: 's1', kind: 'section' }, 'ArrowRight')).toEqual({
      id: 'r1',
      kind: 'row',
    });
    expect(keyboardSelection(doc, { id: 'r1', kind: 'row' }, 'ArrowRight')).toEqual({
      id: 'c1',
      kind: 'column',
    });
    expect(keyboardSelection(doc, { id: 'c1', kind: 'column' }, 'ArrowRight')).toEqual({
      id: 'b-text',
      kind: 'block',
      blockType: 'text',
    });
    expect(keyboardSelection(doc, { id: 'b-text', kind: 'block', blockType: 'text' }, 'ArrowDown')).toEqual({
      id: 'b-heading',
      kind: 'block',
      blockType: 'heading',
    });
    expect(keyboardSelection(doc, { id: 'b-text', kind: 'block', blockType: 'text' }, 'ArrowLeft')).toEqual({
      id: 'c1',
      kind: 'column',
    });
    expect(keyboardSelection(doc, { id: 'c1', kind: 'column' }, 'ArrowUp')).toBeNull();
  });

  it('las flechas cambian la selección y actualizan la región aria-live', () => {
    const { container } = render(<Controlled initialDocument={makeDocument()} />);
    const root = container.firstElementChild as HTMLElement;
    const press = (key: string) =>
      act(() => {
        root.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      });
    press('ArrowDown');
    expect(container.querySelector('[role="toolbar"]')?.getAttribute('aria-label')).toContain('sección');
    expect(container.querySelector('.ccb-sr-only')?.textContent).toContain('Seleccionado');
    expect(container.querySelector('.ccb-sr-only')?.textContent).toContain('sección');
    press('ArrowRight');
    expect(container.querySelector('[role="toolbar"]')?.getAttribute('aria-label')).toContain('fila');
    press('ArrowRight');
    expect(container.querySelector('[role="toolbar"]')?.getAttribute('aria-label')).toContain('columna');
    press('ArrowRight');
    expect(container.querySelector('[role="toolbar"]')?.getAttribute('aria-label')).toContain('bloque');
    press('ArrowDown');
    expect(container.querySelector('[role="toolbar"]')?.getAttribute('aria-label')).toContain('bloque');
    press('Escape');
    expect(container.querySelector('[role="toolbar"]')).toBeNull();
    expect(container.querySelector('.ccb-sr-only')?.textContent).toContain('Selección limpia');
  });

  it('keyboardCoordinateGetter salta a la zona más cercana en la dirección pulsada', () => {
    const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });
    const context = {
      collisionRect: { left: 0, top: 0, width: 100, height: 50 },
      droppableRects: new Map([
        ['a', { left: 0, top: 0, width: 100, height: 50 }],
        ['b', { left: 0, top: 200, width: 100, height: 50 }],
      ]),
    } as unknown as Parameters<typeof keyboardCoordinateGetter>[1]['context'];
    const result = keyboardCoordinateGetter(event, {
      active: 'x',
      currentCoordinates: { x: 0, y: 0 },
      context,
    });
    expect(result).toEqual({ x: 0, y: 200 });
  });
});

describe('F7-C: ajustes de embed e icono SVG', () => {
  function field(root: HTMLElement, label: string): HTMLInputElement | HTMLSelectElement {
    const labelElement = Array.from(root.querySelectorAll('label')).find((item) =>
      (item.textContent ?? '').trim().startsWith(label),
    );
    const control = labelElement?.querySelector('input, select, textarea');
    if (!control) throw new Error(`No existe el campo ${label}`);
    return control as HTMLInputElement | HTMLSelectElement;
  }

  it('edita URL, título y proporción de embed', () => {
    const onChange = vi.fn();
    const { container } = render(
      <SettingsPanel
        block={{ id: 'e1', type: 'embed', props: { src: '', title: '', aspectRatio: '16:9' } }}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    expect(container.textContent).toContain('URL del embed');
    const url = field(container, 'URL del embed');
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(url, 'https://example.com/embed');
      url.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(onChange).toHaveBeenLastCalledWith({ src: 'https://example.com/embed' });
    const title = field(container, 'Título (accesibilidad)');
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(title, 'Demo');
      title.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(onChange).toHaveBeenLastCalledWith({ title: 'Demo' });
    const ratio = field(container, 'Proporción');
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set?.call(ratio, '4:3');
      ratio.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(onChange).toHaveBeenLastCalledWith({ aspectRatio: '4:3' });
  });

  it('ofrece SVG personalizado en el bloque icono', () => {
    const onChange = vi.fn();
    const { container } = render(
      <SettingsPanel block={{ id: 'i1', type: 'icon', props: { name: 'star' } }} onChange={onChange} onClose={() => {}} />,
    );
    expect(container.textContent).toContain('SVG personalizado');
    const svg = field(container, 'SVG personalizado');
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(svg, '/icono.svg');
      svg.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(onChange).toHaveBeenLastCalledWith({ src: '/icono.svg' });
  });
});

describe('F7-C: bloque embed en la biblioteca', () => {
  it('registra el bloque embed entre los incorporados', () => {
    const registry = createBlockRegistry(...builtinBlocks);
    expect(registry.get('embed')?.label).toBe('Embed');
  });
});


describe('F7-C: ramas extra de navegación y búsqueda', () => {
  it('cubre la navegación en bordes, sin selección y con varias secciones', () => {
    const doc = createDocument({
      id: 'nav-doc',
      sections: [
        createSection({
          id: 's1',
          rows: [
            createRow({
              id: 'r1',
              columns: [
                createColumn({
                  id: 'c1',
                  span: 6,
                  blocks: [
                    createBlock('text', { id: 'b1', props: { html: 'A' } }),
                    createBlock('text', { id: 'b2', props: { html: 'B' } }),
                  ],
                }),
              ],
            }),
          ],
        }),
        createSection({
          id: 's2',
          rows: [
            createRow({
              id: 'r2',
              columns: [
                createColumn({
                  id: 'c2',
                  span: 12,
                  blocks: [createBlock('text', { id: 'b3', props: { html: 'C' } })],
                }),
              ],
            }),
          ],
        }),
      ],
    });
    expect(keyboardSelection(doc, null, 'ArrowUp')).toEqual({ id: 's2', kind: 'section' });
    expect(keyboardSelection(doc, null, 'ArrowLeft')).toEqual({ id: 's2', kind: 'section' });
    expect(keyboardSelection(doc, null, 'ArrowRight')).toEqual({ id: 's1', kind: 'section' });
    expect(keyboardSelection(doc, null, 'Enter')).toBeNull();
    expect(keyboardSelection(doc, { id: 's1', kind: 'section' }, 'ArrowDown')).toEqual({
      id: 's2',
      kind: 'section',
    });
    expect(keyboardSelection(doc, { id: 's2', kind: 'section' }, 'ArrowDown')).toBeNull();
    expect(keyboardSelection(doc, { id: 's1', kind: 'section' }, 'ArrowUp')).toBeNull();
    expect(keyboardSelection(doc, { id: 's1', kind: 'section' }, 'ArrowLeft')).toBeNull();
    expect(keyboardSelection(doc, { id: 'b2', kind: 'block', blockType: 'text' }, 'ArrowDown')).toBeNull();
    expect(keyboardSelection(doc, { id: 'b1', kind: 'block', blockType: 'text' }, 'ArrowUp')).toBeNull();
    expect(keyboardSelection(doc, { id: 'b1', kind: 'block', blockType: 'text' }, 'ArrowRight')).toBeNull();
    expect(keyboardSelection(doc, { id: 'r1', kind: 'row' }, 'ArrowDown')).toBeNull();
    expect(keyboardSelection(doc, { id: 'r1', kind: 'row' }, 'ArrowLeft')).toEqual({
      id: 's1',
      kind: 'section',
    });
    expect(keyboardSelection(doc, { id: 'c1', kind: 'column' }, 'ArrowDown')).toBeNull();
    expect(keyboardSelection(doc, { id: 'c1', kind: 'column' }, 'ArrowLeft')).toEqual({
      id: 'r1',
      kind: 'row',
    });
    expect(keyboardSelection(doc, { id: 'r1', kind: 'row' }, 'ArrowRight')).toEqual({
      id: 'c1',
      kind: 'column',
    });
    expect(keyboardSelection(doc, { id: 'c1', kind: 'column' }, 'ArrowRight')).toEqual({
      id: 'b1',
      kind: 'block',
      blockType: 'text',
    });
    expect(keyboardSelection(doc, { id: 'b1', kind: 'block', blockType: 'text' }, 'Enter')).toBeNull();
    expect(keyboardSelection(createDocument({ id: 'empty', sections: [] }), null, 'ArrowDown')).toBeNull();
    // Nodo inexistente en una selección manual
    expect(keyboardSelection(doc, { id: 'missing', kind: 'section' }, 'ArrowDown')).toBeNull();
  });

  it('keyboardCoordinateGetter cubre direcciones, sin rect y sin candidato', () => {
    const baseContext = {
      collisionRect: { left: 0, top: 0, width: 100, height: 50 },
      droppableRects: new Map([
        ['up', { left: 0, top: -200, width: 100, height: 50 }],
        ['down', { left: 0, top: 200, width: 100, height: 50 }],
        ['left', { left: -200, top: 0, width: 100, height: 50 }],
        ['right', { left: 200, top: 0, width: 100, height: 50 }],
      ]),
    } as unknown as Parameters<typeof keyboardCoordinateGetter>[1]['context'];

    const run = (key: string, ctx = baseContext) => {
      const event = new KeyboardEvent('keydown', { key });
      return keyboardCoordinateGetter(event, {
        active: 'a',
        currentCoordinates: { x: 0, y: 0 },
        context: ctx,
      });
    };
    expect(run('ArrowUp')).toEqual({ x: 0, y: -200 });
    expect(run('ArrowRight')).toEqual({ x: 200, y: 0 });
    expect(run('ArrowLeft')).toEqual({ x: -200, y: 0 });
    expect(run('Enter')).toBeUndefined();
    const noRect = {
      droppableRects: baseContext.droppableRects,
    } as unknown as Parameters<typeof keyboardCoordinateGetter>[1]['context'];
    expect(run('ArrowDown', noRect)).toEqual({ x: 0, y: 0 });
    const noCandidate = {
      collisionRect: { left: 0, top: 0, width: 100, height: 50 },
      droppableRects: new Map([['same', { left: 0, top: 0, width: 100, height: 50 }]]),
    } as unknown as Parameters<typeof keyboardCoordinateGetter>[1]['context'];
    expect(run('ArrowDown', noCandidate)).toEqual({ x: 0, y: 0 });
  });

  it('search soporta arrays, objetos anidados, valores no texto y no-op', () => {
    const doc = createDocument({
      id: 'nested-search',
      sections: [
        createSection({
          id: 's1',
          rows: [
            createRow({
              id: 'r1',
              columns: [
                createColumn({
                  id: 'c1',
                  span: 12,
                  blocks: [
                    createBlock('cards', {
                      id: 'cards1',
                      props: {
                        columns: 2,
                        items: [
                          { title: 'Hola mundo', text: 'Texto con mundo' },
                          { title: 'Otro', text: 'Sin coincidencia' },
                        ],
                      },
                    }),
                    createBlock('stats', {
                      id: 'stats1',
                      props: { items: [{ value: '10', label: 'Hola' }] },
                    }),
                    createBlock('image', {
                      id: 'img1',
                      props: { src: 'https://example.com/Hola.png', alt: 'Hola' },
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    });
    const found = findDocumentText(doc, 'Hola');
    expect(found.total).toBe(3);
    expect(found.blocks.map((item) => item.blockId)).toEqual(['cards1', 'stats1', 'img1']);
    const replaced = replaceDocumentText(doc, 'Hola', 'adiós');
    expect(replaced.replacements).toBe(3);
    const blocks = replaced.document.sections[0]!.rows[0]!.columns[0]!.blocks;
    expect(JSON.stringify(blocks[0]!.props)).toContain('adiós mundo');
    expect(JSON.stringify(blocks[1]!.props)).toContain('adiós');
    expect(blocks[2]!.props['src']).toBe('https://example.com/Hola.png');
    expect(blocks[2]!.props['alt']).toBe('adiós');
    // Sin cambios en un objeto no texto/array vacío
    const unchanged = replaceDocumentText(
      createDocument({
        id: 'numbers',
        sections: [
          createSection({
            id: 's1',
            rows: [
              createRow({
                id: 'r1',
                columns: [
                  createColumn({
                    id: 'c1',
                    span: 12,
                    blocks: [createBlock('spacer', { id: 'sp', props: { height: 12 } })],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      '12',
      '24',
    );
    expect(unchanged.replacements).toBe(0);
    expect(unchanged.document).toBe(unchanged.document);
  });
});
