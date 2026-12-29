import type { Document } from '@conexys/content-builder-schema';
import {
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
} from '../src/index.js';

/** Secuencia determinista de IDs para tests: prefijo-1, prefijo-2, ... */
export function sequence(prefix = 'id'): () => string {
  let counter = 0;
  return () => {
    counter += 1;
    return `${prefix}-${counter}`;
  };
}

/** Documento de ejemplo con los 7 bloques incorporados y ajustes variados. */
export function sampleDocument(): Document {
  return createDocument({
    id: 'doc',
    meta: { title: 'Ejemplo', language: 'es' },
    sections: [
      createSection({
        id: 's1',
        settings: {
          label: 'Hero',
          maxWidth: 900,
          padding: { top: 20, bottom: 20 },
          background: '#f9fafb',
          textColor: '#111827',
          className: 'hero',
        },
        rows: [
          createRow({
            id: 'r1',
            settings: {
              gap: 20,
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: { left: 8 },
              background: '#ffffff',
            },
            columns: [
              createColumn({
                id: 'c1',
                span: 6,
                settings: { verticalAlign: 'center', padding: { top: 4 }, className: 'col-a' },
                blocks: [
                  createBlock('text', { id: 'b1', props: { html: '<p>Hola <strong>mundo</strong></p>' } }),
                  createBlock('heading', {
                    id: 'b2',
                    props: { text: 'Título <raro>', level: 2, align: 'center' },
                  }),
                ],
              }),
              createColumn({
                id: 'c2',
                span: 6,
                blocks: [createBlock('spacer', { id: 'b3', props: { height: 24 } })],
              }),
            ],
          }),
          createRow({
            id: 'r2',
            columns: [
              createColumn({
                id: 'c3',
                span: 12,
                blocks: [
                  createBlock('image', {
                    id: 'b4',
                    props: {
                      src: 'https://example.com/a.png',
                      alt: 'Alt "x"',
                      caption: 'Pie',
                      href: 'https://example.com',
                      align: 'right',
                    },
                  }),
                  createBlock('divider', {
                    id: 'b6',
                    props: { style: 'dashed', color: '#cccccc' },
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      createSection({
        id: 's2',
        settings: { tag: 'article' },
        rows: [
          createRow({
            id: 'r3',
            columns: [
              createColumn({
                id: 'c4',
                span: 12,
                blocks: [
                  createBlock('button', {
                    id: 'b5',
                    props: {
                      label: 'Pulsa',
                      href: 'https://example.com/go',
                      variant: 'secondary',
                      align: 'center',
                      newTab: true,
                    },
                  }),
                  createBlock('html', {
                    id: 'b7',
                    props: { html: '<div class="embed">RAW</div>' },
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
