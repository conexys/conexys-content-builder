import { z } from 'zod';
import {
  builtinBlocks,
  createBlockRegistry,
  defineBlock,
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
