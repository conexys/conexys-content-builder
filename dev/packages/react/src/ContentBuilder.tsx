import {
  Component,
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { CSSProperties, ComponentType, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { CollisionDetection, DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { createBlockRegistry, defaultBlockRegistry } from '@conexys/content-builder-schema';
import type {
  Block,
  BlockDefinition,
  BlockRegistry,
  Document,
} from '@conexys/content-builder-schema';
import {
  CommandError,
  Editor,
  createColumn,
  createDocument,
  createRow,
  createSection,
  escapeAttribute,
  findBlock,
  findRow,
} from '@conexys/content-builder-core';
import type { BlockHtmlRenderer, EditorChangeEvent } from '@conexys/content-builder-core';
import { DomEditor } from '@conexys/content-builder-dom';
import type { DomEditorMode, DomSelection } from '@conexys/content-builder-dom';
import { defaultSanitizeHtml } from './sanitize';
import { useEditorState } from './hooks';
import { CONTENT_BUILDER_CSS } from './ui-css';
import { applyDropToEditor } from './drop';
import { directChildren, findElementById } from './dom-utils';
import { SettingsPanel } from './SettingsPanel';
import { Modal, hasOpenModal } from './Modal';
import { RichTextToolbar } from './RichTextToolbar';
import type { MediaLibrary, UploadAdapter } from './assets';
import { I18nProvider, builtinBlockMessageKeys, createTranslator } from './i18n';
import type { Locale, MessageKey, Messages } from './i18n';
import type { AutosaveAdapter, AutosaveState } from './autosave';
import { DEFAULT_AUTOSAVE_DELAY_MS } from './autosave';
import { matchesShortcut, resolveShortcuts } from './shortcuts';
import type { ShortcutsConfig } from './shortcuts';
import { defaultPluginRegistry } from './plugins';
import type { PluginAction, PluginDefinition } from './plugins';
import { BUILTIN_TEMPLATES, cloneDocument, createLocalTemplateAdapter } from './templates';
import type { TemplateAdapter, TemplateDefinition } from './templates';
import { createLocalSnippetAdapter } from './snippets';
import type { SnippetAdapter, SnippetDefinition } from './snippets';
import { TemplatesModal } from './TemplatesModal';
import { SearchPanel } from './SearchPanel';
import { replaceDocumentText } from './search';
import { DragHandle, DropZone, LibraryItem, keyboardCoordinateGetter, zoneKindForDrag } from './dnd';
import type { DragSourceData, DropData, ZoneRect } from './dnd';
import {
  deleteSelection,
  duplicateSelection,
  equalColumnSpans,
  getClientPoint,
  getSelectionInfo,
  keyboardSelection,
  moveSelection,
  pixelsToGridDelta,
  resizeAdjacentSpans,
  targetColumnId,
} from './helpers';
import type { RectLike } from './helpers';

export type PreviewMode = 'desktop' | 'tablet' | 'mobile';

export interface BlockComponentProps {
  /** Bloque actual (id, type, props, meta). */
  block: Block;
  /** Merge superficial de props; despacha `block/update`. */
  updateProps: (props: Record<string, unknown>) => void;
  selected: boolean;
  editable: boolean;
  /** Adaptador de subida inyectado por el consumidor (opcional). */
  uploadAdapter?: UploadAdapter;
  /** Biblioteca de medios inyectada por el consumidor (opcional). */
  mediaLibrary?: MediaLibrary;
}

export type BlockComponent = ComponentType<BlockComponentProps>;

export interface ContentBuilderHandle {
  editor: Editor | null;
  domEditor: DomEditor | null;
  getSelection(): DomSelection | null;
  select(selection: DomSelection | null): void;
}

export interface ContentBuilderProps {
  /** Documento controlado. Si cambia por fuera, se sincroniza con el editor. */
  value?: Document;
  /** Documento inicial si no se usa `value`. */
  defaultValue?: Document;
  /** Se llama en cada cambio del documento (dispatch, undo, redo). */
  onChange?: (document: Document, event: EditorChangeEvent) => void;
  /** Modo edición (true, por defecto) o presentación (false). */
  editable?: boolean;
  /** Ancho simulado de previsualización (escritorio, tableta o móvil). */
  preview?: PreviewMode;
  /** Variables CSS de tema aplicadas a `.ccb-document`. */
  theme?: Readonly<Record<string, string>>;
  className?: string;
  style?: CSSProperties;
  /** Registro de bloques; debe incluir los tipos custom usados. */
  registry?: BlockRegistry;
  /**
   * Componentes React para bloques custom, por `type`. Los tipos deben estar
   * registrados en `registry`; se renderizan aislados con un error boundary.
   */
  components?: Readonly<Record<string, BlockComponent>>;
  /** Saneador de HTML; por defecto DOMPurify en navegador. */
  sanitizeHtml?: (html: string) => string;
  /** Adaptador de subida de recursos; sin él se muestran solo campos de URL. */
  uploadAdapter?: UploadAdapter;
  /** Biblioteca de medios para elegir recursos existentes. */
  mediaLibrary?: MediaLibrary;
  onSelect?: (selection: DomSelection | null) => void;
  onEditorReady?: (editor: Editor, domEditor: DomEditor) => void;
  /** Inyecta el CSS del componente en `<head>` una vez (por defecto true). */
  injectStyles?: boolean;
  /** Idioma de la UI de edición (`es` por defecto). */
  locale?: Locale;
  /** Sobrescritura parcial de mensajes de UI (i18n). */
  messages?: Partial<Messages>;
  /** Dirección del documento (`ltr`/`rtl`); si se omite, usa `meta.direction`. */
  dir?: 'ltr' | 'rtl';
  /** Adaptador de autoguardado con debounce; sin él no hay autosave. */
  autosaveAdapter?: AutosaveAdapter;
  /** Estado de autosave (pending/saving/saved/error). */
  onAutosaveStatus?: (state: AutosaveState) => void;
  /** Atajos de teclado configurables; `null` desactiva uno. */
  shortcuts?: ShortcutsConfig;
  /** Plugins declarativos (bloques, componentes y acciones). */
  plugins?: readonly PluginDefinition[];
  /** Adaptador de plantillas de usuario; por defecto localStorage. */
  templateAdapter?: TemplateAdapter;
  /** Adaptador de snippets; por defecto localStorage. */
  snippetAdapter?: SnippetAdapter;
}

interface PortalEntry {
  id: string;
  block: Block;
  target: HTMLElement;
}

interface CustomBlockHostProps {
  component: BlockComponent;
  block: Block;
  editor: Editor;
  selected: boolean;
  editable: boolean;
  uploadAdapter?: UploadAdapter;
  mediaLibrary?: MediaLibrary;
}

function CustomBlockHost({
  component: BlockView,
  block,
  editor,
  selected,
  editable,
  uploadAdapter,
  mediaLibrary,
}: CustomBlockHostProps) {
  const updateProps = useCallback(
    (props: Record<string, unknown>) => {
      editor.dispatch({ type: 'block/update', blockId: block.id, props });
    },
    [editor, block.id],
  );
  return (
    <BlockView
      block={block}
      updateProps={updateProps}
      selected={selected}
      editable={editable}
      uploadAdapter={uploadAdapter}
      mediaLibrary={mediaLibrary}
    />
  );
}

interface BoundaryProps {
  children?: ReactNode;
  fallback: ReactNode;
}

interface BoundaryState {
  failed: boolean;
}

class BlockErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  override state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface ResizerInfo {
  key: string;
  top: number;
  left: number;
  height: number;
  rowId: string;
  columnId: string;
  nextColumnId: string;
  currentSpan: number;
  nextSpan: number;
  rowWidth: number;
}

interface ToolbarPosition {
  top: number;
  left: number;
}

const KIND_LABEL_KEYS: Record<'block' | 'column' | 'row' | 'section', MessageKey> = {
  block: 'kind.block',
  column: 'kind.column',
  row: 'kind.row',
  section: 'kind.section',
};

const CATEGORY_LABEL_KEYS: Record<string, MessageKey> = {
  basic: 'category.basic',
  media: 'category.media',
  layout: 'category.layout',
  advanced: 'category.advanced',
};

const DEFAULT_BLOCK_TYPES = new Set(defaultBlockRegistry.list().map((item) => item.type));

type LibraryCategory = 'all' | 'basic' | 'media' | 'layout' | 'advanced';
const LIBRARY_CATEGORIES: readonly LibraryCategory[] = ['basic', 'media', 'layout', 'advanced'];
const FAVORITES_STORAGE_KEY = 'ccb-library-favorites-v1';

function loadFavorites(): Set<string> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return new Set();
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    return new Set(
      Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [],
    );
  } catch {
    return new Set();
  }
}

function customBlockPlaceholder(block: Block): string {
  const id = escapeAttribute(block.id);
  const type = escapeAttribute(block.type);
  return `<div class="ccb-block ccb-block--${type}" data-ccb-id="${id}" data-ccb-type="${type}" data-ccb-react-block="true"><span class="ccb-react-block-root" data-ccb-react-root="${id}"></span></div>`;
}

function samePortals(a: readonly PortalEntry[], b: readonly PortalEntry[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((entry, index) => {
    const other = b[index];
    return (
      other !== undefined &&
      entry.id === other.id &&
      entry.block === other.block &&
      entry.target === other.target
    );
  });
}

function relativeRect(element: Element, origin: DOMRect): RectLike {
  const rect = element.getBoundingClientRect();
  return {
    top: rect.top - origin.top,
    left: rect.left - origin.left,
    width: rect.width,
    height: rect.height,
  };
}

function sameZones(a: readonly ZoneRect[], b: readonly ZoneRect[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((zone, index) => {
    const other = b[index];
    return (
      other !== undefined &&
      zone.id === other.id &&
      zone.kind === other.kind &&
      zone.top === other.top &&
      zone.left === other.left &&
      zone.width === other.width &&
      zone.height === other.height
    );
  });
}

function sameResizers(a: readonly ResizerInfo[], b: readonly ResizerInfo[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item, index) => {
    const other = b[index];
    return (
      other !== undefined &&
      item.key === other.key &&
      item.top === other.top &&
      item.left === other.left &&
      item.height === other.height &&
      item.currentSpan === other.currentSpan &&
      item.nextSpan === other.nextSpan
    );
  });
}

function sameToolbarPosition(a: ToolbarPosition | null, b: ToolbarPosition | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.top === b.top && a.left === b.left;
}

function eventIsTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

interface LatestCallbacks {
  onChange?: ContentBuilderProps['onChange'];
  onSelect?: ContentBuilderProps['onSelect'];
  onEditorReady?: ContentBuilderProps['onEditorReady'];
  sanitizeHtml?: ContentBuilderProps['sanitizeHtml'];
  onAutosaveStatus?: ContentBuilderProps['onAutosaveStatus'];
}

/**
 * Editor de contenido controlado para React.
 *
 * El render DOM lo hace `DomEditor` (paquete `dom`); este componente aporta el
 * ciclo de vida React, valor controlado, hooks de estado, bloques custom con
 * componentes React, saneado por defecto y la UX de edición de F4 (toolbar,
 * biblioteca, ajustes, resizer, preview, atajos y drag & drop con dnd-kit).
 */
export const ContentBuilder = forwardRef<ContentBuilderHandle, ContentBuilderProps>(
  function ContentBuilder(props, ref) {
    const {
      value,
      defaultValue,
      onChange,
      editable = true,
      preview = 'desktop',
      theme,
      className,
      style,
      registry,
      components,
      sanitizeHtml,
      uploadAdapter,
      mediaLibrary,
      onSelect,
      onEditorReady,
      injectStyles = true,
      locale = 'es',
      messages,
      dir,
      autosaveAdapter,
      onAutosaveStatus,
      shortcuts,
      plugins,
      templateAdapter,
      snippetAdapter,
    } = props;

    const pluginData = useMemo(() => {
      const blocks: BlockDefinition<unknown>[] = [...defaultPluginRegistry.blocks];
      const pluginComponents: Record<string, BlockComponent> = {
        ...defaultPluginRegistry.components,
      };
      const actions: PluginAction[] = [...defaultPluginRegistry.actions];
      for (const plugin of plugins ?? []) {
        blocks.push(...(plugin.blocks ?? []));
        Object.assign(pluginComponents, plugin.components ?? {});
        actions.push(...(plugin.actions ?? []));
      }
      const seenBlocks = new Set<string>();
      const uniqueBlocks = blocks.filter((definition) => {
        if (seenBlocks.has(definition.type)) return false;
        seenBlocks.add(definition.type);
        return true;
      });
      const seenActions = new Set<string>();
      const uniqueActions = actions.filter((action) => {
        if (seenActions.has(action.id)) return false;
        seenActions.add(action.id);
        return true;
      });
      return { blocks: uniqueBlocks, components: pluginComponents, actions: uniqueActions };
    }, [plugins]);
    const resolvedRegistry = useMemo(() => {
      const base = registry ?? defaultBlockRegistry;
      const extras = pluginData.blocks.filter((definition) => !base.has(definition.type));
      return extras.length === 0 ? base : createBlockRegistry(...base.list(), ...extras);
    }, [registry, pluginData.blocks]);
    const resolvedComponents = useMemo(
      () => ({ ...pluginData.components, ...(components ?? {}) }),
      [pluginData.components, components],
    );
    const [editor] = useState(
      () =>
        new Editor(value ?? defaultValue ?? createDocument({}, { registry: resolvedRegistry }), {
          registry: resolvedRegistry,
        }),
    );
    const snapshot = useEditorState(editor);
    const t = useMemo(() => createTranslator(locale, messages), [locale, messages]);
    const resolvedShortcuts = useMemo(() => resolveShortcuts(shortcuts), [shortcuts]);
    const resolvedDir = dir ?? snapshot.document.meta?.direction;

    const rootRef = useRef<HTMLDivElement | null>(null);
    const hostRef = useRef<HTMLDivElement | null>(null);
    const viewportRef = useRef<HTMLDivElement | null>(null);
    const domEditorRef = useRef<DomEditor | null>(null);
    const [selection, setSelection] = useState<DomSelection | null>(null);
    const [portals, setPortals] = useState<PortalEntry[]>([]);
    const [zones, setZones] = useState<ZoneRect[]>([]);
    const [resizers, setResizers] = useState<ResizerInfo[]>([]);
    const [toolbarPosition, setToolbarPosition] = useState<ToolbarPosition | null>(null);
    const [libraryOpen, setLibraryOpen] = useState(false);
    const [libraryQuery, setLibraryQuery] = useState('');
    const [libraryCategory, setLibraryCategory] = useState<LibraryCategory>('all');
    const [libraryFavoritesOnly, setLibraryFavoritesOnly] = useState(false);
    const [favorites, setFavorites] = useState<Set<string>>(() => loadFavorites());
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [sectionDialogOpen, setSectionDialogOpen] = useState(false);
    const [sectionColumns, setSectionColumns] = useState(2);
    const [sectionError, setSectionError] = useState<string | null>(null);
    const [organizerOpen, setOrganizerOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [announcement, setAnnouncement] = useState('');
    const [organizerLoading, setOrganizerLoading] = useState(false);
    const [organizerError, setOrganizerError] = useState<string | null>(null);
    const [templates, setTemplates] = useState<readonly TemplateDefinition[]>(BUILTIN_TEMPLATES);
    const [snippets, setSnippets] = useState<readonly SnippetDefinition[]>([]);
    const resolvedTemplateAdapter = useMemo(
      () => templateAdapter ?? createLocalTemplateAdapter(),
      [templateAdapter],
    );
    const resolvedSnippetAdapter = useMemo(
      () => snippetAdapter ?? createLocalSnippetAdapter(),
      [snippetAdapter],
    );
    const [activeDrag, setActiveDrag] = useState<DragSourceData | null>(null);
    const lastExternalValueRef = useRef<Document | undefined>(value);
    const syncingExternalRef = useRef(false);
    const activeDragRef = useRef<DragSourceData | null>(null);
    const resizerDragRef = useRef<{
      info: ResizerInfo;
      startX: number;
      columns: Array<{ element: HTMLElement; flex: string }>;
      currentElement: HTMLElement | null;
      nextElement: HTMLElement | null;
      currentSpan: number;
      nextSpan: number;
      moved: boolean;
    } | null>(null);
    const latestRef = useRef<LatestCallbacks>({
      onChange,
      onSelect,
      onEditorReady,
      sanitizeHtml,
      onAutosaveStatus,
    });

    useLayoutEffect(() => {
      latestRef.current = { onChange, onSelect, onEditorReady, sanitizeHtml, onAutosaveStatus };
    });

    const selectionInfo = useMemo(
      () => getSelectionInfo(snapshot.document, selection),
      [snapshot.document, selection],
    );

    useEffect(() => {
      if (!selectionInfo) {
        setAnnouncement(t('a11y.selectionCleared'));
        return;
      }
      const kind = t(KIND_LABEL_KEYS[selectionInfo.kind]);
      setAnnouncement(
        selectionInfo.blockType
          ? t('a11y.selectedBlock', { kind, type: selectionInfo.blockType })
          : t('a11y.selected', { kind }),
      );
    }, [selectionInfo, t]);

    // Montaje del adaptador DOM y suscripciones del editor.
    useLayoutEffect(() => {
      const host = hostRef.current;
      if (!host) return;

      const componentsAtMount = resolvedComponents;
      const customTypes = new Set<string>(Object.keys(componentsAtMount));
      const renderers: Record<string, BlockHtmlRenderer> = {};
      for (const type of customTypes) {
        renderers[type] = (block) => customBlockPlaceholder(block);
      }
      const sanitizeForDom = (html: string): string =>
        (latestRef.current.sanitizeHtml ?? defaultSanitizeHtml)(html);

      const dom = new DomEditor(host, editor, {
        mode: editable ? 'edit' : 'view',
        registry: resolvedRegistry,
        sanitizeHtml: sanitizeForDom,
        renderers,
        theme,
        opaqueBlockTypes: customTypes,
        dir: resolvedDir,
        placeholders: {
          text: t('editor.textPlaceholder'),
          heading: t('editor.headingPlaceholder'),
        },
      });
      domEditorRef.current = dom;

      const unsubscribeSelection = dom.subscribeSelection((next) => {
        setSelection(next);
        latestRef.current.onSelect?.(next);
      });
      const unsubscribeEditor = editor.subscribe((event) => {
        if (syncingExternalRef.current) return;
        lastExternalValueRef.current = event.document;
        latestRef.current.onChange?.(event.document, event);
      });

      setSelection(dom.selection);
      latestRef.current.onEditorReady?.(editor, dom);

      return () => {
        unsubscribeSelection();
        unsubscribeEditor();
        dom.destroy();
        domEditorRef.current = null;
        setSelection(null);
      };
    }, [editor, resolvedRegistry]);

    // editable ↔ modo del adaptador.
    useEffect(() => {
      const dom = domEditorRef.current;
      if (!dom) return;
      const wanted: DomEditorMode = editable ? 'edit' : 'view';
      if (dom.mode !== wanted) dom.setMode(wanted);
      if (!editable) {
        setLibraryOpen(false);
        setSettingsOpen(false);
        setSectionDialogOpen(false);
        setOrganizerOpen(false);
        setSearchOpen(false);
      }
    }, [editable]);

    // Tema por variables CSS aplicado inline a `.ccb-document`.
    useEffect(() => {
      domEditorRef.current?.setTheme(theme);
    }, [theme]);

    // Dirección RTL/LTR y placeholders traducidos.
    useEffect(() => {
      domEditorRef.current?.setDir(resolvedDir);
    }, [resolvedDir]);

    useEffect(() => {
      domEditorRef.current?.setPlaceholders({
        text: t('editor.textPlaceholder'),
        heading: t('editor.headingPlaceholder'),
      });
    }, [t]);

    // Autosave con debounce y estado (pending → saving → saved/error).
    useEffect(() => {
      if (!autosaveAdapter) return;
      let timer: ReturnType<typeof setTimeout> | null = null;
      let pending: { document: Document; event: EditorChangeEvent } | null = null;
      let saving = false;
      let disposed = false;
      let controller: AbortController | null = null;
      const delay = autosaveAdapter.delayMs ?? DEFAULT_AUTOSAVE_DELAY_MS;
      const notify = (status: AutosaveState['status'], revision: number | null, error?: unknown): void => {
        latestRef.current.onAutosaveStatus?.({
          status,
          revision,
          ...(error === undefined ? {} : { error }),
        });
      };
      const scheduleNext = (): void => {
        if (!pending || disposed) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          timer = null;
          flush();
        }, 0);
      };
      const flush = (): void => {
        if (disposed || saving || !pending) return;
        const { document, event } = pending;
        pending = null;
        controller = new AbortController();
        saving = true;
        notify('saving', event.revision);
        let result: Promise<void> | void;
        try {
          result = autosaveAdapter.save(document, {
            revision: event.revision,
            source: event.source,
            command: event.command,
            signal: controller.signal,
          });
        } catch (error) {
          saving = false;
          notify('error', event.revision, error);
          return;
        }
        Promise.resolve(result)
          .then(() => {
            if (disposed) return;
            saving = false;
            notify('saved', event.revision);
            scheduleNext();
          })
          .catch((error: unknown) => {
            if (disposed) return;
            saving = false;
            notify('error', event.revision, error);
            scheduleNext();
          });
      };
      const unsubscribe = editor.subscribe((event) => {
        if (syncingExternalRef.current) return;
        pending = { document: event.document, event };
        notify('pending', event.revision);
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          timer = null;
          flush();
        }, delay);
      });
      return () => {
        disposed = true;
        if (timer) clearTimeout(timer);
        controller?.abort();
        unsubscribe();
      };
    }, [editor, autosaveAdapter]);

    // Plantillas y snippets: carga inicial al abrir el organizador.
    useEffect(() => {
      if (!organizerOpen) return;
      let active = true;
      setOrganizerLoading(true);
      setOrganizerError(null);
      Promise.all([
        Promise.resolve(resolvedTemplateAdapter.list()),
        Promise.resolve(resolvedSnippetAdapter.list()),
      ])
        .then(([userTemplates, userSnippets]) => {
          if (!active) return;
          const builtinIds = new Set(BUILTIN_TEMPLATES.map((item) => item.id));
          setTemplates([
            ...BUILTIN_TEMPLATES,
            ...userTemplates.filter((item) => !builtinIds.has(item.id)),
          ]);
          setSnippets(userSnippets);
          setOrganizerLoading(false);
        })
        .catch(() => {
          if (!active) return;
          setOrganizerError(t('organizer.error'));
          setOrganizerLoading(false);
        });
      return () => {
        active = false;
      };
    }, [organizerOpen, resolvedTemplateAdapter, resolvedSnippetAdapter, t]);

    // Sincronización de `value` controlado cuando cambia desde fuera.
    useEffect(() => {
      if (value === undefined) return;
      if (value === editor.document || value === lastExternalValueRef.current) return;
      lastExternalValueRef.current = value;
      syncingExternalRef.current = true;
      try {
        editor.replaceDocument(value);
      } finally {
        syncingExternalRef.current = false;
      }
    }, [value, editor]);

    // Hoja de estilos del editor + UI, una sola vez por documento.
    useEffect(() => {
      if (!injectStyles || typeof document === 'undefined') return;
      if (document.querySelector('style[data-ccb-styles="editor"]')) return;
      const element = document.createElement('style');
      element.setAttribute('data-ccb-styles', 'editor');
      element.textContent = CONTENT_BUILDER_CSS;
      document.head.appendChild(element);
    }, [injectStyles]);

    // Si la selección deja de ser un bloque, el panel de ajustes se cierra.
    useEffect(() => {
      if (settingsOpen && (!selection || selection.kind !== 'block')) setSettingsOpen(false);
    }, [settingsOpen, selection]);

    // Bloques custom presentes en el documento actual.
    const customBlocks = useMemo(() => {
      const map = resolvedComponents;
      const list: Block[] = [];
      for (const section of snapshot.document.sections) {
        for (const row of section.rows) {
          for (const column of row.columns) {
            for (const block of column.blocks) {
              if (map[block.type]) list.push(block);
            }
          }
        }
      }
      return list;
    }, [snapshot.document, resolvedComponents]);

    // Localiza los placeholders del DOM tras cada reconciliación y actualiza portales.
    useLayoutEffect(() => {
      const host = hostRef.current;
      if (!host) {
        setPortals((previous) => (previous.length === 0 ? previous : []));
        return;
      }
      const roots = Array.from(host.querySelectorAll<HTMLElement>('[data-ccb-react-root]'));
      const next: PortalEntry[] = [];
      for (const block of customBlocks) {
        const target = roots.find(
          (candidate) => candidate.getAttribute('data-ccb-react-root') === block.id,
        );
        if (target) next.push({ id: block.id, block, target });
      }
      setPortals((previous) => (samePortals(previous, next) ? previous : next));
    }, [customBlocks, snapshot.revision]);

    // Mide zonas de drop, resizers y posición de la toolbar relativo al viewport.
    const measureOverlay = useCallback(() => {
      const host = hostRef.current;
      const viewport = viewportRef.current;
      if (!host || !viewport) return;
      const origin = viewport.getBoundingClientRect();

      const nextZones: ZoneRect[] = [];
      const rootElement = host.querySelector('.ccb-document');
      if (rootElement) {
        nextZones.push({ id: 'document', kind: 'root', ...relativeRect(rootElement, origin) });
      }
      for (const section of Array.from(
        host.querySelectorAll<HTMLElement>('.ccb-section[data-ccb-id]'),
      )) {
        const id = section.getAttribute('data-ccb-id');
        if (id) nextZones.push({ id, kind: 'section', ...relativeRect(section, origin) });
      }
      for (const row of Array.from(host.querySelectorAll<HTMLElement>('.ccb-row[data-ccb-id]'))) {
        const id = row.getAttribute('data-ccb-id');
        if (id) nextZones.push({ id, kind: 'row', ...relativeRect(row, origin) });
      }
      for (const column of Array.from(
        host.querySelectorAll<HTMLElement>('.ccb-column[data-ccb-id]'),
      )) {
        const id = column.getAttribute('data-ccb-id');
        if (id) nextZones.push({ id, kind: 'column', ...relativeRect(column, origin) });
      }
      setZones((previous) => (sameZones(previous, nextZones) ? previous : nextZones));

      const nextResizers: ResizerInfo[] = [];
      if (editable) {
        for (const rowElement of Array.from(
          host.querySelectorAll<HTMLElement>('.ccb-row[data-ccb-id]'),
        )) {
          const rowId = rowElement.getAttribute('data-ccb-id');
          if (!rowId) continue;
          const rowLoc = findRow(editor.document, rowId);
          if (!rowLoc || rowLoc.row.columns.length < 2) continue;
          const columnElements = directChildren(rowElement, '.ccb-column[data-ccb-id]');
          const rowRect = relativeRect(rowElement, origin);
          for (let index = 0; index < columnElements.length - 1; index += 1) {
            const current = rowLoc.row.columns[index];
            const next = rowLoc.row.columns[index + 1];
            const columnElement = columnElements[index];
            if (!current || !next || !columnElement) continue;
            const columnRect = relativeRect(columnElement, origin);
            nextResizers.push({
              key: `${rowId}:${current.id}`,
              top: columnRect.top,
              left: columnRect.left + columnRect.width,
              height: Math.max(columnRect.height, 24),
              rowId,
              columnId: current.id,
              nextColumnId: next.id,
              currentSpan: current.span,
              nextSpan: next.span,
              rowWidth: rowRect.width,
            });
          }
        }
      }
      setResizers((previous) => (sameResizers(previous, nextResizers) ? previous : nextResizers));

      if (editable && selection) {
        const element = findElementById(host, selection.id);
        if (element) {
          const rect = relativeRect(element, origin);
          const toolbarTop = rect.top - 44;
          const nextPosition: ToolbarPosition = {
            top: toolbarTop >= 4 ? toolbarTop : rect.top + rect.height + 8,
            left: Math.max(8, Math.min(rect.left, Math.max(8, origin.width - 300))),
          };
          setToolbarPosition((previous) =>
            sameToolbarPosition(previous, nextPosition) ? previous : nextPosition,
          );
        } else {
          setToolbarPosition(null);
        }
      } else {
        setToolbarPosition(null);
      }
    }, [editable, editor, selection]);

    useLayoutEffect(() => {
      measureOverlay();
    }, [measureOverlay, snapshot.revision, preview]);

    useEffect(() => {
      const host = hostRef.current;
      if (!host) return;
      const handle = () => measureOverlay();
      window.addEventListener('resize', handle);
      let observer: ResizeObserver | undefined;
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(handle);
        observer.observe(host);
      }
      return () => {
        window.removeEventListener('resize', handle);
        observer?.disconnect();
      };
    }, [measureOverlay]);

    // Atajos de teclado (solo fuera de inputs/contenteditable).
    useEffect(() => {
      if (!editable || typeof window === 'undefined') return;
      const handler = (event: KeyboardEvent): void => {
        if (eventIsTypingTarget(event.target)) return;
        if (
          !event.ctrlKey &&
          !event.metaKey &&
          !event.altKey &&
          ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(event.key)
        ) {
          const targetNode = event.target as Node | null;
          const insideRoot = targetNode !== null && rootRef.current?.contains(targetNode);
          if (!insideRoot && !selection) return;
          const next = keyboardSelection(editor.document, selection, event.key);
          if (next) {
            event.preventDefault();
            domEditorRef.current?.select(next);
          }
          return;
        }
        if (matchesShortcut(event, resolvedShortcuts.undo)) {
          event.preventDefault();
          editor.undo();
          return;
        }
        if (
          matchesShortcut(event, resolvedShortcuts.redo) ||
          matchesShortcut(event, resolvedShortcuts.redoAlt)
        ) {
          event.preventDefault();
          editor.redo();
          return;
        }
        if (matchesShortcut(event, resolvedShortcuts.duplicate)) {
          if (selectionInfo?.canDuplicate) {
            event.preventDefault();
            onDuplicate();
          }
          return;
        }
        if (matchesShortcut(event, resolvedShortcuts.delete)) {
          if (selectionInfo?.canDelete) {
            event.preventDefault();
            onDelete();
          }
          return;
        }
        if (matchesShortcut(event, resolvedShortcuts.escape)) {
          if (hasOpenModal()) return;
          if (sectionDialogOpen) {
            event.preventDefault();
            setSectionDialogOpen(false);
          } else if (libraryOpen) {
            event.preventDefault();
            setLibraryOpen(false);
          } else if (settingsOpen) {
            event.preventDefault();
            setSettingsOpen(false);
          } else if (selectionInfo) {
            event.preventDefault();
            domEditorRef.current?.select(null);
          }
        }
      };
      window.addEventListener('keydown', handler);
      return () => window.removeEventListener('keydown', handler);
    });

    useImperativeHandle(
      ref,
      () => ({
        editor,
        get domEditor() {
          return domEditorRef.current;
        },
        getSelection: () => domEditorRef.current?.selection ?? null,
        select: (next: DomSelection | null) => {
          domEditorRef.current?.select(next);
        },
      }),
      [editor],
    );

    /* -------------------------------------------------------------------- */
    /* Acciones de edición                                                   */
    /* -------------------------------------------------------------------- */

    function onMove(direction: -1 | 1): void {
      if (!selectionInfo) return;
      try {
        moveSelection(editor, selectionInfo, direction);
      } catch (error) {
        if (!(error instanceof CommandError)) throw error;
      }
    }

    function onDuplicate(): void {
      if (!selectionInfo) return;
      const newId = duplicateSelection(editor, selectionInfo);
      if (newId) {
        domEditorRef.current?.select({
          id: newId,
          kind: 'block',
          blockType: selectionInfo.blockType,
        });
      }
    }

    function onDelete(): void {
      if (!selectionInfo) return;
      try {
        if (deleteSelection(editor, selectionInfo)) setSettingsOpen(false);
      } catch (error) {
        if (!(error instanceof CommandError)) throw error;
      }
    }

    function insertFromLibrary(type: string): void {
      const columnId = targetColumnId(editor.document, selection);
      if (!columnId) return;
      try {
        const block = editor.insertBlock(columnId, type);
        domEditorRef.current?.select({
          id: block.id,
          kind: 'block',
          blockType: block.type,
        });
        setLibraryOpen(false);
      } catch (error) {
        if (!(error instanceof CommandError)) throw error;
      }
    }

    function createSectionWithColumns(): void {
      const spans = equalColumnSpans(sectionColumns);
      const section = createSection({
        id: editor.createId(),
        rows: [
          createRow({
            id: editor.createId(),
            columns: spans.map((span) => createColumn({ id: editor.createId(), span })),
          }),
        ],
      });
      const currentSectionId = selectionInfo?.sectionId;
      const sections = editor.document.sections;
      const currentIndex = currentSectionId
        ? sections.findIndex((item) => item.id === currentSectionId)
        : -1;
      const index = currentIndex >= 0 ? currentIndex + 1 : sections.length;
      try {
        editor.dispatch({ type: 'section/insert', section, index });
        domEditorRef.current?.select({ id: section.id, kind: 'section' });
        setSectionError(null);
        setSectionDialogOpen(false);
      } catch (error) {
        if (error instanceof CommandError) {
          setSectionError(error.message);
          return;
        }
        throw error;
      }
    }

    async function refreshOrganizer(): Promise<void> {
      try {
        const [userTemplates, userSnippets] = await Promise.all([
          Promise.resolve(resolvedTemplateAdapter.list()),
          Promise.resolve(resolvedSnippetAdapter.list()),
        ]);
        const builtinIds = new Set(BUILTIN_TEMPLATES.map((item) => item.id));
        setTemplates([
          ...BUILTIN_TEMPLATES,
          ...userTemplates.filter((item) => !builtinIds.has(item.id)),
        ]);
        setSnippets(userSnippets);
      } catch {
        setOrganizerError(t('organizer.error'));
      }
    }

    function applyTemplate(template: TemplateDefinition): void {
      try {
        editor.replaceDocument(cloneDocument(template.document));
        domEditorRef.current?.select(null);
        setOrganizerOpen(false);
      } catch (error) {
        if (error instanceof CommandError) setOrganizerError(error.message);
        else throw error;
      }
    }

    async function saveTemplate(name: string): Promise<void> {
      if (!resolvedTemplateAdapter.save) return;
      const template: TemplateDefinition = {
        id: `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim(),
        document: cloneDocument(editor.document),
      };
      try {
        await resolvedTemplateAdapter.save(template);
        await refreshOrganizer();
      } catch {
        setOrganizerError(t('organizer.error'));
      }
    }

    async function deleteTemplate(template: TemplateDefinition): Promise<void> {
      if (!resolvedTemplateAdapter.remove) return;
      try {
        await resolvedTemplateAdapter.remove(template.id);
        await refreshOrganizer();
      } catch {
        setOrganizerError(t('organizer.error'));
      }
    }

    async function saveSnippet(name: string): Promise<void> {
      if (!resolvedSnippetAdapter.save) return;
      const block = selectionInfo?.kind === 'block' ? selectionInfo.block : undefined;
      if (!block) return;
      const snippet: SnippetDefinition = {
        id: `snip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim(),
        block: JSON.parse(JSON.stringify(block)) as Block,
      };
      try {
        await resolvedSnippetAdapter.save(snippet);
        await refreshOrganizer();
      } catch {
        setOrganizerError(t('organizer.error'));
      }
    }

    function insertSnippet(snippet: SnippetDefinition): void {
      const columnId = targetColumnId(editor.document, selection);
      if (!columnId) {
        setOrganizerError(t('library.noColumns'));
        return;
      }
      try {
        const inserted = editor.insertBlock(columnId, snippet.block.type, {
          props: snippet.block.props,
          meta: snippet.block.meta,
        });
        domEditorRef.current?.select({ id: inserted.id, kind: 'block', blockType: inserted.type });
        setOrganizerOpen(false);
      } catch (error) {
        if (error instanceof CommandError) setOrganizerError(error.message);
        else throw error;
      }
    }

    async function deleteSnippet(snippet: SnippetDefinition): Promise<void> {
      if (!resolvedSnippetAdapter.remove) return;
      try {
        await resolvedSnippetAdapter.remove(snippet.id);
        await refreshOrganizer();
      } catch {
        setOrganizerError(t('organizer.error'));
      }
    }

    function updateBlockProps(blockId: string, patch: Record<string, unknown>): void {
      try {
        editor.dispatch({ type: 'block/update', blockId, props: patch });
      } catch (error) {
        if (!(error instanceof CommandError)) throw error;
      }
    }

    function toggleFavorite(type: string): void {
      const next = new Set(favorites);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      setFavorites(next);
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...next]));
        }
      } catch {
        // almacenamiento no disponible: los favoritos quedan solo en memoria
      }
    }

    /* -------------------------------------------------------------------- */
    /* Resizer de columnas                                                   */
    /* -------------------------------------------------------------------- */

    function startResize(event: ReactPointerEvent<HTMLDivElement>, info: ResizerInfo): void {
      if (!editable) return;
      const host = hostRef.current;
      if (!host || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();

      const rowElement = findElementById(host, info.rowId);
      if (!rowElement) return;
      const columnElements = directChildren(rowElement, '.ccb-column[data-ccb-id]');
      const columns = columnElements.map((element) => ({
        element,
        flex: element.style.flex,
      }));
      const currentElement =
        columnElements.find((element) => element.getAttribute('data-ccb-id') === info.columnId) ??
        null;
      const nextElement =
        columnElements.find((element) => element.getAttribute('data-ccb-id') === info.nextColumnId) ??
        null;

      resizerDragRef.current = {
        info,
        startX: event.clientX,
        columns,
        currentElement,
        nextElement,
        currentSpan: info.currentSpan,
        nextSpan: info.nextSpan,
        moved: false,
      };

      let lastPair: { current: number; next: number } | null = null;

      const onMove = (moveEvent: PointerEvent): void => {
        const drag = resizerDragRef.current;
        if (!drag) return;
        const dx = moveEvent.clientX - drag.startX;
        const pair = resizeAdjacentSpans(
          drag.currentSpan,
          drag.nextSpan,
          pixelsToGridDelta(dx, drag.info.rowWidth),
        );
        lastPair = pair;
        drag.moved = pair !== null;
        if (!pair) {
          for (const column of drag.columns) column.element.style.flex = column.flex;
          return;
        }
        if (drag.currentElement) drag.currentElement.style.flex = `${pair.current} 1 0`;
        if (drag.nextElement) drag.nextElement.style.flex = `${pair.next} 1 0`;
      };

      const finish = (): void => {
        const drag = resizerDragRef.current;
        if (!drag) return;
        resizerDragRef.current = null;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        for (const column of drag.columns) column.element.style.flex = column.flex;
        if (!lastPair) return;
        try {
          editor.dispatch({
            type: 'row/set-spans',
            rowId: drag.info.rowId,
            spans: [
              { columnId: drag.info.columnId, span: lastPair.current },
              { columnId: drag.info.nextColumnId, span: lastPair.next },
            ],
          });
        } catch (error) {
          if (!(error instanceof CommandError)) throw error;
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
    }

    /* -------------------------------------------------------------------- */
    /* Drag & drop (dnd-kit)                                                 */
    /* -------------------------------------------------------------------- */

    const sensors = useSensors(
      useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
      useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinateGetter }),
    );

    const collisionDetection = useCallback<CollisionDetection>((args) => {
      const kind = activeDragRef.current?.kind;
      if (!kind) return [];
      const targetZone = zoneKindForDrag(kind);
      const filter = (collisions: ReturnType<typeof pointerWithin>) =>
        collisions.filter((collision) => {
          const container = args.droppableContainers.find(
            (item) => String(item.id) === String(collision.id),
          );
          const data = container?.data.current as { zoneKind?: string } | undefined;
          return data?.zoneKind === targetZone;
        });
      const pointerCollisions = pointerWithin(args);
      if (pointerCollisions.length > 0) return filter(pointerCollisions);
      return filter(closestCenter(args));
    }, []);

    function handleDragStart(event: DragStartEvent): void {
      const data = event.active.data.current as DragSourceData | undefined;
      if (!data) return;
      activeDragRef.current = data;
      setActiveDrag(data);
    }

    function handleDragCancel(): void {
      activeDragRef.current = null;
      setActiveDrag(null);
    }

    function handleDragEnd(event: DragEndEvent): void {
      const data =
        activeDragRef.current ?? (event.active.data.current as DragSourceData | undefined);
      activeDragRef.current = null;
      setActiveDrag(null);
      if (!data) return;
      const overData = event.over?.data.current as DropData | undefined;
      if (!overData) return;
      const activator = event.activatorEvent as Event | null;
      const initial = getClientPoint(activator);
      const pointer = initial
        ? { x: initial.x + event.delta.x, y: initial.y + event.delta.y }
        : { x: 0, y: 0 };
      const result = applyDropToEditor(hostRef.current, editor, data, overData, pointer);
      if (result.libraryInserted) setLibraryOpen(false);
      if (result.selection) domEditorRef.current?.select(result.selection);
    }

    /* -------------------------------------------------------------------- */
    /* Render                                                                */
    /* -------------------------------------------------------------------- */

    const rootClassName = className ? `ccb-react-root ${className}` : 'ccb-react-root';
    const viewportClassName = `ccb-react-viewport ccb-react-viewport--${preview}`;
    const selectedBlock =
      selectionInfo?.kind === 'block' ? selectionInfo.block : undefined;
    const libraryTarget = targetColumnId(snapshot.document, selection);
    const libraryDefinitions = resolvedRegistry
      .list()
      .filter(
        (definition) =>
          DEFAULT_BLOCK_TYPES.has(definition.type) ||
          (resolvedComponents[definition.type] !== undefined),
      );
    const normalizedQuery = libraryQuery.trim().toLowerCase();
    const localizedLabel = (type: string, fallback: string): string => {
      const key = builtinBlockMessageKeys[type];
      return key ? t(key) : fallback;
    };
    const filteredLibrary = libraryDefinitions.filter((definition) => {
      if (libraryCategory !== 'all' && definition.category !== libraryCategory) return false;
      if (libraryFavoritesOnly && !favorites.has(definition.type)) return false;
      if (!normalizedQuery) return true;
      const categoryKey = CATEGORY_LABEL_KEYS[definition.category];
      const categoryLabel = (categoryKey ? t(categoryKey) : definition.category).toLowerCase();
      return (
        localizedLabel(definition.type, definition.label).toLowerCase().includes(normalizedQuery) ||
        definition.label.toLowerCase().includes(normalizedQuery) ||
        definition.type.includes(normalizedQuery) ||
        categoryLabel.includes(normalizedQuery)
      );
    });
    const groupedLibrary = LIBRARY_CATEGORIES.map((category) => {
      const categoryKey = CATEGORY_LABEL_KEYS[category];
      return {
        category,
        label: categoryKey ? t(categoryKey) : category,
        items: filteredLibrary.filter((definition) => definition.category === category),
      };
    }).filter((group) => group.items.length > 0);
    const dragLabel = activeDrag?.label ?? t('common.move');
    const actionContext = { editor, document: snapshot.document, selection };
    const selectedBlockForOrganizer =
      selectionInfo?.kind === 'block' ? selectionInfo.block : undefined;
    const safeSanitize = (html: string): string =>
      (latestRef.current.sanitizeHtml ?? defaultSanitizeHtml)(html);
    const toolbarStyle = toolbarPosition
      ? { top: toolbarPosition.top, left: toolbarPosition.left }
      : { top: 8, left: 8 };

    return (
      <I18nProvider locale={locale} messages={messages}>
        <div
          ref={rootRef}
          className={rootClassName}
          style={style}
          data-ccb-react-container=""
          dir={resolvedDir}
        >
          <div className="ccb-sr-only" role="status" aria-live="polite" aria-atomic="true">
            {announcement}
          </div>
        <DndContext
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div
            ref={viewportRef}
            className={viewportClassName}
            tabIndex={0}
            aria-label={t('editor.canvasLabel')}
          >
            <div ref={hostRef} className="ccb-react-host" />
            {portals.map((entry) => {
              const BlockView = resolvedComponents[entry.block.type];
              if (!BlockView) return null;
              return createPortal(
                <BlockErrorBoundary
                  fallback={
                    <div className="ccb-react-block-error" role="alert">
                      {t('error.blockRender', { type: entry.block.type })}
                    </div>
                  }
                >
                  <CustomBlockHost
                    component={BlockView}
                    block={entry.block}
                    editor={editor}
                    selected={selection?.id === entry.id}
                    editable={editable}
                    uploadAdapter={uploadAdapter}
                    mediaLibrary={mediaLibrary}
                  />
                </BlockErrorBoundary>,
                entry.target,
                entry.id,
              );
            })}

            {editable ? (
              <div className="ccb-react-overlay">
                {zones.map((zone) => (
                  <DropZone key={`${zone.kind}:${zone.id}`} zone={zone} />
                ))}

                {resizers.map((info) => (
                  <div
                    key={info.key}
                    className="ccb-column-resizer"
                    style={{ top: info.top, left: info.left, height: info.height }}
                    role="separator"
                    aria-label={t('section.resizeAria')}
                    aria-orientation="vertical"
                    title={t('section.resizeTitle')}
                    onPointerDown={(event) => startResize(event, info)}
                  />
                ))}

                <div className="ccb-add-actions">
                  <button
                    type="button"
                    className="ccb-library-trigger"
                    aria-label={t('library.addBlockAria')}
                    aria-expanded={libraryOpen}
                    onClick={() => setLibraryOpen((open) => !open)}
                  >
                    {t('library.addBlock')}
                  </button>
                  <button
                    type="button"
                    className="ccb-library-trigger ccb-section-trigger"
                    aria-label={t('section.addAria')}
                    aria-expanded={sectionDialogOpen}
                    onClick={() => {
                      setSectionError(null);
                      setSectionDialogOpen(true);
                    }}
                  >
                    {t('section.add')}
                  </button>
                  <button
                    type="button"
                    className="ccb-library-trigger ccb-templates-trigger"
                    aria-label={t('organizer.open')}
                    aria-expanded={organizerOpen}
                    onClick={() => {
                      setOrganizerError(null);
                      setOrganizerOpen(true);
                    }}
                  >
                    {t('organizer.open')}
                  </button>
                  <button
                    type="button"
                    className="ccb-library-trigger ccb-search-trigger"
                    aria-label={t('search.open')}
                    aria-expanded={searchOpen}
                    onClick={() => setSearchOpen(true)}
                  >
                    {t('search.open')}
                  </button>
                </div>

                {sectionDialogOpen ? (
                  <Modal
                    title={t('section.title')}
                    onClose={() => setSectionDialogOpen(false)}
                    variant="dialog"
                    className="ccb-section-modal"
                    closeLabel={t('section.close')}
                  >
                    <label>
                      {t('section.columnsLabel')}
                      <select
                        aria-label={t('section.columnsLabel')}
                        value={String(sectionColumns)}
                        onChange={(event) => setSectionColumns(Number(event.target.value))}
                      >
                        {Array.from({ length: 12 }, (_, index) => index + 1).map((count) => (
                          <option key={count} value={count}>
                            {count} {count === 1 ? t('section.column') : t('section.columns')}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p className="ccb-settings-note">
                      {selectionInfo?.sectionId ? t('section.afterSelected') : t('section.atEnd')}{' '}
                      {t('section.evenNote')}
                    </p>
                    {sectionError ? (
                      <p className="ccb-settings-warning" role="alert">
                        {sectionError}
                      </p>
                    ) : null}
                    <div className="ccb-section-actions">
                      <button
                        type="button"
                        className="ccb-settings-apply"
                        onClick={() => setSectionDialogOpen(false)}
                      >
                        {t('section.cancel')}
                      </button>
                      <button
                        type="button"
                        className="ccb-settings-apply ccb-settings-apply--primary"
                        aria-label={t('section.create')}
                        onClick={createSectionWithColumns}
                      >
                        {t('section.create')}
                      </button>
                    </div>
                  </Modal>
                ) : null}

                {organizerOpen ? (
                  <TemplatesModal
                    templates={templates}
                    snippets={snippets}
                    loading={organizerLoading}
                    error={organizerError}
                    selectedBlock={selectedBlockForOrganizer}
                    registry={resolvedRegistry}
                    sanitizeHtml={safeSanitize}
                    canSaveTemplate={typeof resolvedTemplateAdapter.save === 'function'}
                    canSaveSnippet={typeof resolvedSnippetAdapter.save === 'function'}
                    onClose={() => setOrganizerOpen(false)}
                    onApplyTemplate={applyTemplate}
                    onDeleteTemplate={(template) => void deleteTemplate(template)}
                    onSaveTemplate={(name) => void saveTemplate(name)}
                    onInsertSnippet={insertSnippet}
                    onDeleteSnippet={(snippet) => void deleteSnippet(snippet)}
                    onSaveSnippet={(name) => void saveSnippet(name)}
                  />
                ) : null}

                {searchOpen ? (
                  <SearchPanel
                    document={snapshot.document}
                    onClose={() => setSearchOpen(false)}
                    onSelectBlock={(blockId) => {
                      const block = findBlock(editor.document, blockId)?.block;
                      domEditorRef.current?.select({
                        id: blockId,
                        kind: 'block',
                        ...(block ? { blockType: block.type } : {}),
                      });
                      setSearchOpen(false);
                    }}
                    onReplaceAll={(query, replacement) => {
                      const result = replaceDocumentText(editor.document, query, replacement);
                      if (result.replacements === 0) return 0;
                      try {
                        editor.replaceDocument(result.document);
                      } catch (error) {
                        if (error instanceof CommandError) return 0;
                        throw error;
                      }
                      return result.replacements;
                    }}
                  />
                ) : null}

                {libraryOpen ? (
                  <div className="ccb-library-panel" role="dialog" aria-label={t('library.title')}>
                    <div className="ccb-panel-head">
                      <h3 className="ccb-panel-title">{t('library.title')}</h3>
                      <button
                        type="button"
                        className="ccb-panel-close"
                        aria-label={t('library.close')}
                        onClick={() => setLibraryOpen(false)}
                      >
                        ×
                      </button>
                    </div>
                    <p className="ccb-settings-note">{t('library.hint')}</p>
                    <div className="ccb-library-tools">
                      <input
                        type="search"
                        className="ccb-library-search"
                        aria-label={t('library.searchAria')}
                        placeholder={t('library.searchPlaceholder')}
                        value={libraryQuery}
                        onChange={(event) => setLibraryQuery(event.target.value)}
                      />
                      <div className="ccb-library-filters">
                        <select
                          aria-label={t('library.categoryAria')}
                          value={libraryCategory}
                          onChange={(event) =>
                            setLibraryCategory(event.target.value as LibraryCategory)
                          }
                        >
                          <option value="all">{t('library.allCategories')}</option>
                          {LIBRARY_CATEGORIES.map((category) => {
                            const categoryKey = CATEGORY_LABEL_KEYS[category];
                            return (
                              <option key={category} value={category}>
                                {categoryKey ? t(categoryKey) : category}
                              </option>
                            );
                          })}
                        </select>
                        <label className="ccb-library-fav-filter">
                          <input
                            type="checkbox"
                            checked={libraryFavoritesOnly}
                            onChange={(event) => setLibraryFavoritesOnly(event.target.checked)}
                          />
                          {t('library.favorites')}
                        </label>
                      </div>
                    </div>
                    {groupedLibrary.length === 0 ? (
                      <p className="ccb-library-empty">{t('library.empty')}</p>
                    ) : (
                      groupedLibrary.map((group) => (
                        <div key={group.category}>
                          <div className="ccb-library-group">{group.label}</div>
                          <div className="ccb-library-list">
                            {group.items.map((definition) => (
                              <LibraryItem
                                key={definition.type}
                                type={definition.type}
                                label={localizedLabel(definition.type, definition.label)}
                                hint={t('library.itemHint', {
                                  category: (() => {
                                    const key = CATEGORY_LABEL_KEYS[definition.category];
                                    return key ? t(key) : definition.category;
                                  })(),
                                  type: definition.type,
                                })}
                                favorite={favorites.has(definition.type)}
                                onToggleFavorite={() => toggleFavorite(definition.type)}
                                onSelect={() => insertFromLibrary(definition.type)}
                              />
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                    {libraryTarget === null ? (
                      <p className="ccb-settings-warning">{t('library.noColumns')}</p>
                    ) : null}
                  </div>
                ) : null}

                {selectionInfo ? (
                  <div
                    className="ccb-editor-toolbar"
                    style={toolbarStyle}
                    role="toolbar"
                    aria-label={t('toolbar.actionsAria', {
                      kind: t(KIND_LABEL_KEYS[selectionInfo.kind]),
                    })}
                  >
                    <DragHandle
                      kind={selectionInfo.kind}
                      id={selectionInfo.id}
                      label={t(KIND_LABEL_KEYS[selectionInfo.kind])}
                    >
                      ⠿
                    </DragHandle>
                    <span className="ccb-toolbar-label">{t(KIND_LABEL_KEYS[selectionInfo.kind])}</span>
                    <span className="ccb-toolbar-sep" />
                    <button
                      type="button"
                      className="ccb-toolbar-btn"
                      aria-label={t('toolbar.moveUp')}
                      title={t('toolbar.moveUp')}
                      disabled={!selectionInfo.canMoveUp}
                      onClick={() => onMove(-1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="ccb-toolbar-btn"
                      aria-label={t('toolbar.moveDown')}
                      title={t('toolbar.moveDown')}
                      disabled={!selectionInfo.canMoveDown}
                      onClick={() => onMove(1)}
                    >
                      ↓
                    </button>
                    <span className="ccb-toolbar-sep" />
                    {selectionInfo.canDuplicate ? (
                      <button
                        type="button"
                        className="ccb-toolbar-btn"
                        aria-label={t('toolbar.duplicate')}
                        title={t('toolbar.duplicateTitle')}
                        onClick={onDuplicate}
                      >
                        ⧉
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="ccb-toolbar-btn ccb-toolbar-btn--danger"
                      aria-label={t('toolbar.delete')}
                      title={t('toolbar.delete')}
                      disabled={!selectionInfo.canDelete}
                      onClick={onDelete}
                    >
                      🗑
                    </button>
                    {selectionInfo.kind === 'block' ? (
                      <button
                        type="button"
                        className={
                          settingsOpen
                            ? 'ccb-toolbar-btn ccb-toolbar-btn--active'
                            : 'ccb-toolbar-btn'
                        }
                        aria-label={t('toolbar.settings')}
                        aria-pressed={settingsOpen}
                        title={t('toolbar.settingsTitle')}
                        onClick={() => setSettingsOpen((open) => !open)}
                      >
                        ⚙
                      </button>
                    ) : null}
                    {pluginData.actions.length > 0 ? (
                      <span className="ccb-toolbar-sep" aria-hidden="true" />
                    ) : null}
                    {pluginData.actions.map((action) => {
                      const enabled = action.isEnabled ? action.isEnabled(actionContext) : true;
                      return (
                        <button
                          key={action.id}
                          type="button"
                          className="ccb-toolbar-btn"
                          aria-label={action.label}
                          title={action.title ?? action.label}
                          disabled={!enabled}
                          onClick={() => {
                            if (!enabled) return;
                            try {
                              action.run(actionContext);
                            } catch (error) {
                              if (!(error instanceof CommandError)) throw error;
                            }
                          }}
                        >
                          {action.icon ?? '⚡'}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {settingsOpen && selectedBlock ? (
                  <SettingsPanel
                    block={selectedBlock}
                    onChange={(patch) => updateBlockProps(selectedBlock.id, patch)}
                    onClose={() => setSettingsOpen(false)}
                    uploadAdapter={uploadAdapter}
                    mediaLibrary={mediaLibrary}
                  />
                ) : null}

                {selectedBlock?.type === 'text' ? (
                  <RichTextToolbar
                    block={selectedBlock}
                    onChange={(patch) => updateBlockProps(selectedBlock.id, patch)}
                    getEditable={() => {
                      const host = hostRef.current;
                      if (!host) return null;
                      const element = findElementById(host, selectedBlock.id);
                      return element?.classList.contains('ccb-block--text')
                        ? (element as HTMLElement)
                        : null;
                    }}
                    onCommit={() => domEditorRef.current?.commitEditing()}
                    style={
                      toolbarPosition
                        ? { top: toolbarPosition.top + 38, left: toolbarPosition.left }
                        : { top: 46, left: 8 }
                    }
                  />
                ) : null}
              </div>
            ) : null}
          </div>
          <DragOverlay dropAnimation={null}>
            {activeDrag ? <div className="ccb-drag-preview">{dragLabel}</div> : null}
          </DragOverlay>
        </DndContext>
        </div>
      </I18nProvider>
    );
  },
);
