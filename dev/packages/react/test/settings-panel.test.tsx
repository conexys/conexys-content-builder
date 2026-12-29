import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { Block } from '@conexys/content-builder-schema';
import { SettingsPanel } from '../src/SettingsPanel';
import { render } from './helpers';

function block(type: string, props: Record<string, unknown>): Block {
  return { id: 'b1', type, props };
}

describe('SettingsPanel: valores por defecto con props incompletas', () => {
  it('heading, image y button usan sus valores por defecto', () => {
    const noop = vi.fn();
    const { container, rerender } = render(
      <SettingsPanel block={block('heading', { text: 5 })} onChange={noop} onClose={noop} />,
    );
    const headingSelects = container.querySelectorAll<HTMLSelectElement>('select');
    expect(headingSelects[0]?.value).toBe('2');
    expect(headingSelects[1]?.value).toBe('left');
    expect(container.querySelector<HTMLInputElement>('input[type="text"]')?.value).toBe('');

    rerender(<SettingsPanel block={block('image', {})} onChange={noop} onClose={noop} />);
    expect(container.querySelector<HTMLSelectElement>('select')?.value).toBe('center');

    rerender(<SettingsPanel block={block('button', {})} onChange={noop} onClose={noop} />);
    const buttonSelects = container.querySelectorAll<HTMLSelectElement>('select');
    expect(buttonSelects[0]?.value).toBe('primary');
    expect(buttonSelects[1]?.value).toBe('left');
    expect(container.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(
      false,
    );
  });

  it('divider, spacer y html usan valores por defecto', () => {
    const noop = vi.fn();
    const { container, rerender } = render(
      <SettingsPanel block={block('divider', { color: 'red' })} onChange={noop} onClose={noop} />,
    );
    expect(container.querySelector<HTMLSelectElement>('select')?.value).toBe('solid');
    expect(container.querySelector<HTMLInputElement>('input[type="color"]')?.value).toBe(
      '#e5e7eb',
    );

    rerender(<SettingsPanel block={block('spacer', {})} onChange={noop} onClose={noop} />);
    expect(container.querySelector<HTMLInputElement>('input[type="number"]')?.value).toBe('32');

    rerender(<SettingsPanel block={block('html', {})} onChange={noop} onClose={noop} />);
    expect(container.querySelector<HTMLTextAreaElement>('textarea')?.value).toBe('');
    expect(container.querySelector('.ccb-settings-warning')?.textContent).toContain('DOMPurify');
  });

  it('texto y bloques desconocidos muestran notas', () => {
    const noop = vi.fn();
    const { container, rerender } = render(
      <SettingsPanel block={block('text', {})} onChange={noop} onClose={noop} />,
    );
    expect(container.querySelector('.ccb-settings-note')?.textContent).toContain('lienzo');

    rerender(<SettingsPanel block={block('desconocido', {})} onChange={noop} onClose={noop} />);
    expect(container.querySelector('.ccb-settings-note')?.textContent).toContain('desconocido');
  });
});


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

describe('SettingsPanel: biblioteca F5', () => {
  it('list, quote, subtitle, video, audio e icon tienen formularios con defaults', () => {
    const noop = vi.fn();
    const { container, rerender } = render(
      <SettingsPanel block={block('list', { items: ['Uno', 'Dos'] })} onChange={noop} onClose={noop} />,
    );
    expect(container.querySelector<HTMLTextAreaElement>('textarea')?.value).toBe('Uno\nDos');
    expect(container.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(false);

    rerender(<SettingsPanel block={block('quote', {})} onChange={noop} onClose={noop} />);
    expect(container.querySelector<HTMLTextAreaElement>('textarea')?.value).toBe('');

    rerender(<SettingsPanel block={block('subtitle', {})} onChange={noop} onClose={noop} />);
    expect(container.querySelectorAll('input[type="text"]')).toHaveLength(2);

    rerender(<SettingsPanel block={block('video', {})} onChange={noop} onClose={noop} />);
    expect(container.querySelector<HTMLSelectElement>('select')?.value).toBe('16:9');

    rerender(<SettingsPanel block={block('audio', {})} onChange={noop} onClose={noop} />);
    expect(container.querySelectorAll('input[type="text"]')).toHaveLength(3);

    rerender(<SettingsPanel block={block('icon', {})} onChange={noop} onClose={noop} />);
    expect(container.querySelector<HTMLSelectElement>('select')?.value).toBe('star');
    expect(container.querySelector<HTMLInputElement>('input[type="number"]')?.value).toBe('48');
    expect(container.querySelector<HTMLInputElement>('input[type="color"]')?.value).toBe('#0f766e');
  });

  it('emite cambios de list, video e icon', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      <SettingsPanel block={block('list', { items: ['Uno'] })} onChange={onChange} onClose={() => {}} />,
    );
    setControlValue(container.querySelector<HTMLTextAreaElement>('textarea')!, 'A\n\nB');
    expect(onChange).toHaveBeenLastCalledWith({ items: ['A', 'B'] });

    const checkbox = container.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    act(() => {
      checkbox.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({ ordered: true });

    rerender(<SettingsPanel block={block('icon', {})} onChange={onChange} onClose={() => {}} />);
    setControlValue(container.querySelector<HTMLSelectElement>('select')!, 'check');
    expect(onChange).toHaveBeenLastCalledWith({ name: 'check' });
    setControlValue(container.querySelector<HTMLInputElement>('input[type="number"]')!, '200');
    expect(onChange).toHaveBeenLastCalledWith({ size: 128 });
    setControlValue(container.querySelector<HTMLInputElement>('input[type="color"]')!, '#112233');
    expect(onChange).toHaveBeenLastCalledWith({ color: '#112233' });
  });

  it('edita props complejas con el editor JSON y valida errores', () => {
    const onChange = vi.fn();
    const { container } = render(
      <SettingsPanel
        block={block('form', { fields: [{ label: 'X', type: 'text' }], submitLabel: 'Enviar' })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    const textarea = container.querySelector<HTMLTextAreaElement>('textarea');
    if (!textarea) throw new Error('Sin textarea JSON');
    expect(textarea.value).toContain('"submitLabel": "Enviar"');

    setControlValue(textarea, '{');
    act(() => {
      container.querySelector<HTMLButtonElement>('.ccb-settings-apply')!.click();
    });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('JSON no válido');
    expect(onChange).not.toHaveBeenCalled();

    setControlValue(textarea, '[]');
    act(() => {
      container.querySelector<HTMLButtonElement>('.ccb-settings-apply')!.click();
    });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('objeto JSON');

    setControlValue(textarea, '{"fields":[{"label":"X","type":"text"}],"submitLabel":"Go"}');
    act(() => {
      container.querySelector<HTMLButtonElement>('.ccb-settings-apply')!.click();
    });
    expect(onChange).toHaveBeenCalledWith({
      fields: [{ label: 'X', type: 'text' }],
      submitLabel: 'Go',
    });
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });
});
