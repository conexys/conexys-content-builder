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
import type { CSSProperties, ComponentType, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { defaultBlockRegistry } from '@conexys/content-builder-schema';
import type { Block, BlockRegistry, Document } from '@conexys/content-builder-schema';
import { Editor, createDocument, escapeAttribute } from '@conexys/content-builder-core';
import type { BlockHtmlRenderer, EditorChangeEvent } from '@conexys/content-builder-core';
import { DomEditor, EDITOR_CSS } from '@conexys/content-builder-dom';
import type { DomEditorMode, DomSelection } from '@conexys/content-builder-dom';
import { defaultSanitizeHtml } from './sanitize';
import { useEditorState } from './hooks';

export interface BlockComponentProps {
  /** Bloque actual (id, type, props, meta). */
  block: Block;
  /** Merge superficial de props; despacha `block/update`. */
  updateProps: (props: Record<string, unknown>) => void;
  selected: boolean;
  editable: boolean;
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
  onSelect?: (selection: DomSelection | null) => void;
  onEditorReady?: (editor: Editor, domEditor: DomEditor) => void;
  /** Inyecta `EDITOR_CSS` en `<head>` una vez (por defecto true). */
  injectStyles?: boolean;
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
}

function CustomBlockHost({
  component: BlockView,
  block,
  editor,
  selected,
  editable,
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

interface LatestCallbacks {
  onChange?: ContentBuilderProps['onChange'];
  onSelect?: ContentBuilderProps['onSelect'];
  onEditorReady?: ContentBuilderProps['onEditorReady'];
  sanitizeHtml?: ContentBuilderProps['sanitizeHtml'];
}

/**
 * Editor de contenido controlado para React.
 *
 * El render DOM lo hace `DomEditor` (paquete `dom`); este componente aporta el
 * ciclo de vida React, el valor controlado, hooks de estado, bloque custom con
 * componentes React y el saneado por defecto (DOMPurify).
 */
export const ContentBuilder = forwardRef<ContentBuilderHandle, ContentBuilderProps>(
  function ContentBuilder(props, ref) {
    const {
      value,
      defaultValue,
      onChange,
      editable = true,
      theme,
      className,
      style,
      registry,
      components,
      sanitizeHtml,
      onSelect,
      onEditorReady,
      injectStyles = true,
    } = props;

    const resolvedRegistry = registry ?? defaultBlockRegistry;
    const [editor] = useState(
      () =>
        new Editor(value ?? defaultValue ?? createDocument({}, { registry: resolvedRegistry }), {
          registry: resolvedRegistry,
        }),
    );
    const snapshot = useEditorState(editor);

    const hostRef = useRef<HTMLDivElement | null>(null);
    const domEditorRef = useRef<DomEditor | null>(null);
    const [selection, setSelection] = useState<DomSelection | null>(null);
    const [portals, setPortals] = useState<PortalEntry[]>([]);
    const lastExternalValueRef = useRef<Document | undefined>(value);
    const syncingExternalRef = useRef(false);
    const latestRef = useRef<LatestCallbacks>({
      onChange,
      onSelect,
      onEditorReady,
      sanitizeHtml,
    });

    useLayoutEffect(() => {
      latestRef.current = { onChange, onSelect, onEditorReady, sanitizeHtml };
    });

    // Montaje del adaptador DOM y suscripciones del editor.
    useLayoutEffect(() => {
      const host = hostRef.current;
      if (!host) return;

      const componentsAtMount = components ?? {};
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
    }, [editable]);

    // Tema por variables CSS aplicado inline a `.ccb-document`.
    useEffect(() => {
      domEditorRef.current?.setTheme(theme);
    }, [theme]);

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

    // Hoja de estilos del editor, una sola vez por documento.
    useEffect(() => {
      if (!injectStyles || typeof document === 'undefined') return;
      if (document.querySelector('style[data-ccb-styles="editor"]')) return;
      const element = document.createElement('style');
      element.setAttribute('data-ccb-styles', 'editor');
      element.textContent = EDITOR_CSS;
      document.head.appendChild(element);
    }, [injectStyles]);

    // Bloques custom presentes en el documento actual.
    const customBlocks = useMemo(() => {
      const map = components ?? {};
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
    }, [snapshot.document, components]);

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

    const rootClassName = className ? `ccb-react-root ${className}` : 'ccb-react-root';

    return (
      <div className={rootClassName} style={style} data-ccb-react-container="">
        <div ref={hostRef} className="ccb-react-host" />
        {portals.map((entry) => {
          const BlockView = components?.[entry.block.type];
          if (!BlockView) return null;
          return createPortal(
            <BlockErrorBoundary
              fallback={
                <div className="ccb-react-block-error" role="alert">
                  No se pudo renderizar el bloque «{entry.block.type}».
                </div>
              }
            >
              <CustomBlockHost
                component={BlockView}
                block={entry.block}
                editor={editor}
                selected={selection?.id === entry.id}
                editable={editable}
              />
            </BlockErrorBoundary>,
            entry.target,
            entry.id,
          );
        })}
      </div>
    );
  },
);
