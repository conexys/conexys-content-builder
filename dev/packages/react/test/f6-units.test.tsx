import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { defaultAssetAccept, normalizeUploadResult } from '../src/assets';
import { ColorPicker } from '../src/ColorPicker';
import { IconPicker } from '../src/IconPicker';
import { MediaPicker } from '../src/MediaPicker';
import { Modal } from '../src/Modal';
import { render } from './helpers';


function setInputValue(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  act(() => {
    if (setter) setter.call(input, value);
    else input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('F6: utilidades de assets', () => {
  it('normaliza resultados de subida y rechaza URLs vacías', () => {
    expect(normalizeUploadResult('  https://x.test/a.png  ')).toEqual({
      url: 'https://x.test/a.png',
    });
    expect(normalizeUploadResult('   ')).toBeNull();
    expect(normalizeUploadResult({ name: 'Foto', url: '  /foto.png ' })).toEqual({
      name: 'Foto',
      url: '/foto.png',
    });
    expect(normalizeUploadResult({ url: '  ' })).toBeNull();
    expect(normalizeUploadResult(null as unknown as string)).toBeNull();
  });

  it('propone accept por tipo de recurso', () => {
    expect(defaultAssetAccept('image')).toBe('image/*');
    expect(defaultAssetAccept('video')).toBe('video/*');
    expect(defaultAssetAccept('audio')).toBe('audio/*');
    expect(defaultAssetAccept('file')).toBe('');
  });
});

describe('F6: Modal reutilizable', () => {
  it('cierra con el botón, Escape y clic en el fondo; no con clic dentro', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Modal title="Prueba" onClose={onClose}>
        <p>Contenido</p>
      </Modal>,
    );
    expect(container.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe('Prueba');
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Cerrar"]')!.click();
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    const dialog = container.querySelector<HTMLElement>('.ccb-modal')!;
    act(() => {
      dialog.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    const backdrop = container.querySelector<HTMLElement>('.ccb-modal-backdrop')!;
    act(() => {
      backdrop.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(2);

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});

describe('F6: pickers reutilizables', () => {
  it('ColorPicker emite cambios desde la paleta y desde el input', () => {
    const onChange = vi.fn();
    const { container } = render(<ColorPicker label="Color" value="#e5e7eb" onChange={onChange} />);
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Color #dc2626"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith('#dc2626');
    const input = container.querySelector<HTMLInputElement>('input[type="color"]')!;
    setInputValue(input, '#112233');
    expect(onChange).toHaveBeenLastCalledWith('#112233');
  });

  it('IconPicker usa el desplegable y la rejilla', () => {
    const onChange = vi.fn();
    const { container } = render(<IconPicker value="star" onChange={onChange} />);
    const select = container.querySelector<HTMLSelectElement>('select')!;
    act(() => {
      select.value = 'check';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(onChange).toHaveBeenLastCalledWith('check');
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Icono heart"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith('heart');
  });

  it('MediaPicker muestra recursos no imagen y permite filtrar y vaciar', async () => {
    const mediaLibrary = {
      list: vi.fn(async () => [{ name: 'Clip', url: 'https://cdn.test/clip.mp4' }]),
    };
    const onSelect = vi.fn();
    const { container } = render(
      <MediaPicker
        kind="video"
        mediaLibrary={mediaLibrary}
        onSelect={onSelect}
        onClose={() => {}}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.textContent).toContain('VIDEO');
    expect(container.querySelector('img.ccb-media-thumb')).toBeNull();
    const search = container.querySelector<HTMLInputElement>('[aria-label="Buscar en la biblioteca"]')!;
    setInputValue(search, 'nada');
    expect(container.textContent).toContain('No hay recursos disponibles.');
    setInputValue(search, 'clip');
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Elegir Clip"]')!.click();
    });
    expect(onSelect).toHaveBeenCalledWith({ name: 'Clip', url: 'https://cdn.test/clip.mp4' });
  });
});
