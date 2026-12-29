import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  builtinBlocks,
  createBlockRegistry,
  defineBlock,
} from '@conexys/content-builder-schema';
import {
  BASE_CSS,
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
  renderDocumentToHtml,
  renderDocumentToStandaloneHtml,
} from '../src/index.js';
import { sampleDocument } from './helpers.js';

const stripScripts = (html: string): string => html.replace(/<script[\s\S]*?<\/script>/gi, '');

function oneColumnDocument(blocks: ReturnType<typeof createBlock>[]) {
  return createDocument({
    id: 'doc',
    sections: [
      createSection({
        id: 's1',
        rows: [
          createRow({
            id: 'r1',
            columns: [createColumn({ id: 'c1', span: 12, blocks })],
          }),
        ],
      }),
    ],
  });
}

describe('renderDocumentToHtml', () => {
  it('renderiza secciones, filas, columnas y bloques con ajustes', () => {
    const html = renderDocumentToHtml(sampleDocument(), { sanitizeHtml: stripScripts });

    expect(html.startsWith('<div class="ccb-document">')).toBe(true);
    expect(html).toContain('<article class="ccb-section" data-ccb-id="s2">');
    expect(html).toContain(
      '<section class="ccb-section hero" data-ccb-id="s1" style="background:#f9fafb;color:#111827">',
    );
    expect(html).toContain('max-width:900px;padding:20px 0px 20px 0px');
    expect(html).toContain(
      'class="ccb-row ccb-row--stack" data-ccb-id="r1" style="gap:20px;align-items:center;justify-content:space-between;padding:0px 0px 0px 8px;background:#ffffff"',
    );
    expect(html).toContain(
      'class="ccb-column col-a" data-ccb-id="c1" data-ccb-span="6" style="flex:6 1 0;justify-content:center;padding:4px 0px 0px 0px"',
    );
    expect(html).toContain('class="ccb-column" data-ccb-id="c2" data-ccb-span="6" style="flex:6 1 0"');

    expect(html).toContain('<p>Hola <strong>mundo</strong></p>');
    expect(html).toContain(
      '<h2 class="ccb-heading ccb-heading--2" style="text-align:center">Título &lt;raro&gt;</h2>',
    );
    expect(html).toContain('style="height:24px" aria-hidden="true"');
    expect(html).toContain(
      '<figure class="ccb-image ccb-image--right"><a href="https://example.com" target="_blank" rel="noopener noreferrer"><img src="https://example.com/a.png" alt="Alt &quot;x&quot;" loading="lazy" decoding="async"></a><figcaption>Pie</figcaption></figure>',
    );
    expect(html).toContain(
      '<hr class="ccb-divider" style="border-top-style:dashed;border-top-color:#cccccc">',
    );
    expect(html).toContain(
      'style="justify-content:center"><a class="ccb-button ccb-button--secondary" href="https://example.com/go" target="_blank" rel="noopener noreferrer">Pulsa</a>',
    );
    expect(html).toContain('<div class="embed">RAW</div>');
    expect(html).not.toContain('ccb: bloque html omitido');
  });

  it('sin sanitizeHtml escapa el texto y omite el bloque html', () => {
    const html = renderDocumentToHtml(sampleDocument());
    expect(html).toContain('&lt;p&gt;Hola &lt;strong&gt;mundo&lt;/strong&gt;&lt;/p&gt;');
    expect(html).toContain('<!-- ccb: bloque html omitido (sin sanitizeHtml ni allowRawHtml) -->');
    expect(html).not.toContain('<div class="embed">RAW</div>');
  });

  it('llama al sanitizeHtml con el HTML de texto y de html', () => {
    const calls: string[] = [];
    const sanitizer = (value: string): string => {
      calls.push(value);
      return `[[${value}]]`;
    };
    const html = renderDocumentToHtml(sampleDocument(), { sanitizeHtml: sanitizer });
    expect(calls).toEqual(['<p>Hola <strong>mundo</strong></p>', '<div class="embed">RAW</div>']);
    expect(html).toContain('[[<p>Hola <strong>mundo</strong></p>]]');
    expect(html).toContain('[[<div class="embed">RAW</div>]]');
  });

  it('allowRawHtml emite el bloque html sin sanear', () => {
    const doc = oneColumnDocument([
      createBlock('html', { id: 'raw', props: { html: '<script>alert(1)</script>' } }),
    ]);
    const html = renderDocumentToHtml(doc, { allowRawHtml: true });
    expect(html).toContain('<script>alert(1)</script>');
    expect(html).not.toContain('ccb: bloque html omitido');
  });

  it('sanea URLs peligrosas y permite data:image en imágenes', () => {
    const doc = oneColumnDocument([
      createBlock('image', { id: 'img-mal', props: { src: 'javascript:alert(1)' } }),
      createBlock('image', {
        id: 'img-data',
        props: { src: 'data:image/png;base64,iVBORw0KGgo=', alt: 'Pixel' },
      }),
      createBlock('image', {
        id: 'img-link-mal',
        props: { src: 'https://example.com/a.png', href: 'javascript:alert(1)' },
      }),
      createBlock('button', {
        id: 'btn-mal',
        props: { label: 'Malo', href: 'javascript:alert(1)' },
      }),
      createBlock('button', {
        id: 'btn-mail',
        props: { label: 'Correo', href: 'mailto:hola@example.com', newTab: true },
      }),
      createBlock('heading', { id: 'h-left', props: { text: 'Izquierda', level: 1, align: 'left' } }),
      createBlock('divider', { id: 'div-default' }),
      createBlock('spacer', { id: 'sp-default' }),
    ]);
    const html = renderDocumentToHtml(doc);

    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('data-ccb-id="img-mal"');
    expect(html).toContain(
      'src="data:image/png;base64,iVBORw0KGgo=" alt="Pixel"',
    );
    expect(html).toContain(
      '<img src="https://example.com/a.png" alt="" loading="lazy" decoding="async">',
    );
    expect(html).not.toContain('href="javascript:alert(1)"');
    expect(html).toContain('<span class="ccb-button ccb-button--primary">Malo</span>');
    expect(html).toContain(
      '<a class="ccb-button ccb-button--primary" href="mailto:hola@example.com" target="_blank" rel="noopener noreferrer">Correo</a>',
    );
    expect(html).toContain(
      '<h1 class="ccb-heading ccb-heading--1" style="text-align:left">Izquierda</h1>',
    );
    expect(html).toContain('<hr class="ccb-divider" style="border-top-style:solid">');
    expect(html).toContain('style="height:32px" aria-hidden="true"');
  });

  it('renderiza un documento vacío', () => {
    const doc = createDocument({ id: 'empty', sections: [] });
    expect(renderDocumentToHtml(doc)).toBe('<div class="ccb-document"></div>');
  });

  it('rechaza documentos inválidos', () => {
    const invalid = structuredClone(sampleDocument());
    invalid.sections[0]!.rows[0]!.columns[0]!.span = 13;
    expect(() => renderDocumentToHtml(invalid)).toThrow('documento inválido');
    expect(() => renderDocumentToStandaloneHtml(invalid)).toThrow('documento inválido');
  });

  it('admite bloques y renderers personalizados', () => {
    const callout = defineBlock({
      type: 'callout',
      label: 'Aviso',
      category: 'advanced',
      propsSchema: z.strictObject({ text: z.string() }),
      defaultProps: { text: 'Hola' },
    });
    const registry = createBlockRegistry(...builtinBlocks, callout);
    const doc = createDocument(
      {
        id: 'doc',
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
                    blocks: [createBlock('callout', { id: 'b1' }, { registry })],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
      { registry },
    );

    const withoutRenderer = renderDocumentToHtml(doc, { registry });
    expect(withoutRenderer).toContain('<!-- ccb: sin renderer para el tipo "callout" -->');
    expect(() => renderDocumentToHtml(doc)).toThrow('documento inválido');

    const withRenderer = renderDocumentToHtml(doc, {
      registry,
      renderers: {
        callout: (block) => `<aside class="aviso">${String(block.props.text)}</aside>`,
      },
    });
    expect(withRenderer).toContain('<aside class="aviso">Hola</aside>');

    const overridden = renderDocumentToHtml(sampleDocument(), {
      renderers: { heading: (block) => `<mark>${block.id}</mark>` },
    });
    expect(overridden).toContain('<mark>b2</mark>');
    expect(overridden).not.toContain('ccb-heading--2');
  });
});

describe('renderDocumentToStandaloneHtml', () => {
  it('genera un documento HTML completo con CSS y tema', () => {
    const html = renderDocumentToStandaloneHtml(sampleDocument(), {
      sanitizeHtml: stripScripts,
      title: 'Mi <título>',
      lang: 'en-US',
      theme: {
        '--ccb-color-accent': '#ff0000',
        'bad key': 'x',
        '--ccb-breakout': 'red; } body { background: black',
      },
    });

    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<html lang="en-US">');
    expect(html).toContain('<title>Mi &lt;título&gt;</title>');
    expect(html).toContain('<style data-ccb="base">');
    expect(html).toContain(BASE_CSS);
    expect(html).toContain('<style data-ccb="theme">');
    expect(html).toContain('--ccb-color-accent: #ff0000;');
    expect(html).not.toContain('bad key');
    expect(html).not.toContain('body { background');
    expect(html).toContain('<div class="ccb-document">');
    expect(html.trimEnd().endsWith('</html>')).toBe(true);
  });

  it('usa meta como valores por defecto y normaliza el idioma', () => {
    const html = renderDocumentToStandaloneHtml(sampleDocument());
    expect(html).toContain('<html lang="es">');
    expect(html).toContain('<title>Ejemplo</title>');
    expect(html).not.toContain('data-ccb="theme"');

    const fallback = renderDocumentToStandaloneHtml(sampleDocument(), {
      lang: 'español!',
      title: 'X',
      theme: { 'no-valido': 'x' },
    });
    expect(fallback).toContain('<html lang="es">');
    expect(fallback).not.toContain('data-ccb="theme"');
  });

  it('funciona con un documento vacío y sin meta', () => {
    const doc = createDocument({ id: 'empty', sections: [] });
    const html = renderDocumentToStandaloneHtml(doc);
    expect(html).toContain('<title>Documento</title>');
    expect(html).toContain('<html lang="es">');
    expect(html).toContain('<div class="ccb-document"></div>');
  });
});

describe('RTL F7-A', () => {
  it('exporta dir en el fragmento y en el standalone, y permite override', () => {
    const doc = createDocument({
      id: 'rtl',
      meta: { title: 'RTL', language: 'ar', direction: 'rtl' },
      sections: [
        createSection({
          id: 's1',
          rows: [createRow({ id: 'r1', columns: [createColumn({ id: 'c1', span: 12 })] })],
        }),
      ],
    });
    const fragment = renderDocumentToHtml(doc);
    expect(fragment).toContain('<div class="ccb-document" dir="rtl">');
    const standalone = renderDocumentToStandaloneHtml(doc);
    expect(standalone).toContain('<html lang="ar" dir="rtl">');
    expect(standalone).toContain('<div class="ccb-document" dir="rtl">');

    const ltr = renderDocumentToStandaloneHtml(doc, { dir: 'ltr' });
    expect(ltr).toContain('<html lang="ar" dir="ltr">');
    expect(ltr).toContain('<div class="ccb-document" dir="ltr">');
  });

  it('sin dirección no emite atributo dir', () => {
    const doc = sampleDocument();
    expect(renderDocumentToHtml(doc)).not.toContain(' dir="');
  });
});
