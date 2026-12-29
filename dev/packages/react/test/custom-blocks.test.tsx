import { act, createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ContentBuilder } from '../src/index';
import type { BlockComponentProps, ContentBuilderHandle } from '../src/index';
import { customRegistry, makeCustomDocument, makeDocument } from './fixtures';
import { render } from './helpers';

function CalloutView({ block, updateProps, selected, editable }: BlockComponentProps) {
  const [clicks, setClicks] = useState(0);
  const text = typeof block.props['text'] === 'string' ? block.props['text'] : '';
  const tone = typeof block.props['tone'] === 'string' ? block.props['tone'] : 'info';
  return (
    <aside
      className={`callout callout--${tone}${selected ? ' callout--selected' : ''}`}
      data-testid="callout"
    >
      <span data-testid="callout-text">{text}</span>
      <span data-testid="callout-clicks">{clicks}</span>
      <button type="button" data-testid="callout-local" onClick={() => setClicks((n) => n + 1)}>
        local
      </button>
      <button
        type="button"
        data-testid="callout-update"
        disabled={!editable}
        onClick={() => updateProps({ text: `${text}!` })}
      >
        update
      </button>
    </aside>
  );
}

describe('ContentBuilder: bloques custom React', () => {
  it('renderiza el componente dentro del wrapper del bloque y sin contenteditable', () => {
    const { container } = render(
      <ContentBuilder
        value={makeCustomDocument()}
        registry={customRegistry}
        components={{ callout: CalloutView }}
      />,
    );
    const wrapper = container.querySelector<HTMLElement>('[data-ccb-id="b-callout"]');
    expect(wrapper).not.toBeNull();
    expect(wrapper?.getAttribute('contenteditable')).toBeNull();
    expect(wrapper?.querySelector('[data-ccb-react-root="b-callout"]')).not.toBeNull();
    expect(wrapper?.querySelector('[data-testid="callout-text"]')?.textContent).toBe('Hola');
    expect(wrapper?.querySelector('.callout--warn')).not.toBeNull();
    expect(container.querySelector('.ccb-block--text')?.textContent).toBe('Texto normal');
  });

  it('marca el bloque custom como seleccionado al hacer clic', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <ContentBuilder
        value={makeCustomDocument()}
        registry={customRegistry}
        components={{ callout: CalloutView }}
        onSelect={onSelect}
      />,
    );
    const wrapper = container.querySelector<HTMLElement>('[data-ccb-id="b-callout"]');
    expect(wrapper).not.toBeNull();
    act(() => {
      wrapper!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onSelect).toHaveBeenLastCalledWith({
      id: 'b-callout',
      kind: 'block',
      blockType: 'callout',
    });
    expect(container.querySelector('.callout--selected')).not.toBeNull();
  });

  it('updateProps despacha block/update y actualiza el componente', () => {
    const spy = vi.fn();
    const { container } = render(
      <ContentBuilder
        value={makeCustomDocument()}
        registry={customRegistry}
        components={{ callout: CalloutView }}
        onChange={spy}
      />,
    );
    const updateButton = container.querySelector<HTMLButtonElement>(
      '[data-testid="callout-update"]',
    );
    expect(updateButton).not.toBeNull();
    act(() => {
      updateButton!.click();
    });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-testid="callout-text"]')?.textContent).toBe('Hola!');
    expect(
      container.querySelector('[data-testid="callout"]')?.classList.contains('callout--selected'),
    ).toBe(true);
  });

  it('conserva el estado local del componente al reconciliar otros bloques', () => {
    const handle = createRef<ContentBuilderHandle>();
    const { container } = render(
      <ContentBuilder
        ref={handle}
        value={makeCustomDocument()}
        registry={customRegistry}
        components={{ callout: CalloutView }}
      />,
    );
    const localButton = container.querySelector<HTMLButtonElement>(
      '[data-testid="callout-local"]',
    );
    act(() => {
      localButton!.click();
    });
    expect(container.querySelector('[data-testid="callout-clicks"]')?.textContent).toBe('1');

    act(() => {
      handle.current?.editor?.dispatch({
        type: 'block/update',
        blockId: 'b-text',
        props: { html: '<p>Otro texto</p>' },
      });
    });
    expect(container.querySelector('.ccb-block--text')?.innerHTML).toBe('<p>Otro texto</p>');
    expect(container.querySelector('[data-testid="callout-clicks"]')?.textContent).toBe('1');
    expect(container.querySelector('[data-testid="callout-text"]')?.textContent).toBe('Hola');
  });

  it('pasa editable=false al componente y deshabilita su edición', () => {
    const { container } = render(
      <ContentBuilder
        value={makeCustomDocument()}
        registry={customRegistry}
        components={{ callout: CalloutView }}
        editable={false}
      />,
    );
    const button = container.querySelector<HTMLButtonElement>('[data-testid="callout-update"]');
    expect(button?.disabled).toBe(true);
    expect(container.querySelector('[data-ccb-id="b-callout"]')?.classList.contains('ccb-selected')).toBe(
      false,
    );
  });

  it('aísla los errores de un componente custom con un error boundary', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function BrokenBlock(): never {
      throw new Error('boom');
    }
    const { container } = render(
      <ContentBuilder
        value={makeCustomDocument()}
        registry={customRegistry}
        components={{ callout: BrokenBlock }}
      />,
    );
    expect(container.querySelector('.ccb-react-block-error')?.textContent).toContain('callout');
    expect(container.querySelector('.ccb-block--text')?.textContent).toBe('Texto normal');
    spy.mockRestore();
  });

  it('muestra la nota genérica en el panel de ajustes del bloque custom', () => {
    const { container } = render(
      <ContentBuilder
        value={makeCustomDocument()}
        registry={customRegistry}
        components={{ callout: CalloutView }}
      />,
    );
    const wrapper = container.querySelector<HTMLElement>('[data-ccb-id="b-callout"]');
    expect(wrapper).not.toBeNull();
    act(() => {
      wrapper!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    const gear = container.querySelector<HTMLButtonElement>('[aria-label="Ajustes del bloque"]');
    act(() => {
      gear!.click();
    });
    const panel = container.querySelector<HTMLElement>('.ccb-settings-panel');
    expect(panel?.textContent).toContain('Bloque «callout»');
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Cerrar ajustes"]')!.click();
    });
    expect(container.querySelector('.ccb-settings-panel')).toBeNull();
  });

  it('no rompe si components incluye un tipo que no está en el documento', () => {
    const { container } = render(
      <ContentBuilder
        value={makeDocument()}
        components={{ callout: CalloutView }}
      />,
    );
    expect(container.querySelectorAll('.ccb-block')).toHaveLength(7);
  });
});
