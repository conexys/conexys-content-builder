import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { Document } from '@conexys/content-builder-schema';
import type { EditorChangeEvent } from '@conexys/content-builder-core';
import { ContentBuilder, I18nProvider, createTranslator } from '../src/index';
import type {
  AutosaveAdapter,
  AutosaveState,
  ContentBuilderProps,
  ShortcutsConfig,
} from '../src/index';
import { Modal } from '../src/Modal';
import { SettingsPanel } from '../src/SettingsPanel';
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

function pressKey(key: string, options: KeyboardEventInit = {}): void {
  act(() => {
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }),
    );
  });
}

function lastDocument(spy: ReturnType<typeof vi.fn>): Document {
  const calls = spy.mock.calls;
  const last = calls[calls.length - 1];
  if (!last) throw new Error('Sin onChange');
  return last[0] as Document;
}

describe('F7-A: i18n de la UI', () => {
  it('cambia la UI y los placeholders a inglés con locale="en"', () => {
    const { container } = render(
      <Controlled initialDocument={makeDocument()} locale="en" />,
    );
    expect(
      container.querySelector<HTMLButtonElement>('[aria-label="Add block"]')?.textContent,
    ).toContain('＋ Block');
    expect(
      container.querySelector('[aria-label="Add section"]')?.textContent,
    ).toContain('＋ Section');
    expect(
      container.querySelector('.ccb-block--text')?.getAttribute('data-placeholder'),
    ).toBe('Write some text…');

    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Add block"]')!.click();
    });
    const library = container.querySelector<HTMLElement>('[aria-label="Block library"]');
    expect(library?.textContent).toContain('Block library');
    expect(library?.querySelector('[aria-label="Search blocks"]')?.getAttribute('placeholder')).toBe(
      'Search blocks…',
    );
    expect(library?.textContent).toContain('★ Favorites');
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Add block"]')!.click();
    });

    selectNode(container, 'b-text');
    expect(container.querySelector('[aria-label="Text formatting"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Bold"]')).not.toBeNull();

    selectNode(container, 'b-image');
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Block settings"]')!.click();
    });
    const panel = container.querySelector<HTMLElement>('.ccb-settings-panel');
    expect(panel?.getAttribute('aria-label')).toBe('Settings for block image');
    expect(panel?.textContent).toContain('Image URL');
    expect(panel?.querySelector('[aria-label="Close settings"]')).not.toBeNull();
  });

  it('permite sobrescribir mensajes y traduce variables', () => {
    const { container } = render(
      <Controlled
        initialDocument={makeDocument()}
        messages={{ 'toolbar.delete': 'Borrar bloque' }}
      />,
    );
    selectNode(container, 'b-text');
    expect(container.querySelector('[aria-label="Borrar bloque"]')).not.toBeNull();
    const translate = createTranslator('en', { 'common.close': 'Dismiss' });
    expect(translate('common.close')).toBe('Dismiss');
    expect(translate('settings.columnsOption', { n: 3 })).toBe('3 columns');
  });

  it('SettingsPanel usa el contexto de idioma directamente', () => {
    const { container } = render(
      <I18nProvider locale="en">
        <SettingsPanel
          block={{ id: 'b1', type: 'image', props: {} }}
          onChange={() => {}}
          onClose={() => {}}
        />
      </I18nProvider>,
    );
    expect(container.textContent).toContain('Image URL');
    expect(container.querySelector('[aria-label="Close settings"]')).not.toBeNull();
  });
});

describe('F7-A: RTL', () => {
  it('aplica dir al wrapper y al documento, y lo toma de meta.direction', () => {
    const { container } = render(
      <Controlled initialDocument={makeDocument()} dir="rtl" />,
    );
    expect(container.firstElementChild?.getAttribute('dir')).toBe('rtl');
    expect(container.querySelector('.ccb-document')?.getAttribute('dir')).toBe('rtl');

    const documentWithDirection = makeDocument();
    (documentWithDirection.meta as Record<string, unknown>).direction = 'rtl';
    const second = render(<ContentBuilder value={documentWithDirection} />);
    expect(second.container.firstElementChild?.getAttribute('dir')).toBe('rtl');
    expect(second.container.querySelector('.ccb-document')?.getAttribute('dir')).toBe(
      'rtl',
    );
  });

  it('quita dir si el prop se vuelve undefined y el documento no tiene dirección', () => {
    const { container, rerender } = render(
      <Controlled initialDocument={makeDocument()} dir="rtl" />,
    );
    rerender(<Controlled initialDocument={makeDocument()} />);
    expect(container.firstElementChild?.getAttribute('dir')).toBeNull();
    expect(container.querySelector('.ccb-document')?.getAttribute('dir')).toBeNull();
  });
});

describe('F7-A: autosave adapter', () => {
  it('hace debounce, notifica estados y guarda el último documento', async () => {
    const save = vi.fn(async () => {});
    const adapter: AutosaveAdapter = { save, delayMs: 10 };
    const statuses: AutosaveState[] = [];
    const { container } = render(
      <Controlled
        initialDocument={makeDocument()}
        autosaveAdapter={adapter}
        onAutosaveStatus={(state) => statuses.push(state)}
      />,
    );
    selectNode(container, 'b-text');
    pressKey('Delete');
    pressKey('z', { ctrlKey: true });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 40));
    });

    expect(save).toHaveBeenCalledTimes(1);
    const [savedDoc, meta] = save.mock.calls[0]! as unknown as [
      Document,
      { revision: number; source: string; signal: AbortSignal },
    ];
    expect(savedDoc.sections[0]!.rows[0]!.columns[0]!.blocks.map((block) => block.id)).toEqual([
      'b-text',
      'b-heading',
    ]);
    expect(meta.revision).toBe(2);
    expect(meta.source).toBe('undo');
    expect(meta.signal).toBeInstanceOf(AbortSignal);
    expect(statuses.map((state) => state.status)).toEqual(
      expect.arrayContaining(['pending', 'saving', 'saved']),
    );
    expect(statuses[statuses.length - 1]?.status).toBe('saved');
    expect(statuses[statuses.length - 1]?.revision).toBe(2);
  });

  it('notifica error si el adaptador falla', async () => {
    const adapter: AutosaveAdapter = {
      save: vi.fn(async () => Promise.reject(new Error('sin red'))),
      delayMs: 5,
    };
    const statuses: AutosaveState[] = [];
    const { container } = render(
      <Controlled
        initialDocument={makeDocument()}
        autosaveAdapter={adapter}
        onAutosaveStatus={(state) => statuses.push(state)}
      />,
    );
    selectNode(container, 'b-text');
    pressKey('Delete');
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(statuses.some((state) => state.status === 'error')).toBe(true);
    expect(statuses[statuses.length - 1]?.error).toBeInstanceOf(Error);
  });

  it('no guarda si no hay adaptador', async () => {
    const statuses: AutosaveState[] = [];
    const { container } = render(
      <Controlled
        initialDocument={makeDocument()}
        onAutosaveStatus={(state) => statuses.push(state)}
      />,
    );
    selectNode(container, 'b-text');
    pressKey('Delete');
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(statuses).toEqual([]);
  });
});

describe('F7-A: atajos configurables', () => {
  it('permite remapear y desactivar atajos', () => {
    const spy = vi.fn();
    const shortcuts: ShortcutsConfig = {
      delete: 'Mod+Backspace',
      undo: null,
      duplicate: 'Mod+Shift+D',
    };
    const { container } = render(
      <Controlled initialDocument={makeDocument()} onChangeSpy={spy} shortcuts={shortcuts} />,
    );
    selectNode(container, 'b-text');
    pressKey('Delete');
    expect(spy).not.toHaveBeenCalled();

    pressKey('Backspace', { ctrlKey: true });
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks.map((b) => b.id)).toEqual([
      'b-heading',
    ]);

    const callsAfterDelete = spy.mock.calls.length;
    pressKey('z', { ctrlKey: true });
    expect(spy.mock.calls.length).toBe(callsAfterDelete);

    selectNode(container, 'b-heading');
    pressKey('d', { ctrlKey: true, shiftKey: true });
    expect(lastDocument(spy).sections[0]!.rows[0]!.columns[0]!.blocks).toHaveLength(2);
  });
});

describe('F7-A: Modal con focus trap y restauración', () => {
  it('enfoca el primer control, atrapa Tab y restaura el foco al cerrar', () => {
    const trigger = document.createElement('button');
    trigger.textContent = 'Abrir';
    document.body.append(trigger);
    trigger.focus();
    const onClose = vi.fn();
    const { container, rerender } = render(
      <Modal title="Focus" onClose={onClose}>
        <button type="button">Uno</button>
        <button type="button">Dos</button>
      </Modal>,
    );
    const dialog = container.querySelector<HTMLElement>('.ccb-modal')!;
    const closeButton = dialog.querySelector<HTMLButtonElement>('[aria-label="Cerrar"]')!;
    expect(document.activeElement).toBe(closeButton);

    const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button'));
    const last = buttons[buttons.length - 1]!;
    last.focus();
    act(() => {
      last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    });
    expect(document.activeElement).toBe(closeButton);

    act(() => {
      closeButton.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }),
      );
    });
    expect(document.activeElement).toBe(last);

    rerender(<span />);
    expect(document.activeElement).toBe(trigger);
  });
});
