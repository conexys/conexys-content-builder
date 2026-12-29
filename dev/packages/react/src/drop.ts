import { CommandError, findBlock, findColumn, findRow } from '@conexys/content-builder-core';
import type { Editor } from '@conexys/content-builder-core';
import type { DomSelection } from '@conexys/content-builder-dom';
import { computeDropIndex } from './helpers';
import { directChildren, findElementById } from './dom-utils';
import type { DragSourceData, DropData } from './dnd';

export interface DropResult {
  changed: boolean;
  selection?: DomSelection;
  libraryInserted?: boolean;
}

/**
 * Aplica un drop de dnd-kit sobre el documento del editor.
 *
 * - `block` / `library-block` se sueltan en una columna (zona `column`).
 * - `column` se suelta en una fila (zona `row`).
 * - `row` se suelta en una sección (zona `section`).
 * - `section` se suelta en la raíz del documento (zona `root`).
 *
 * `pointer` son coordenadas cliente; los rects de los hermanos se leen del DOM.
 */
export function applyDropToEditor(
  host: Element | null,
  editor: Editor,
  data: DragSourceData,
  overData: DropData,
  pointer: { x: number; y: number },
): DropResult {
  if (!host) return { changed: false };
  const document = editor.document;

  try {
    if (data.kind === 'block' || data.kind === 'library-block') {
      const columnElement = findElementById(host, overData.zoneId);
      if (!columnElement) return { changed: false };
      const blockElements = directChildren(columnElement, '.ccb-block[data-ccb-id]').filter(
        (element) => data.kind !== 'block' || element.getAttribute('data-ccb-id') !== data.id,
      );
      const index = computeDropIndex(
        blockElements.map((element) => element.getBoundingClientRect()),
        pointer,
        'y',
      );

      if (data.kind === 'library-block') {
        if (!data.blockType) return { changed: false };
        const block = editor.insertBlock(overData.zoneId, data.blockType, {}, index);
        return {
          changed: true,
          libraryInserted: true,
          selection: { id: block.id, kind: 'block', blockType: block.type },
        };
      }

      if (!data.id) return { changed: false };
      const location = findBlock(document, data.id);
      if (!location) return { changed: false };
      if (location.column.id === overData.zoneId && location.blockIndex === index) {
        return { changed: false };
      }
      editor.dispatch({
        type: 'block/move',
        blockId: data.id,
        toColumnId: overData.zoneId,
        toIndex: index,
      });
      return { changed: true };
    }

    if (data.kind === 'column') {
      if (!data.id) return { changed: false };
      const rowElement = findElementById(host, overData.zoneId);
      if (!rowElement) return { changed: false };
      const columnElements = directChildren(rowElement, '.ccb-column[data-ccb-id]').filter(
        (element) => element.getAttribute('data-ccb-id') !== data.id,
      );
      const index = computeDropIndex(
        columnElements.map((element) => element.getBoundingClientRect()),
        pointer,
        'x',
      );
      const location = findColumn(document, data.id);
      if (!location) return { changed: false };
      if (location.row.id === overData.zoneId && location.columnIndex === index) {
        return { changed: false };
      }
      editor.dispatch({
        type: 'column/move',
        columnId: data.id,
        toRowId: overData.zoneId,
        toIndex: index,
      });
      return { changed: true };
    }

    if (data.kind === 'row') {
      if (!data.id) return { changed: false };
      const sectionElement = findElementById(host, overData.zoneId);
      if (!sectionElement) return { changed: false };
      const inner = directChildren(sectionElement, '.ccb-section__inner')[0] ?? sectionElement;
      const rowElements = directChildren(inner, '.ccb-row[data-ccb-id]').filter(
        (element) => element.getAttribute('data-ccb-id') !== data.id,
      );
      const index = computeDropIndex(
        rowElements.map((element) => element.getBoundingClientRect()),
        pointer,
        'y',
      );
      const location = findRow(document, data.id);
      if (!location) return { changed: false };
      if (location.section.id === overData.zoneId && location.rowIndex === index) {
        return { changed: false };
      }
      editor.dispatch({
        type: 'row/move',
        rowId: data.id,
        toSectionId: overData.zoneId,
        toIndex: index,
      });
      return { changed: true };
    }

    // data.kind === 'section'
    if (!data.id) return { changed: false };
    const rootElement = host.querySelector('.ccb-document');
    if (!rootElement) return { changed: false };
    const sectionElements = directChildren(rootElement, '.ccb-section[data-ccb-id]').filter(
      (element) => element.getAttribute('data-ccb-id') !== data.id,
    );
    const index = computeDropIndex(
      sectionElements.map((element) => element.getBoundingClientRect()),
      pointer,
      'y',
    );
    const currentIndex = document.sections.findIndex((section) => section.id === data.id);
    if (currentIndex === -1 || currentIndex === index) return { changed: false };
    editor.dispatch({ type: 'section/move', sectionId: data.id, toIndex: index });
    return { changed: true };
  } catch (error) {
    if (error instanceof CommandError) return { changed: false };
    throw error;
  }
}
