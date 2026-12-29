import {
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
} from '@conexys/content-builder';
import { demoRegistry } from './customBlocks';

/** Documento de ejemplo de la demo F3: bloques base + un bloque custom React. */
export function createSampleDocument() {
  return createDocument(
    {
      id: 'demo-document',
      meta: { title: 'Demo F3 — editor DOM', language: 'es' },
      sections: [
        createSection({
          id: 'hero',
          settings: {
            maxWidth: 1040,
            padding: { top: 48, right: 24, bottom: 40, left: 24 },
            background: '#f8fafc',
          },
          rows: [
            createRow({
              id: 'hero-row',
              settings: { gap: 32, alignItems: 'center' },
              columns: [
                createColumn({
                  id: 'hero-copy',
                  span: 7,
                  blocks: [
                    createBlock('heading', {
                      id: 'hero-title',
                      props: { text: 'Contenido editable, sin fricción', level: 1 },
                    }),
                    createBlock('text', {
                      id: 'hero-text',
                      props: {
                        html: '<p>Haz clic sobre este texto y escribe. Al salir del bloque, el cambio se confirma en el documento y el panel de la derecha se actualiza.</p>',
                      },
                    }),
                    createBlock('button', {
                      id: 'hero-button',
                      props: {
                        label: 'Botón de ejemplo',
                        href: 'https://example.com',
                        variant: 'primary',
                      },
                    }),
                  ],
                }),
                createColumn({
                  id: 'hero-media',
                  span: 5,
                  blocks: [
                    createBlock('image', {
                      id: 'hero-image',
                      props: {
                        src: '/hero.svg',
                        alt: 'Ilustración abstracta de ejemplo',
                        caption: 'Imagen con pie y esquinas redondeadas.',
                      },
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
        createSection({
          id: 'details',
          settings: {
            maxWidth: 1040,
            padding: { top: 40, right: 24, bottom: 56, left: 24 },
          },
          rows: [
            createRow({
              id: 'details-row',
              settings: { gap: 32, alignItems: 'start' },
              columns: [
                createColumn({
                  id: 'details-copy',
                  span: 6,
                  blocks: [
                    createBlock('heading', {
                      id: 'details-title',
                      props: { text: 'Motor y capas', level: 2 },
                    }),
                    createBlock('text', {
                      id: 'details-text',
                      props: {
                        html: '<p>Este render usa el <strong>mismo HTML</strong> que el export y lo reconcilia por identificadores.</p><ul><li>Edición inline de texto y títulos</li><li>Selección por clic</li><li>Deshacer y rehacer</li></ul>',
                      },
                    }),
                    createBlock('divider', {
                      id: 'details-divider',
                      props: { style: 'dashed', color: '#cbd5e1' },
                    }),
                    createBlock('spacer', { id: 'details-spacer', props: { height: 12 } }),
                  ],
                }),
                createColumn({
                  id: 'details-aside',
                  span: 6,
                  blocks: [
                    createBlock('heading', {
                      id: 'aside-title',
                      props: { text: 'Ajustes y HTML', level: 3 },
                    }),
                    createBlock('html', {
                      id: 'aside-html',
                      props: {
                        html: '<aside class="demo-callout"><strong>Bloque HTML:</strong> se sanea con DOMPurify antes de insertarse.</aside>',
                      },
                    }),
                    createBlock(
                      'notice',
                      {
                        id: 'aside-notice',
                        props: {
                          tone: 'info',
                          title: 'Bloque custom React',
                          text: 'Se renderiza con un componente React dentro del documento y actualiza sus props con updateProps.',
                        },
                      },
                      { registry: demoRegistry },
                    ),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    },
    { registry: demoRegistry },
  );
}
