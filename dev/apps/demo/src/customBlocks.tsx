import { z } from 'zod';
import {
  builtinBlocks,
  createBlockRegistry,
  defineBlock,
  definePlugin,
} from '@conexys/content-builder';
import type { BlockComponentProps } from '@conexys/content-builder';

const noticeDefinition = defineBlock({
  type: 'notice',
  label: 'Aviso React',
  category: 'advanced',
  description: 'Bloque custom renderizado con un componente React',
  propsSchema: z.strictObject({
    tone: z.enum(['info', 'warn']),
    title: z.string(),
    text: z.string(),
  }),
  defaultProps: { tone: 'info', title: 'Aviso', text: '' },
});

/** Registro de la demo: bloques incorporados + bloque custom `notice`. */
export const demoRegistry = createBlockRegistry(...builtinBlocks, noticeDefinition);

/** Componente React del bloque custom `notice`. */
export function NoticeBlock({
  block,
  updateProps,
  selected,
  editable,
}: BlockComponentProps) {
  const tone = block.props['tone'] === 'warn' ? 'warn' : 'info';
  const title = typeof block.props['title'] === 'string' ? block.props['title'] : '';
  const text = typeof block.props['text'] === 'string' ? block.props['text'] : '';
  return (
    <aside
      className={`demo-notice demo-notice--${tone}${selected ? ' demo-notice--selected' : ''}`}
    >
      <span className="demo-notice__title">{title}</span>
      <span className="demo-notice__text">{text}</span>
      <button
        type="button"
        className="demo-notice__action"
        disabled={!editable}
        onClick={() => updateProps({ tone: tone === 'warn' ? 'info' : 'warn' })}
      >
        Tono: {tone}
      </button>
    </aside>
  );
}

/** Mapa de componentes React por tipo de bloque para la demo. */
export const demoComponents = { notice: NoticeBlock };

/** Plugin de ejemplo F7-B: una acción de toolbar que inserta un bloque HTML. */
export const demoPlugin = definePlugin({
  id: 'demo-plugin',
  actions: [
    {
      id: 'insert-plugin-note',
      label: 'Insertar aviso plugin',
      title: 'Insertar un aviso de ejemplo con una acción de plugin',
      icon: '✦',
      isEnabled: ({ document }) =>
        document.sections.some((section) =>
          section.rows.some((row) => row.columns.length > 0),
        ),
      run: ({ editor, document }) => {
        const column = document.sections[0]?.rows[0]?.columns[0];
        if (!column) return;
        editor.insertBlock(column.id, 'html', {
          props: {
            html: '<aside class="demo-callout"><strong>Acción de plugin:</strong> bloque insertado mediante una acción registrada.</aside>',
          },
        });
      },
    },
  ],
});
