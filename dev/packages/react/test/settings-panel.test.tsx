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
