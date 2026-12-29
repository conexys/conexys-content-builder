/**
 * Genera los ejemplos de documentación:
 *  - docs/ejemplos/documento-ejemplo.json
 *  - docs/ejemplos/export-ejemplo.html
 *
 * Uso (desde `dev/`): pnpm ejemplo
 *
 * Nota: aquí usamos un saneador identidad porque el contenido es de confianza y
 * lo controla este script. En una aplicación real usa DOMPurify (ver
 * docs/usuario/integracion.md).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
  renderDocumentToStandaloneHtml,
} from '../packages/core/src/index.js';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(here, '../../docs/ejemplos');

const document = createDocument({
  id: 'demo-document',
  meta: {
    title: 'Ejemplo de exportación — @conexys/content-builder',
    language: 'es',
  },
  sections: [
    createSection({
      id: 'hero',
      settings: {
        maxWidth: 960,
        padding: { top: 64, right: 24, bottom: 48, left: 24 },
        background: '#f8fafc',
      },
      rows: [
        createRow({
          id: 'hero-row',
          columns: [
            createColumn({
              id: 'hero-col',
              span: 8,
              blocks: [
                createBlock('heading', {
                  id: 'hero-title',
                  props: { text: 'Contenido editorial, sin fricción', level: 1, align: 'left' },
                }),
                createBlock('text', {
                  id: 'hero-text',
                  props: {
                    html: '<p>Un documento estructurado en <strong>secciones</strong>, <em>filas</em>, columnas y bloques, exportado a HTML estándar con CSS propio.</p>',
                  },
                }),
                createBlock('button', {
                  id: 'hero-btn',
                  props: {
                    label: 'Empezar ahora',
                    href: 'https://example.com',
                    variant: 'primary',
                    align: 'left',
                    newTab: true,
                  },
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    createSection({
      id: 'features',
      settings: { maxWidth: 960, padding: { top: 48, right: 24, bottom: 64, left: 24 } },
      rows: [
        createRow({
          id: 'features-row',
          settings: { gap: 24, alignItems: 'start' },
          columns: [
            createColumn({
              id: 'col-a',
              span: 6,
              blocks: [
                createBlock('heading', {
                  id: 'h-a',
                  props: { text: 'Motor TypeScript', level: 2 },
                }),
                createBlock('text', {
                  id: 't-a',
                  props: {
                    html: '<p>Comandos puros, historial <em>undo/redo</em> y validación con Zod.</p>',
                  },
                }),
                createBlock('divider', {
                  id: 'd-a',
                  props: { style: 'solid', color: '#cbd5e1' },
                }),
                createBlock('spacer', { id: 's-a', props: { height: 8 } }),
                createBlock('image', {
                  id: 'img-a',
                  props: {
                    src: 'https://placehold.co/640x360/png',
                    alt: 'Captura de ejemplo',
                    caption: 'Imagen con pie y esquinas redondeadas.',
                    align: 'center',
                  },
                }),
              ],
            }),
            createColumn({
              id: 'col-b',
              span: 6,
              blocks: [
                createBlock('heading', {
                  id: 'h-b',
                  props: { text: 'Export seguro', level: 2 },
                }),
                createBlock('text', {
                  id: 't-b',
                  props: {
                    html: '<ul><li>HTML autocontenido</li><li>URLs saneadas</li><li>CSS embebido</li></ul>',
                  },
                }),
                createBlock('html', {
                  id: 'raw-b',
                  props: {
                    html: '<aside style="padding:16px;border-left:4px solid #0f766e;background:#ecfdf5;border-radius:8px;">Bloque HTML libre (en la app real debe sanearse).</aside>',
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

const html = renderDocumentToStandaloneHtml(document, {
  sanitizeHtml: (value) => value,
  theme: {
    '--ccb-color-accent': '#0f766e',
    '--ccb-color-heading': '#0f172a',
  },
});

mkdirSync(outputDir, { recursive: true });
writeFileSync(resolve(outputDir, 'documento-ejemplo.json'), `${JSON.stringify(document, null, 2)}\n`);
writeFileSync(resolve(outputDir, 'export-ejemplo.html'), html);

console.log(`Ejemplos generados en ${outputDir}`);
