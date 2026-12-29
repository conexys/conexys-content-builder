import { describe, expect, it } from 'vitest';
import { validateDocument } from '@conexys/content-builder-schema';
import {
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
} from '../src/index.js';
import { sampleDocument, sequence } from './helpers.js';

describe('createBlock', () => {
  it('usa las props por defecto y permite override', () => {
    const block = createBlock('heading', { id: 'h1', props: { text: 'Hola' } });
    expect(block).toEqual({
      id: 'h1',
      type: 'heading',
      props: { text: 'Hola', level: 2, align: 'left' },
    });
  });

  it('genera IDs con la fábrica indicada', () => {
    const block = createBlock('text', {}, { idFactory: sequence('blk') });
    expect(block.id).toBe('blk-1');
    expect(block.props).toEqual({ html: '' });
  });

  it('lanza con tipo desconocido', () => {
    expect(() => createBlock('inexistente')).toThrow('Tipo de bloque desconocido');
  });

  it('lanza con props inválidas o claves extra', () => {
    expect(() => createBlock('heading', { props: { level: 9 } })).toThrow('Props inválidas');
    expect(() => createBlock('text', { props: { html: 'x', extra: 1 } })).toThrow(
      'Props inválidas',
    );
  });

  it('lanza con ID inválido', () => {
    expect(() => createBlock('text', { id: 'id con espacios' })).toThrow('Bloque inválido');
  });

  it('guardar meta', () => {
    const block = createBlock('spacer', { id: 'sp', meta: { label: 'Espacio' } });
    expect(block.meta).toEqual({ label: 'Espacio' });
  });
});

describe('createColumn', () => {
  it('crea una columna de ancho completo por defecto', () => {
    const column = createColumn({ id: 'c1' }, { idFactory: sequence() });
    expect(column).toEqual({ id: 'c1', span: 12, blocks: [] });
  });

  it('acepta span, bloques y ajustes', () => {
    const block = createBlock('text', { id: 'b1' });
    const column = createColumn({
      id: 'c1',
      span: 4,
      blocks: [block],
      settings: { verticalAlign: 'end' },
    });
    expect(column.span).toBe(4);
    expect(column.blocks).toHaveLength(1);
    expect(column.settings).toEqual({ verticalAlign: 'end' });
  });

  it('rechaza spans fuera de rango', () => {
    expect(() => createColumn({ span: 0 })).toThrow('span inválido');
    expect(() => createColumn({ span: 13 })).toThrow('span inválido');
    expect(() => createColumn({ span: 2.5 })).toThrow('span inválido');
  });
});

describe('createRow', () => {
  it('crea fila con una columna por defecto', () => {
    const row = createRow({ id: 'r1' }, { idFactory: sequence('x') });
    expect(row.columns).toHaveLength(1);
    expect(row.columns[0]?.span).toBe(12);
    expect(row.columns[0]?.id).toBe('x-1');
  });

  it('rechaza filas cuya suma de spans supera 12', () => {
    const columns = [
      createColumn({ id: 'c1', span: 6 }),
      createColumn({ id: 'c2', span: 7 }),
    ];
    expect(() => createRow({ id: 'r1', columns })).toThrow('supera 12');
  });

  it('guarda ajustes y valida', () => {
    const row = createRow({ id: 'r1', settings: { gap: 12 } });
    expect(row.settings).toEqual({ gap: 12 });
    expect(() => createRow({ id: 'r1', settings: { gap: -1 } })).toThrow('Fila inválida');
  });
});

describe('createSection', () => {
  it('crea sección con fila y columna vacías', () => {
    const section = createSection({ id: 's1' }, { idFactory: sequence() });
    expect(section.rows).toHaveLength(1);
    expect(section.rows[0]?.columns).toHaveLength(1);
  });

  it('rechaza ajustes inválidos', () => {
    expect(() => createSection({ id: 's1', settings: { padding: { top: -1 } } })).toThrow(
      'Sección inválida',
    );
  });
});

describe('createDocument', () => {
  it('crea un documento vacío con una sección editable', () => {
    const document = createDocument({}, { idFactory: sequence('n') });
    expect(document.version).toBe(1);
    expect(document.id).toBe('n-1');
    expect(document.sections).toHaveLength(1);
    expect(document.sections[0]?.id).toBe('n-2');
    expect(validateDocument(document).success).toBe(true);
  });

  it('permite un documento sin secciones', () => {
    const document = createDocument({ sections: [] });
    expect(document.sections).toEqual([]);
    expect(validateDocument(document).success).toBe(true);
  });

  it('guarda meta', () => {
    const document = createDocument({ meta: { title: 'Mi página', custom: { a: 1 } } });
    expect(document.meta?.title).toBe('Mi página');
  });

  it('rechaza IDs duplicados entre secciones', () => {
    const section = createSection({ id: 's1' });
    expect(() => createDocument({ sections: [section, section] })).toThrow('ID duplicado');
  });

  it('rechaza documentos inválidos', () => {
    const bad = { ...sampleDocument(), sections: [{ id: 's1' }] } as unknown as ReturnType<
      typeof sampleDocument
    >;
    expect(() => createDocument(bad)).toThrow('Documento inválido');
  });
});
