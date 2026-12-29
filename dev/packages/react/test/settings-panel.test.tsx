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


function field(
  container: HTMLElement,
  label: string,
): HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  const labelElement = Array.from(container.querySelectorAll('label')).find((item) =>
    (item.textContent ?? '').trim().startsWith(label),
  );
  const control =
    labelElement?.querySelector('input, select, textarea') ??
    container.querySelector(`[aria-label="${label}"]`);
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

  it('edita formularios, tablas, tarjetas, cifras, acordeón y pestañas con formularios declarativos', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      <SettingsPanel
        block={block('form', {
          title: 'Contacto',
          fields: [{ label: 'X', type: 'text' }],
          submitLabel: 'Enviar',
        })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    expect(container.querySelector<HTMLTextAreaElement>('textarea')).toBeNull();
    expect(field(container, 'Título').value).toBe('Contacto');
    setControlValue(field(container, 'Etiqueta del campo'), 'Nombre');
    expect(onChange).toHaveBeenLastCalledWith({
      fields: [{ label: 'Nombre', type: 'text' }],
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Añadir campo"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({
      fields: [
        { label: 'X', type: 'text' },
        { label: 'Nuevo campo', type: 'text' },
      ],
    });

    rerender(
      <SettingsPanel
        block={block('table', { headers: ['A', 'B'], rows: [['1', '2']] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    setControlValue(field(container, 'Cabecera 2'), 'B2');
    expect(onChange).toHaveBeenLastCalledWith({ headers: ['A', 'B2'] });
    setControlValue(field(container, 'Fila 1, celda 1'), '10');
    expect(onChange).toHaveBeenLastCalledWith({ rows: [['10', '2']] });

    rerender(
      <SettingsPanel
        block={block('cards', { columns: 3, items: [{ title: 'T1', text: 'D1' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    expect(field(container, 'Columnas').value).toBe('3');
    setControlValue(field(container, 'Título de la tarjeta'), 'T2');
    expect(onChange).toHaveBeenLastCalledWith({
      items: [{ title: 'T2', text: 'D1' }],
    });

    rerender(
      <SettingsPanel
        block={block('stats', { items: [{ value: '10', label: 'Años' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    setControlValue(field(container, 'Valor'), '12');
    expect(onChange).toHaveBeenLastCalledWith({ items: [{ value: '12', label: 'Años' }] });

    rerender(
      <SettingsPanel
        block={block('accordion', { items: [{ title: 'P', content: 'R' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    setControlValue(field(container, 'Título del elemento'), 'Pregunta');
    expect(onChange).toHaveBeenLastCalledWith({
      items: [{ title: 'Pregunta', content: 'R' }],
    });

    rerender(
      <SettingsPanel
        block={block('tabs', { tabs: [{ title: 'P1', content: 'C1' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    setControlValue(field(container, 'Título de la pestaña'), 'Primera');
    expect(onChange).toHaveBeenLastCalledWith({
      tabs: [{ title: 'Primera', content: 'C1' }],
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Añadir pestaña"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({
      tabs: [
        { title: 'P1', content: 'C1' },
        { title: 'Nueva pestaña', content: 'Contenido.' },
      ],
    });
  });

  it('ofrece biblioteca y subida de recursos cuando hay adaptadores', () => {
    const onChange = vi.fn();
    const uploadAdapter = {
      upload: vi.fn(async () => 'https://cdn.example.com/subida.png'),
    };
    const mediaLibrary = {
      list: vi.fn(async () => [{ name: 'Foto', url: 'https://cdn.example.com/foto.png' }]),
    };
    const { container } = render(
      <SettingsPanel
        block={block('image', { src: '' })}
        onChange={onChange}
        onClose={() => {}}
        uploadAdapter={uploadAdapter}
        mediaLibrary={mediaLibrary}
      />,
    );
    expect(container.querySelector('[aria-label="Subir URL de imagen"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Abrir biblioteca para URL de imagen"]')).not.toBeNull();
  });
});

describe('SettingsPanel: F6 (texto, pickers y editores declarativos)', () => {
  it('edita los controles de texto y los pickers de color e icono', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      <SettingsPanel block={block('text', { html: '<p>x</p>' })} onChange={onChange} onClose={() => {}} />,
    );
    setControlValue(field(container, 'Alineación'), 'center');
    expect(onChange).toHaveBeenLastCalledWith({ align: 'center' });
    setControlValue(field(container, 'Tamaño de letra (px)'), '22');
    expect(onChange).toHaveBeenLastCalledWith({ fontSize: 22 });
    setControlValue(field(container, 'Interlineado'), '1.8');
    expect(onChange).toHaveBeenLastCalledWith({ lineHeight: 1.8 });
    setControlValue(field(container, 'Espaciado entre letras (px)'), '1');
    expect(onChange).toHaveBeenLastCalledWith({ letterSpacing: 1 });
    setControlValue(field(container, 'Tamaño de letra (px)'), '');
    expect(onChange).toHaveBeenLastCalledWith({ fontSize: undefined });

    rerender(
      <SettingsPanel block={block('divider', {})} onChange={onChange} onClose={() => {}} />,
    );
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Color #dc2626"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({ color: '#dc2626' });
    setControlValue(field(container, 'Color'), '#112233');
    expect(onChange).toHaveBeenLastCalledWith({ color: '#112233' });

    rerender(<SettingsPanel block={block('icon', {})} onChange={onChange} onClose={() => {}} />);
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Icono check"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({ name: 'check' });
    setControlValue(field(container, 'Alineación'), 'right');
    expect(onChange).toHaveBeenLastCalledWith({ align: 'right' });
    setControlValue(field(container, 'Tamaño (px)'), '64');
    expect(onChange).toHaveBeenLastCalledWith({ size: 64 });
  });

  it('edita list, quote, subtitle, video y audio', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      <SettingsPanel block={block('list', { items: [] })} onChange={onChange} onClose={() => {}} />,
    );
    setControlValue(field(container, 'Elementos (uno por línea)'), 'A\nB');
    expect(onChange).toHaveBeenLastCalledWith({ items: ['A', 'B'] });
    act(() => {
      container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({ ordered: true });
    setControlValue(field(container, 'Alineación'), 'right');
    expect(onChange).toHaveBeenLastCalledWith({ align: 'right' });

    rerender(<SettingsPanel block={block('quote', {})} onChange={onChange} onClose={() => {}} />);
    setControlValue(field(container, 'Texto'), 'Cita');
    expect(onChange).toHaveBeenLastCalledWith({ text: 'Cita' });
    setControlValue(field(container, 'Autor (opcional)'), 'Autor');
    expect(onChange).toHaveBeenLastCalledWith({ cite: 'Autor' });

    rerender(<SettingsPanel block={block('subtitle', {})} onChange={onChange} onClose={() => {}} />);
    setControlValue(field(container, 'Título'), 'T');
    expect(onChange).toHaveBeenLastCalledWith({ title: 'T' });
    setControlValue(field(container, 'Subtítulo'), 'S');
    expect(onChange).toHaveBeenLastCalledWith({ subtitle: 'S' });

    rerender(<SettingsPanel block={block('video', {})} onChange={onChange} onClose={() => {}} />);
    setControlValue(field(container, 'URL del vídeo'), 'https://youtu.be/x');
    expect(onChange).toHaveBeenLastCalledWith({ src: 'https://youtu.be/x' });
    setControlValue(field(container, 'Título (accesibilidad)'), 'V');
    expect(onChange).toHaveBeenLastCalledWith({ title: 'V' });
    setControlValue(field(container, 'Pie de vídeo'), 'P');
    expect(onChange).toHaveBeenLastCalledWith({ caption: 'P' });
    setControlValue(field(container, 'Proporción'), '4:3');
    expect(onChange).toHaveBeenLastCalledWith({ aspectRatio: '4:3' });

    rerender(<SettingsPanel block={block('audio', {})} onChange={onChange} onClose={() => {}} />);
    setControlValue(field(container, 'URL del audio'), '/a.mp3');
    expect(onChange).toHaveBeenLastCalledWith({ src: '/a.mp3' });
    setControlValue(field(container, 'Título'), 'A');
    expect(onChange).toHaveBeenLastCalledWith({ title: 'A' });
    setControlValue(field(container, 'Pie'), 'Pie');
    expect(onChange).toHaveBeenLastCalledWith({ caption: 'Pie' });

    rerender(<SettingsPanel block={block('spacer', {})} onChange={onChange} onClose={() => {}} />);
    setControlValue(field(container, 'Altura (px)'), '48');
    expect(onChange).toHaveBeenLastCalledWith({ height: 48 });

    rerender(<SettingsPanel block={block('image', {})} onChange={onChange} onClose={() => {}} />);
    setControlValue(field(container, 'URL de imagen'), '/x.png');
    expect(onChange).toHaveBeenLastCalledWith({ src: '/x.png' });
    setControlValue(field(container, 'Texto alternativo'), 'Alt');
    expect(onChange).toHaveBeenLastCalledWith({ alt: 'Alt' });
    setControlValue(field(container, 'Pie de foto'), 'Pie');
    expect(onChange).toHaveBeenLastCalledWith({ caption: 'Pie' });
    setControlValue(field(container, 'Enlace'), '/go');
    expect(onChange).toHaveBeenLastCalledWith({ href: '/go' });
    setControlValue(field(container, 'Alineación'), 'left');
    expect(onChange).toHaveBeenLastCalledWith({ align: 'left' });
  });

  it('añade, edita y quita entradas en form, table y cards', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      <SettingsPanel
        block={block('form', { fields: [{ label: 'A', type: 'text' }, { label: 'B', type: 'email' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    setControlValue(field(container, 'Título'), 'Formulario');
    expect(onChange).toHaveBeenLastCalledWith({ title: 'Formulario' });
    setControlValue(field(container, 'Etiqueta del campo'), 'Nombre');
    expect(onChange).toHaveBeenLastCalledWith({
      fields: [{ label: 'Nombre', type: 'text' }, { label: 'B', type: 'email' }],
    });
    setControlValue(field(container, 'Tipo del campo'), 'tel');
    expect(onChange).toHaveBeenLastCalledWith({
      fields: [{ label: 'A', type: 'tel' }, { label: 'B', type: 'email' }],
    });
    const required = container.querySelector<HTMLInputElement>('.ccb-settings-check input')!;
    act(() => required.click());
    expect(onChange).toHaveBeenLastCalledWith({
      fields: [{ label: 'A', type: 'text', required: true }, { label: 'B', type: 'email' }],
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Quitar campo 2"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({ fields: [{ label: 'A', type: 'text' }] });
    setControlValue(field(container, 'Texto del botón'), 'Enviar');
    expect(onChange).toHaveBeenLastCalledWith({ submitLabel: 'Enviar' });
    setControlValue(field(container, 'Acción (URL opcional)'), '/api');
    expect(onChange).toHaveBeenLastCalledWith({ action: '/api' });

    rerender(
      <SettingsPanel
        block={block('table', { headers: ['A', 'B'], rows: [['1', '2'], ['3', '4']], caption: '' })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    setControlValue(field(container, 'Pie de tabla'), 'Tabla');
    expect(onChange).toHaveBeenLastCalledWith({ caption: 'Tabla' });
    setControlValue(field(container, 'Cabecera 2'), 'B2');
    expect(onChange).toHaveBeenLastCalledWith({ headers: ['A', 'B2'] });
    setControlValue(field(container, 'Fila 2, celda 1'), '30');
    expect(onChange).toHaveBeenLastCalledWith({ rows: [['1', '2'], ['30', '4']] });
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Añadir columna"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({
      headers: ['A', 'B', 'Columna 3'],
      rows: [['1', '2', ''], ['3', '4', '']],
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Añadir fila"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({
      rows: [['1', '2'], ['3', '4'], ['', '']],
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Quitar columna 1"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({
      headers: ['B'],
      rows: [['2'], ['4']],
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Quitar fila 2"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({ rows: [['1', '2']] });

    rerender(
      <SettingsPanel
        block={block('cards', { columns: 2, items: [{ title: 'A', text: 'B' }, { title: 'C', text: 'D' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    setControlValue(field(container, 'Columnas'), '4');
    expect(onChange).toHaveBeenLastCalledWith({ columns: 4 });
    setControlValue(field(container, 'Título de la tarjeta'), 'A2');
    expect(onChange).toHaveBeenLastCalledWith({
      items: [{ title: 'A2', text: 'B' }, { title: 'C', text: 'D' }],
    });
    setControlValue(field(container, 'Texto de la tarjeta'), 'B2');
    expect(onChange).toHaveBeenLastCalledWith({
      items: [{ title: 'A', text: 'B2' }, { title: 'C', text: 'D' }],
    });
    setControlValue(field(container, 'Imagen de tarjeta 1'), '/i.png');
    expect(onChange).toHaveBeenLastCalledWith({
      items: [{ title: 'A', text: 'B', image: '/i.png' }, { title: 'C', text: 'D' }],
    });
    setControlValue(field(container, 'Enlace de la tarjeta'), '/l');
    expect(onChange).toHaveBeenLastCalledWith({
      items: [{ title: 'A', text: 'B', href: '/l' }, { title: 'C', text: 'D' }],
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Quitar tarjeta 2"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({ items: [{ title: 'A', text: 'B' }] });
    rerender(
      <SettingsPanel
        block={block('cards', { columns: 2, items: [{ title: 'A', text: 'B' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Añadir tarjeta"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({
      items: [
        { title: 'A', text: 'B' },
        { title: 'Nueva tarjeta', text: 'Describe la tarjeta.' },
      ],
    });
  });

  it('añade, edita y quita entradas en stats, accordion y tabs', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      <SettingsPanel
        block={block('stats', { items: [{ value: '1', label: 'A' }, { value: '2', label: 'B' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    setControlValue(field(container, 'Valor'), '10');
    expect(onChange).toHaveBeenLastCalledWith({
      items: [{ value: '10', label: 'A' }, { value: '2', label: 'B' }],
    });
    setControlValue(field(container, 'Etiqueta'), 'Años');
    expect(onChange).toHaveBeenLastCalledWith({
      items: [{ value: '1', label: 'Años' }, { value: '2', label: 'B' }],
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Quitar cifra 2"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({ items: [{ value: '1', label: 'A' }] });
    rerender(
      <SettingsPanel
        block={block('stats', { items: [{ value: '1', label: 'A' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Añadir cifra"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({
      items: [{ value: '1', label: 'A' }, { value: '0', label: 'Nueva cifra' }],
    });

    rerender(
      <SettingsPanel
        block={block('accordion', { items: [{ title: 'P', content: 'R' }, { title: 'Q', content: 'S' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    setControlValue(field(container, 'Título del elemento'), 'Pregunta');
    expect(onChange).toHaveBeenLastCalledWith({
      items: [{ title: 'Pregunta', content: 'R' }, { title: 'Q', content: 'S' }],
    });
    setControlValue(field(container, 'Contenido del elemento'), 'Respuesta');
    expect(onChange).toHaveBeenLastCalledWith({
      items: [{ title: 'P', content: 'Respuesta' }, { title: 'Q', content: 'S' }],
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Quitar elemento 2"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({ items: [{ title: 'P', content: 'R' }] });
    rerender(
      <SettingsPanel
        block={block('accordion', { items: [{ title: 'P', content: 'R' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Añadir elemento"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({
      items: [
        { title: 'P', content: 'R' },
        { title: 'Nuevo elemento', content: 'Contenido.' },
      ],
    });

    rerender(
      <SettingsPanel
        block={block('tabs', { tabs: [{ title: 'P1', content: 'C1' }, { title: 'P2', content: 'C2' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    setControlValue(field(container, 'Título de la pestaña'), 'Primera');
    expect(onChange).toHaveBeenLastCalledWith({
      tabs: [{ title: 'Primera', content: 'C1' }, { title: 'P2', content: 'C2' }],
    });
    setControlValue(field(container, 'Contenido de la pestaña'), 'Contenido 1');
    expect(onChange).toHaveBeenLastCalledWith({
      tabs: [{ title: 'P1', content: 'Contenido 1' }, { title: 'P2', content: 'C2' }],
    });
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Quitar pestaña 2"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({ tabs: [{ title: 'P1', content: 'C1' }] });
    rerender(
      <SettingsPanel
        block={block('tabs', { tabs: [{ title: 'P1', content: 'C1' }] })}
        onChange={onChange}
        onClose={() => {}}
      />,
    );
    act(() => {
      container.querySelector<HTMLButtonElement>('[aria-label="Añadir pestaña"]')!.click();
    });
    expect(onChange).toHaveBeenLastCalledWith({
      tabs: [
        { title: 'P1', content: 'C1' },
        { title: 'Nueva pestaña', content: 'Contenido.' },
      ],
    });
  });
});
