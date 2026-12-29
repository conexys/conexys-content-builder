export { ContentBuilder } from './ContentBuilder';
export type {
  BlockComponent,
  BlockComponentProps,
  ContentBuilderHandle,
  ContentBuilderProps,
  PreviewMode,
} from './ContentBuilder';
export { useContentBuilder, useEditorSnapshot, useEditorState } from './hooks';
export type { UseContentBuilderOptions, UseContentBuilderResult } from './hooks';
export { I18nProvider, createTranslator, enMessages, esMessages } from './i18n';
export type { Locale, MessageKey, Messages, Translate } from './i18n';
export type {
  AutosaveAdapter,
  AutosaveMeta,
  AutosaveState,
  AutosaveStatus,
} from './autosave';
export { DEFAULT_AUTOSAVE_DELAY_MS } from './autosave';
export { DEFAULT_SHORTCUTS, matchesShortcut, resolveShortcuts } from './shortcuts';
export type { ShortcutsConfig, ResolvedShortcuts } from './shortcuts';
export {
  BUILTIN_TEMPLATES,
  cloneDocument,
  createLocalTemplateAdapter,
} from './templates';
export type { TemplateAdapter, TemplateDefinition } from './templates';
export { createLocalSnippetAdapter, loadSnippets } from './snippets';
export type { SnippetAdapter, SnippetDefinition } from './snippets';
export {
  PluginRegistry,
  defaultPluginRegistry,
  definePlugin,
  registerAction,
  registerBlock,
  registerPlugin,
  resetPlugins,
} from './plugins';
export type { PluginAction, PluginActionContext, PluginDefinition } from './plugins';
export { findDocumentText, replaceDocumentText } from './search';
export type { ReplaceResult, SearchMatch, SearchResult } from './search';
export { defaultSanitizeHtml } from './sanitize';
export type {
  AssetItem,
  AssetKind,
  MediaLibrary,
  MediaLibraryQuery,
  UploadAdapter,
  UploadContext,
} from './assets';
export { CONTENT_BUILDER_CSS, REACT_UI_CSS } from './ui-css';
export { EDITOR_CSS, EDITOR_ONLY_CSS } from '@conexys/content-builder-dom';
export type { DomSelection } from '@conexys/content-builder-dom';

// Re-exportes de conveniencia para consumidores del paquete React.
export {
  BASE_CSS,
  Editor,
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
  findBlock,
  findColumn,
  findRow,
  renderDocumentToHtml,
  renderDocumentToStandaloneHtml,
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
