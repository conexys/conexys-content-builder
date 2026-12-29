import type { Document } from '@conexys/content-builder-schema';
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
                    props: { html: '<p class="aviso">Aviso <b>legal</b></p>' },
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

/** Documento con HTML peligroso para comprobar el saneado. */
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
                    props: {
                      html: '<div onclick="alert(1)">Aviso<script>alert(2)</script></div>',
                    },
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
