export { ContentBuilder } from './ContentBuilder';
export type {
  BlockComponent,
  BlockComponentProps,
  ContentBuilderHandle,
  ContentBuilderProps,
} from './ContentBuilder';
export { useContentBuilder, useEditorSnapshot, useEditorState } from './hooks';
export type { UseContentBuilderOptions, UseContentBuilderResult } from './hooks';
export { defaultSanitizeHtml } from './sanitize';
export { EDITOR_CSS, EDITOR_ONLY_CSS } from '@conexys/content-builder-dom';
export type { DomSelection } from '@conexys/content-builder-dom';

// Re-exportes de conveniencia para consumidores del paquete React.
export {
  Editor,
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
  findBlock,
  findColumn,
  findRow,
} from '@conexys/content-builder-core';
export type {
  Command,
  EditorChangeEvent,
  EditorSnapshot,
} from '@conexys/content-builder-core';
export {
  builtinBlocks,
  createBlockRegistry,
  defaultBlockRegistry,
  defineBlock,
} from '@conexys/content-builder-schema';
export type {
  Block,
  BlockDefinition,
  BlockRegistry,
  Column,
  Document,
  Row,
  Section,
} from '@conexys/content-builder-schema';
