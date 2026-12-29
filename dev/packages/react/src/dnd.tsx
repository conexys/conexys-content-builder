import { useT } from './i18n';
import type { ReactNode } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import type { KeyboardCoordinateGetter } from '@dnd-kit/core';

/**
 * Coordinate getter para `KeyboardSensor`: cada flecha salta al centro de la
 * zona de drop más cercana en esa dirección, para mover bloques con teclado.
 */
export const keyboardCoordinateGetter: KeyboardCoordinateGetter = (
  event,
  { context, currentCoordinates },
) => {
  const keys = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'];
  if (!keys.includes(event.key)) return undefined;
  event.preventDefault();
  const collisionRect = context.collisionRect;
  if (!collisionRect) return currentCoordinates;
  const centerX = collisionRect.left + collisionRect.width / 2;
  const centerY = collisionRect.top + collisionRect.height / 2;
  let best: { x: number; y: number; distance: number } | null = null;
  for (const rect of Array.from(context.droppableRects.values())) {
    const rx = rect.left + rect.width / 2;
    const ry = rect.top + rect.height / 2;
    const dx = rx - centerX;
    const dy = ry - centerY;
    const inDirection =
      event.key === 'ArrowDown'
        ? dy > 8
        : event.key === 'ArrowUp'
          ? dy < -8
          : event.key === 'ArrowRight'
            ? dx > 8
            : dx < -8;
    if (!inDirection) continue;
    const distance = Math.abs(dx) + Math.abs(dy);
    if (!best || distance < best.distance) {
      best = {
        x: rx - collisionRect.width / 2,
        y: ry - collisionRect.height / 2,
        distance,
      };
    }
  }
  return best ? { x: best.x, y: best.y } : currentCoordinates;
};

export type DragKind = 'block' | 'column' | 'row' | 'section' | 'library-block';

export interface DragSourceData {
  kind: DragKind;
  id?: string;
  blockType?: string;
  label?: string;
}

export type ZoneKind = 'column' | 'row' | 'section' | 'root';

export interface ZoneRect {
  id: string;
  kind: ZoneKind;
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface DropData {
  zoneKind: ZoneKind;
  zoneId: string;
}

/** Tipo de zona válida para el origen que se está arrastrando. */
export function zoneKindForDrag(kind: DragKind): ZoneKind {
  if (kind === 'block' || kind === 'library-block') return 'column';
  if (kind === 'column') return 'row';
  if (kind === 'row') return 'section';
  return 'root';
}

export function DropZone({ zone }: { zone: ZoneRect }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `zone:${zone.kind}:${zone.id}`,
    data: { zoneKind: zone.kind, zoneId: zone.id } satisfies DropData,
  });
  return (
    <div
      ref={setNodeRef}
      className={isOver ? 'ccb-drop-zone ccb-drop-zone--over' : 'ccb-drop-zone'}
      style={{
        top: zone.top,
        left: zone.left,
        width: zone.width,
        height: zone.height,
      }}
      aria-hidden="true"
    />
  );
}

interface LibraryItemProps {
  type: string;
  label: string;
  hint?: string;
  favorite?: boolean;
  onSelect: () => void;
  onToggleFavorite?: () => void;
}

/** Elemento de la biblioteca: clic para insertar, arrastrar para soltar en una columna. */
export function LibraryItem({
  type,
  label,
  hint,
  favorite = false,
  onSelect,
  onToggleFavorite,
}: LibraryItemProps) {
  const t = useT();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `library:${type}`,
    data: { kind: 'library-block', blockType: type, label } satisfies DragSourceData,
  });
  return (
    <div className="ccb-library-row">
      <button
        ref={setNodeRef}
        type="button"
        className="ccb-library-item"
        style={isDragging ? { opacity: 0.5 } : undefined}
        onClick={onSelect}
        {...listeners}
        {...attributes}
      >
        {label}
        {hint ? <small>{hint}</small> : null}
      </button>
      {onToggleFavorite ? (
        <button
          type="button"
          className="ccb-library-star"
          aria-label={
            favorite
              ? t('library.favoriteRemove', { label })
              : t('library.favoriteAdd', { label })
          }
          aria-pressed={favorite}
          title={favorite ? t('library.favoriteRemoveTitle') : t('library.favoriteAddTitle')}
          onClick={onToggleFavorite}
        >
          {favorite ? '★' : '☆'}
        </button>
      ) : null}
    </div>
  );
}

interface DragHandleProps {
  kind: 'block' | 'column' | 'row' | 'section';
  id: string;
  label: string;
  children: ReactNode;
}

/** Asa de arrastre para mover el nodo seleccionado (vive en la toolbar). */
export function DragHandle({ kind, id, label, children }: DragHandleProps) {
  const t = useT();
  const { attributes, listeners, setNodeRef } = useDraggable({
    id: `drag:${kind}:${id}`,
    data: { kind, id, label } satisfies DragSourceData,
  });
  return (
    <button
      ref={setNodeRef}
      type="button"
      className="ccb-toolbar-btn ccb-toolbar-btn--drag"
      title={t('drag.handleTitle')}
      aria-label={t('drag.handleAria', { label })}
      {...listeners}
      {...attributes}
    >
      {children}
    </button>
  );
}
