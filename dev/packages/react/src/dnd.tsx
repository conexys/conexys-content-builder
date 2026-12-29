import type { ReactNode } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';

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
          aria-label={favorite ? `Quitar ${label} de favoritos` : `Añadir ${label} a favoritos`}
          aria-pressed={favorite}
          title={favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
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
  const { attributes, listeners, setNodeRef } = useDraggable({
    id: `drag:${kind}:${id}`,
    data: { kind, id, label } satisfies DragSourceData,
  });
  return (
    <button
      ref={setNodeRef}
      type="button"
      className="ccb-toolbar-btn ccb-toolbar-btn--drag"
      title="Arrastra para mover"
      aria-label={`Arrastrar ${label}`}
      {...listeners}
      {...attributes}
    >
      {children}
    </button>
  );
}
