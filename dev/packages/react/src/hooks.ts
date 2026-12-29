import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { Editor } from '@conexys/content-builder-core';
import type { Command, EditorSnapshot, IdFactory } from '@conexys/content-builder-core';
import type { BlockRegistry, Document } from '@conexys/content-builder-schema';

export interface UseContentBuilderOptions {
  /** Documento inicial; si se omite, el editor crea uno vacío con una sección. */
  initialDocument?: Document;
  /** Registro de bloques (por defecto, los incorporados). */
  registry?: BlockRegistry;
  /** Límite de pasos de historial (por defecto 100; 0 lo desactiva). */
  historyLimit?: number;
  /** Fábrica de IDs (útil en tests). */
  idFactory?: IdFactory;
}

export interface UseContentBuilderResult {
  editor: Editor;
  snapshot: EditorSnapshot;
  document: Document;
  revision: number;
  canUndo: boolean;
  canRedo: boolean;
  dispatch: (command: Command) => Document;
  undo: () => boolean;
  redo: () => boolean;
  replaceDocument: (document: Document) => Document;
  createBlock: Editor['createBlock'];
  insertBlock: Editor['insertBlock'];
}

/**
 * Suscribe un componente al snapshot de un `Editor` mediante
 * `useSyncExternalStore`. El snapshot es estable entre cambios.
 */
export function useEditorSnapshot(editor: Editor): EditorSnapshot {
  const subscribe = useCallback(
    (onStoreChange: () => void) => editor.subscribe(onStoreChange),
    [editor],
  );
  const getSnapshot = useCallback(() => editor.getSnapshot(), [editor]);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Alias descriptivo de `useEditorSnapshot`. */
export function useEditorState(editor: Editor): EditorSnapshot {
  return useEditorSnapshot(editor);
}

/**
 * Hook "headless" para usar el editor sin `<ContentBuilder />`: crea un
 * `Editor` estable, se suscribe a su snapshot y expone acciones.
 */
export function useContentBuilder(options: UseContentBuilderOptions = {}): UseContentBuilderResult {
  const { initialDocument, registry, historyLimit, idFactory } = options;
  const [editor] = useState(
    () =>
      new Editor(initialDocument, {
        registry,
        historyLimit,
        idFactory,
      }),
  );
  const snapshot = useEditorSnapshot(editor);
  const actions = useMemo(
    () => ({
      dispatch: (command: Command): Document => editor.dispatch(command),
      undo: (): boolean => editor.undo(),
      redo: (): boolean => editor.redo(),
      replaceDocument: (document: Document): Document => editor.replaceDocument(document),
      createBlock: editor.createBlock.bind(editor),
      insertBlock: editor.insertBlock.bind(editor),
    }),
    [editor],
  );

  return {
    editor,
    snapshot,
    document: snapshot.document,
    revision: snapshot.revision,
    canUndo: snapshot.canUndo,
    canRedo: snapshot.canRedo,
    ...actions,
  };
}
