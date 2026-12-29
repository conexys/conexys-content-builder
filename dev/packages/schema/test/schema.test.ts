import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  BlockRegistry,
  builtinBlocks,
  createBlockRegistry,
  embedBlock,
  iconBlock,
  defaultBlockRegistry,
  defineBlock,
  DocumentVersionError,
  parseDocument,
  safeParseDocument,
  validateDocument,
} from '../src/index.js';

function validDoc() {
  return {
    version: 1,
    id: 'doc',
    meta: { title: 'Hola', language: 'es', custom: { cmsId: 42 } },
    sections: [
      {
        id: 's1',
        settings: { maxWidth: 960, padding: { top: 16 }, background: '#ffffff' },
        rows: [
          {
            id: 'r1',
            settings: { gap: 24, stackOnMobile: true },
            columns: [
              {
                id: 'c1',
                span: 6,
                blocks: [
                  { id: 'b1', type: 'text', props: { html: '<p>Hola</p>' } },
                  { id: 'b2', type: 'heading', props: { text: 'Título', level: 2 } },
                ],
              },
              {
                id: 'c2',
                span: 6,
                blocks: [{ id: 'b3', type: 'spacer', props: { height: 32 } }],
              },
            ],
          },
        ],
      },
    ],
  };
}

interface MutableBlock {
  id: string;
  type: string;
  props: Record<string, unknown>;
}
interface MutableColumn {
  id: string;
  span: number;
  blocks: MutableBlock[];
}
interface MutableRow {
  id: string;
  columns: MutableColumn[];
  settings?: Record<string, unknown>;
}
interface MutableSection {
  id: string;
  rows: MutableRow[];
  settings?: Record<string, unknown>;
}

function mutable(doc: ReturnType<typeof validDoc>): { sections: MutableSection[] } {
  return doc as unknown as { sections: MutableSection[] };
}

function messages(result: ReturnType<typeof validateDocument>): string {
  return result.success ? '' : result.error.issues.map((issue) => issue.message).join(' | ');
}

function withoutVersion(): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...validDoc() };
  delete copy['version'];
  return copy;
}

describe('validateDocument', () => {
  it('acepta un documento válido', () => {
    const result = validateDocument(validDoc());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.sections).toHaveLength(1);
      expect(result.data.meta?.title).toBe('Hola');
    }
  });

  it('rechaza IDs duplicados', () => {
    const doc = validDoc();
    mutable(doc).sections[0]!.rows[0]!.columns[1]!.blocks[0]!.id = 'b1';
    expect(messages(validateDocument(doc))).toContain('ID duplicado: "b1"');
  });

  it('rechaza un span fuera de rango', () => {
    const doc = validDoc();
    mutable(doc).sections[0]!.rows[0]!.columns[0]!.span = 13;
    expect(validateDocument(doc).success).toBe(false);
  });

  it('rechaza una fila cuya suma de spans supera 12', () => {
    const doc = validDoc();
    mutable(doc).sections[0]!.rows[0]!.columns[0]!.span = 7;
    expect(messages(validateDocument(doc))).toContain('supera 12');
  });

  it('rechaza props inválidas según el bloque', () => {
    const doc = validDoc();
    mutable(doc).sections[0]!.rows[0]!.columns[0]!.blocks[1]!.props = {
      text: 'x',
      level: 9,
    };
    expect(validateDocument(doc).success).toBe(false);
  });

  it('rechaza props con claves desconocidas', () => {
    const doc = validDoc();
    mutable(doc).sections[0]!.rows[0]!.columns[0]!.blocks[0]!.props = {
      html: '<p>x</p>',
      extra: true,
    };
    expect(validateDocument(doc).success).toBe(false);
  });

  it('rechaza tipos de bloque desconocidos', () => {
    const doc = validDoc();
    mutable(doc).sections[0]!.rows[0]!.columns[0]!.blocks[0]!.type = 'desconocido';
    expect(messages(validateDocument(doc))).toContain('Tipo de bloque desconocido: "desconocido"');
  });

  it('acepta bloques personalizados si están en el registro', () => {
    const callout = defineBlock({
      type: 'callout',
      label: 'Aviso',
      category: 'advanced',
      propsSchema: z.strictObject({ text: z.string() }),
      defaultProps: { text: 'Hola' },
    });
    const registry = createBlockRegistry(...builtinBlocks, callout);
    const doc = validDoc();
    const block = mutable(doc).sections[0]!.rows[0]!.columns[0]!.blocks[0]!;
    block.type = 'callout';
    block.props = { text: 'Aviso' };

    expect(validateDocument(doc).success).toBe(false);
    expect(validateDocument(doc, { registry }).success).toBe(true);
  });

  it('rechaza ajustes con valores no permitidos', () => {
    const doc = validDoc();
    mutable(doc).sections[0]!.settings = { background: 'url(javascript:alert(1))' };
    expect(validateDocument(doc).success).toBe(false);
  });

  it('rechaza claves desconocidas en la raíz', () => {
    const doc = { ...validDoc(), extra: true };
    expect(validateDocument(doc).success).toBe(false);
  });

  it('rechaza className inválida', () => {
    const doc = validDoc();
    mutable(doc).sections[0]!.settings = { className: 'mal"class' };
    expect(validateDocument(doc).success).toBe(false);
  });

  it('rechaza documentos sin versión o con versión inválida', () => {
    expect(validateDocument(withoutVersion()).success).toBe(false);
    expect(validateDocument({ ...validDoc(), version: '1' }).success).toBe(false);
  });

  it('admite un documento sin secciones', () => {
    expect(validateDocument({ version: 1, id: 'doc', sections: [] }).success).toBe(true);
  });
});

describe('biblioteca F5', () => {
  it('los 20 bloques incorporados validan sus props por defecto', () => {
    expect(builtinBlocks).toHaveLength(20);
    for (const definition of builtinBlocks) {
      const result = definition.propsSchema.safeParse(definition.defaultProps);
      expect(result.success, definition.type).toBe(true);
    }
  });

  it('rechaza props inválidas en los bloques nuevos', () => {
    const byType = (type: string) => builtinBlocks.find((item) => item.type === type);
    expect(byType('table')?.propsSchema.safeParse({ headers: ['A', 'B'], rows: [['solo']] }).success).toBe(false);
    expect(byType('form')?.propsSchema.safeParse({ fields: [], submitLabel: 'Enviar' }).success).toBe(false);
    expect(byType('icon')?.propsSchema.safeParse({ name: 'no-existe', size: 24 }).success).toBe(false);
    expect(byType('video')?.propsSchema.safeParse({ src: 'x', aspectRatio: '21:9' }).success).toBe(false);
    expect(
      byType('tabs')?.propsSchema.safeParse({
        tabs: Array.from({ length: 9 }, (_, index) => ({ title: `T${index}`, content: 'x' })),
      }).success,
    ).toBe(false);
  });
});

describe('parseDocument / migraciones', () => {
  it('parseDocument devuelve el documento validado', () => {
    const doc = parseDocument(validDoc());
    expect(doc.id).toBe('doc');
  });

  it('documento con versión futura lanza DocumentVersionError', () => {
    expect(() => parseDocument({ ...validDoc(), version: 2 })).toThrow(DocumentVersionError);
  });

  it('documento sin versión falla con error de versión', () => {
    const result = safeParseDocument(withoutVersion());
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toBeInstanceOf(DocumentVersionError);
  });

  it('safeParseDocument no lanza y devuelve error de validación', () => {
    const result = safeParseDocument({ version: 1, id: 'doc', sections: 'no' });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).not.toBeInstanceOf(DocumentVersionError);
  });

  it('parseDocument lanza el error de validación', () => {
    expect(() => parseDocument({ version: 1, id: 'doc', sections: 'no' })).toThrow();
  });
});

describe('BlockRegistry', () => {
  it('registra bloques incorporados', () => {
    expect(defaultBlockRegistry.size).toBe(builtinBlocks.length);
    expect(defaultBlockRegistry.has('text')).toBe(true);
    expect(defaultBlockRegistry.get('text')?.label).toBe('Texto');
    expect(defaultBlockRegistry.list().map((definition) => definition.type)).toContain('html');
  });

  it('registra un bloque nuevo y rechaza duplicados', () => {
    const registry = new BlockRegistry();
    const definition = defineBlock({
      type: 'custom',
      label: 'Custom',
      category: 'basic',
      propsSchema: z.strictObject({ value: z.string() }),
      defaultProps: { value: 'x' },
    });
    expect(registry.register(definition)).toBe(registry);
    expect(registry.size).toBe(1);
    expect(() => registry.register(definition)).toThrow('ya está registrado');
    expect(registry.has('custom')).toBe(true);
    expect(registry.get('custom')?.defaultProps).toEqual({ value: 'x' });
  });

  it('createBlockRegistry admite lista vacía', () => {
    const registry = createBlockRegistry();
    expect(registry.list()).toEqual([]);
  });
});

describe('texto enriquecido F6', () => {
  it('acepta estilos opcionales y rechaza valores fuera de rango', () => {
    const doc = validDoc();
    const blocks = mutable(doc).sections[0]!.rows[0]!.columns[0]!.blocks;
    blocks[0] = {
      id: 'b1',
      type: 'text',
      props: {
        html: '<p>Hola</p>',
        align: 'center',
        fontSize: 20,
        lineHeight: 1.6,
        letterSpacing: 0.5,
      },
    };
    expect(validateDocument(doc).success).toBe(true);

    blocks[0] = { id: 'b1', type: 'text', props: { html: '', fontSize: 8 } };
    expect(validateDocument(doc).success).toBe(false);
    blocks[0] = { id: 'b1', type: 'text', props: { html: '', lineHeight: 5 } };
    expect(validateDocument(doc).success).toBe(false);
    blocks[0] = { id: 'b1', type: 'text', props: { html: '', letterSpacing: 30 } };
    expect(validateDocument(doc).success).toBe(false);
    blocks[0] = { id: 'b1', type: 'text', props: { html: '', fontSize: 20.5 } };
    expect(validateDocument(doc).success).toBe(false);
  });
});

describe('dirección del documento F7-A', () => {
  it('acepta meta.direction ltr/rtl y rechaza otros valores', () => {
    const rtl = validDoc();
    (rtl.meta as Record<string, unknown>).direction = 'rtl';
    expect(validateDocument(rtl).success).toBe(true);
    const ltr = validDoc();
    (ltr.meta as Record<string, unknown>).direction = 'ltr';
    expect(validateDocument(ltr).success).toBe(true);
    const invalid = validDoc();
    (invalid.meta as Record<string, unknown>).direction = 'up';
    expect(validateDocument(invalid).success).toBe(false);
  });
});


describe('bloques F7-C: embed e icono SVG', () => {
  it('valida embed por defecto, proporciones y rechaza src excesivo', () => {
    expect(embedBlock.propsSchema.safeParse(embedBlock.defaultProps).success).toBe(true);
    expect(embedBlock.propsSchema.safeParse({ src: 'https://example.com/embed', aspectRatio: '21:9' }).success).toBe(true);
    expect(embedBlock.propsSchema.safeParse({ src: 'x', aspectRatio: 'raro' }).success).toBe(false);
    expect(iconBlock.propsSchema.safeParse({ name: 'star', size: 48, src: '/icon.svg' }).success).toBe(true);
    expect(embedBlock.type).toBe('embed');
    expect(iconBlock.type).toBe('icon');
  });
});
