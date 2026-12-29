import { z } from 'zod';
import type { Document } from '@conexys/content-builder-schema';
import {
  builtinBlocks,
  createBlockRegistry,
  defineBlock,
} from '@conexys/content-builder-schema';
import {
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
} from '@conexys/content-builder-core';

/** Documento de ejemplo con los 7 bloques incorporados. */
export function makeDocument(): Document {
  return createDocument({
    id: 'doc',
    meta: { title: 'Ejemplo React', language: 'es' },
    sections: [
      createSection({
        id: 's1',
        rows: [
          createRow({
            id: 'r1',
            columns: [
              createColumn({
                id: 'c1',
                span: 7,
                blocks: [
                  createBlock('text', {
                    id: 'b-text',
                    props: { html: '<p>Hola <strong>mundo</strong></p>' },
                  }),
                  createBlock('heading', {
                    id: 'b-heading',
                    props: { text: 'Título', level: 2, align: 'left' },
                  }),
                ],
              }),
              createColumn({
                id: 'c2',
                span: 5,
                blocks: [
                  createBlock('image', {
                    id: 'b-image',
                    props: { src: 'https://example.com/a.png', alt: 'Alt', caption: 'Pie' },
                  }),
                  createBlock('button', {
                    id: 'b-button',
                    props: { label: 'Pulsa', href: 'https://example.com' },
                  }),
                  createBlock('divider', { id: 'b-divider' }),
                  createBlock('spacer', { id: 'b-spacer', props: { height: 16 } }),
                  createBlock('html', {
                    id: 'b-html',
                    props: { html: '<p class="aviso">Aviso</p>' },
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

/** Documento con HTML peligroso para comprobar el saneado por defecto. */
export function makeUnsafeDocument(): Document {
  return createDocument({
    id: 'unsafe',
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
                blocks: [
                  createBlock('text', {
                    id: 'b-unsafe-text',
                    props: {
                      html: '<p>Hola</p><script>window.__xss = 1</script><img src="x" onerror="alert(1)">',
                    },
                  }),
                  createBlock('html', {
                    id: 'b-unsafe-html',
                    props: { html: '<div onclick="alert(1)">Aviso</div><script>alert(2)</script>' },
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

export const calloutDefinition = defineBlock({
  type: 'callout',
  label: 'Aviso',
  category: 'advanced',
  description: 'Bloque custom de ejemplo',
  propsSchema: z.strictObject({
    tone: z.enum(['info', 'warn']),
    text: z.string(),
  }),
  defaultProps: { tone: 'info', text: '' },
});

export const customRegistry = createBlockRegistry(...builtinBlocks, calloutDefinition);

/** Documento con un bloque de texto y un bloque custom `callout`. */
export function makeCustomDocument(): Document {
  return createDocument(
    {
      id: 'doc-custom',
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
                  blocks: [
                    createBlock('text', {
                      id: 'b-text',
                      props: { html: '<p>Texto normal</p>' },
                    }),
                    createBlock(
                      'callout',
                      { id: 'b-callout', props: { tone: 'warn', text: 'Hola' } },
                      { registry: customRegistry },
                    ),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    },
    { registry: customRegistry },
  );
}
