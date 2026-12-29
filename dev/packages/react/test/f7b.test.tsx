import { act, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { Document } from '@conexys/content-builder-schema';
import {
  BUILTIN_TEMPLATES,
  ContentBuilder,
  PluginRegistry,
  builtinBlocks,
  cloneDocument,
  createBlockRegistry,
  createDocument,
  createLocalSnippetAdapter,
  createLocalTemplateAdapter,
  defineBlock,
  definePlugin,
  loadSnippets,
  registerAction,
  registerBlock,
  registerPlugin,
  resetPlugins,
} from '../src/index';
import type {
  BlockComponentProps,
  ContentBuilderProps,
  PluginActionContext,
  SnippetDefinition,
  TemplateAdapter,
  TemplateDefinition,
} from '../src/index';
import { makeDocument } from './fixtures';
import { render } from './helpers';

afterEach(() => {
  resetPlugins();
  vi.unstubAllGlobals();
});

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

function selectNode(container: HTMLElement, id: string): void {
  const element = container.querySelector<HTMLElement>(`[data-ccb-id="${id}"]`);
  if (!element) throw new Error(`No existe el nodo ${id}`);
  act(() => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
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

async function flush(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    await Promise.resolve();
  });
}

async function openOrganizer(container: HTMLElement): Promise<HTMLElement> {
  const open = container.querySelector<HTMLButtonElement>('[aria-label="Plantillas"]');
  if (!open) throw new Error('No existe el botón Plantillas');
  await act(async () => {
    open.click();
    await Promise.resolve();
  });
  await flush();
  const modal = container.querySelector<HTMLElement>(
    '[role="dialog"][aria-label="Plantillas y snippets"]',
  );
  if (!modal) throw new Error('No se abrió el modal de plantillas');
  return modal;
}

function lastDocument(spy: ReturnType<typeof vi.fn>): Document {
  const calls = spy.mock.calls;
  const last = calls[calls.length - 1];
  if (!last) throw new Error('Sin onChange');
  return last[0] as Document;
}

describe('F7-B: utilidades de plantillas y snippets', () => {
  it('incluye plantillas incorporadas válidas y clona documentos sin compartir referencias', () => {
    expect(BUILTIN_TEMPLATES.length).toBeGreaterThanOrEqual(2);
    const original = makeDocument();
    const copy = cloneDocument(original);
    expect(copy).toEqual(original);
    expect(copy).not.toBe(original);
    expect(copy.sections[0]).not.toBe(original.sections[0]);
  });

  it('createLocalTemplateAdapter guarda, lista y elimina en localStorage', async () => {
    const adapter = createLocalTemplateAdapter('ccb-test-templates');
    const template: TemplateDefinition = {
      id: 'tpl-test',
      name: 'Prueba',
      document: makeDocument(),
    };
    await adapter.save?.(template);
    expect(await adapter.list()).toEqual([template]);
    await adapter.save?.({ ...template, name: 'Prueba actualizada' });
    expect((await adapter.list())[0]?.name).toBe('Prueba actualizada');
    expect(window.localStorage.getItem('ccb-test-templates')).toContain('tpl-test');

    await adapter.remove?.('tpl-test');
    expect(await adapter.list()).toEqual([]);
    window.localStorage.setItem('ccb-test-templates', 'no-es-json');
    expect(await adapter.list()).toEqual([]);
  });

  it('createLocalSnippetAdapter guarda y filtra entradas inválidas', async () => {
    const adapter = createLocalSnippetAdapter('ccb-test-snippets');
    const snippet: SnippetDefinition = {
      id: 'snip-test',
      name: 'Texto',
      block: { id: 'b1', type: 'text', props: { html: '<p>Hola</p>' } },
    };
    await adapter.save?.(snippet);
    expect(await adapter.list()).toEqual([snippet]);
    await adapter.save?.({ ...snippet, name: 'Texto actualizado' });
    expect((await adapter.list())[0]?.name).toBe('Texto actualizado');
    await adapter.save?.({ ...snippet, name: 'Texto' });
    window.localStorage.setItem(
      'ccb-test-snippets',
      JSON.stringify([snippet, { id: 'malo' }]),
    );
    expect(await adapter.list()).toEqual([snippet]);
    await adapter.remove?.('snip-test');
    expect(await adapter.list()).toEqual([]);
  });

  it('loadSnippets acepta array, JSON, { snippets } y URL', async () => {
    const snippet: SnippetDefinition = {
      id: 's1',
      name: 'S',
      block: { id: 'b1', type: 'text', props: { html: 'Hola' } },
    };
    expect(await loadSnippets([snippet])).toEqual([snippet]);
    expect(await loadSnippets(JSON.stringify([snippet]))).toEqual([snippet]);
    expect(await loadSnippets(JSON.stringify({ snippets: [snippet] }))).toEqual([snippet]);
    expect(await loadSnippets('[{"id":"x"}]')).toEqual([]);

    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ snippets: [snippet] }),
    }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await loadSnippets('https://example.test/snippets.json')).toEqual([snippet]);
    expect(fetchMock).toHaveBeenCalledWith('https://example.test/snippets.json');

    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 })));
    await expect(loadSnippets('https://example.test/falta.json')).rejects.toThrow('404');
  });
});

describe('F7-B: plantillas en la UI', () => {
  it('abre el modal, previsualiza, aplica una plantilla y deshace en un paso', async () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );
    const modal = await openOrganizer(container);
    expect(modal.textContent).toContain('Landing básica');
    expect(modal.textContent).toContain('Página de contacto');

    act(() => {
      buttonByText(modal, 'Página de contacto').click();
    });
    expect(modal.querySelector('.ccb-template-preview')?.textContent).toContain('Hablemos');
    act(() => {
      buttonByText(modal, 'Aplicar plantilla').click();
    });
    expect(
      container.querySelector('[aria-label="Plantillas y snippets"]'),
    ).toBeNull();
    expect(lastDocument(spy).meta?.title).toBe('Página de contacto');
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns).toHaveLength(2);

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }),
      );
    });
    expect(lastDocument(spy).meta?.title).toBe('Ejemplo React');
    expect(lastDocument(spy).sections).toHaveLength(1);
  });

  it('guarda y elimina plantillas propias con el adaptador local', async () => {
    const { container } = render(<Controlled initialDocument={makeDocument()} />);
    const modal = await openOrganizer(container);
    setValue(
      modal.querySelector<HTMLInputElement>('[aria-label="Nombre de la plantilla"]')!,
      'Mi plantilla',
    );
    await act(async () => {
      buttonByText(modal, 'Guardar documento actual').click();
      await Promise.resolve();
    });
    await flush();
    expect(modal.textContent).toContain('Mi plantilla');
    expect(window.localStorage.getItem('ccb-user-templates-v1')).toContain('Mi plantilla');

    act(() => {
      buttonByText(modal, 'Mi plantilla').click();
    });
    await act(async () => {
      buttonByText(modal, 'Eliminar plantilla').click();
      await Promise.resolve();
    });
    await flush();
    expect(modal.textContent).not.toContain('Mi plantilla');
  });

  it('muestra error si el adaptador de plantillas falla', async () => {
    const failing: TemplateAdapter = {
      list: vi.fn(async () => Promise.reject(new Error('caído'))),
    };
    const { container } = render(
      <Controlled initialDocument={makeDocument()} templateAdapter={failing} />,
    );
    const modal = await openOrganizer(container);
    expect(modal.querySelector('[role="alert"]')?.textContent).toContain(
      'No se pudieron cargar',
    );
  });
});

describe('F7-B: snippets en la UI', () => {
  it('guarda el bloque seleccionado, inserta el snippet y lo elimina', async () => {
    const spy = vi.fn();
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} />,
    );
    selectNode(container, 'b-text');
    const modal = await openOrganizer(container);
    act(() => {
      buttonByText(modal, 'Snippets').click();
    });
    const nameInput = modal.querySelector<HTMLInputElement>('[aria-label="Nombre del snippet"]')!;
    setValue(nameInput, 'Mi texto');
    await act(async () => {
      buttonByText(modal, 'Guardar bloque seleccionado').click();
      await Promise.resolve();
    });
    await flush();
    expect(modal.textContent).toContain('Mi texto');
    expect(window.localStorage.getItem('ccb-user-snippets-v1')).toContain('Mi texto');

    act(() => {
      modal.querySelector<HTMLButtonElement>('[aria-label="Insertar Mi texto"]')!.click();
    });
    expect(
      container.querySelector('[aria-label="Plantillas y snippets"]'),
    ).toBeNull();
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks).toHaveLength(3);

    const modal2 = await openOrganizer(container);
    act(() => {
      buttonByText(modal2, 'Snippets').click();
    });
    await act(async () => {
      modal2.querySelector<HTMLButtonElement>('[aria-label="Eliminar Mi texto"]')!.click();
      await Promise.resolve();
    });
    await flush();
    expect(modal2.textContent).not.toContain('Mi texto');
  });

  it('deshabilita guardar snippet sin bloque seleccionado', async () => {
    const { container } = render(<Controlled initialDocument={makeDocument()} />);
    const modal = await openOrganizer(container);
    act(() => {
      buttonByText(modal, 'Snippets').click();
    });
    expect(modal.textContent).toContain('Selecciona un bloque');
    const save = buttonByText(modal, 'Guardar bloque seleccionado');
    expect(save.disabled).toBe(true);
  });
});

describe('F7-B: API de plugins', () => {
  const badgeDefinition = defineBlock({
    type: 'badge',
    label: 'Insignia',
    category: 'basic',
    description: 'Bloque de plugin',
    propsSchema: z.strictObject({ text: z.string() }),
    defaultProps: { text: 'Nuevo' },
  });

  function Badge({ block }: BlockComponentProps) {
    return <span className="plugin-badge">{String(block.props['text'])}</span>;
  }

  it('aplica plugins pasados por prop (bloque + componente + acción)', () => {
    const actionSpy = vi.fn();
    const plugin = definePlugin({
      id: 'badge-plugin',
      blocks: [badgeDefinition],
      components: { badge: Badge },
      actions: [
        {
          id: 'plugin-action',
          label: 'Acción plugin',
          icon: '★',
          run: (context: PluginActionContext) => actionSpy(context),
        },
      ],
    });
    const registry = createBlockRegistry(...builtinBlocks, badgeDefinition);
    const doc = createDocument(
      {
        id: 'plugin-doc',
        sections: [
          {
            id: 's1',
            rows: [
              {
                id: 'r1',
                columns: [
                  {
                    id: 'c1',
                    span: 12,
                    blocks: [
                      { id: 'b-text', type: 'text', props: { html: '<p>Hola</p>' } },
                      { id: 'b-badge', type: 'badge', props: { text: 'Hola plugin' } },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      { registry },
    );
    const { container } = render(
      <Controlled initialDocument={doc} plugins={[plugin]} />,
    );
    expect(container.querySelector('.plugin-badge')?.textContent).toBe('Hola plugin');
    selectNode(container, 'b-badge');
    const action = container.querySelector<HTMLButtonElement>('[aria-label="Acción plugin"]');
    expect(action).not.toBeNull();
    act(() => action!.click());
    expect(actionSpy).toHaveBeenCalledTimes(1);
    const context = actionSpy.mock.calls[0]?.[0] as PluginActionContext;
    expect(context.document.sections).toHaveLength(1);
    expect(context.selection).toEqual({ id: 'b-badge', kind: 'block', blockType: 'badge' });
  });

  it('usa el registro global con registerBlock/registerAction y resetPlugins lo limpia', () => {
    const sticker = defineBlock({
      type: 'sticker',
      label: 'Pegatina',
      category: 'basic',
      propsSchema: z.strictObject({ text: z.string() }),
      defaultProps: { text: 'Sticker' },
    });
    const globalAction = vi.fn();
    registerBlock(sticker, ({ block }: BlockComponentProps) => (
      <span className="plugin-sticker">{String(block.props['text'])}</span>
    ));
    registerAction({
      id: 'global-action',
      label: 'Acción global',
      run: globalAction,
    });
    expect(
      new PluginRegistry().registerAction({ id: 'x', label: 'X', run: () => {} }),
    ).toBeInstanceOf(PluginRegistry);
    registerPlugin(
      definePlugin({
        id: 'global-extra',
        actions: [{ id: 'global-extra-action', label: 'Extra', run: () => {} }],
      }),
    );

    const registry = createBlockRegistry(...builtinBlocks, sticker);
    const doc = createDocument(
      {
        id: 'global-doc',
        sections: [
          {
            id: 's1',
            rows: [
              {
                id: 'r1',
                columns: [
                  {
                    id: 'c1',
                    span: 12,
                    blocks: [{ id: 'b-sticker', type: 'sticker', props: { text: 'Global' } }],
                  },
                ],
              },
            ],
          },
        ],
      },
      { registry },
    );
    const { container } = render(<Controlled initialDocument={doc} />);
    expect(container.querySelector('.plugin-sticker')?.textContent).toBe('Global');
    selectNode(container, 'b-sticker');
    const action = container.querySelector<HTMLButtonElement>('[aria-label="Acción global"]');
    expect(action).not.toBeNull();
    act(() => action!.click());
    expect(globalAction).toHaveBeenCalledTimes(1);
    resetPlugins();
    expect(new PluginRegistry().blocks).toEqual([]);
  });
});

describe('F7-B: PluginRegistry completo', () => {
  const pluginDefinition = defineBlock({
    type: 'plugin-chip',
    label: 'Chip',
    category: 'basic',
    propsSchema: z.strictObject({ text: z.string() }),
    defaultProps: { text: 'Chip' },
  });

  it('registra bloques, componentes y acciones, rechaza duplicados y clear limpia', () => {
    const registry = new PluginRegistry();
    const Chip = () => <span>chip</span>;
    expect(registry.registerBlock(pluginDefinition)).toBe(registry);
    expect(() => registry.registerBlock(pluginDefinition)).toThrow('ya está registrado');
    expect(registry.registerComponent('plugin-chip', Chip)).toBe(registry);
    expect(registry.components['plugin-chip']).toBe(Chip);
    const action = { id: 'chip-action', label: 'Chip', run: () => {} };
    expect(registry.registerAction(action)).toBe(registry);
    expect(() => registry.registerAction(action)).toThrow('ya está registrada');
    expect(registry.blocks).toHaveLength(1);
    expect(registry.actions).toHaveLength(1);
    expect(registry.components).toHaveProperty('plugin-chip');
    registry.clear();
    expect(registry.blocks).toEqual([]);
    expect(registry.actions).toEqual([]);
    expect(registry.components).toEqual({});
  });

  it('apply registra los bloques, componentes y acciones de un plugin', () => {
    const registry = new PluginRegistry();
    const applied = definePlugin({
      id: 'applied-plugin',
      blocks: [pluginDefinition],
      components: { 'plugin-chip': () => <span>chip</span> },
      actions: [{ id: 'applied-action', label: 'Applied', run: () => {} }],
    });
    expect(registry.apply(applied)).toBe(registry);
    expect(registry.blocks.map((block) => block.type)).toEqual(['plugin-chip']);
    expect(registry.actions.map((action) => action.id)).toEqual(['applied-action']);
    expect(registry.components).toHaveProperty('plugin-chip');
  });
});
