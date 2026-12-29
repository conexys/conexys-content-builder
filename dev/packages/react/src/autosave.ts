import type { Document } from '@conexys/content-builder-schema';
import type { EditorChangeEvent } from '@conexys/content-builder-core';

export type AutosaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

/** Metadatos que recibe el adaptador en cada guardado. */
export interface AutosaveMeta {
  revision: number;
  source: EditorChangeEvent['source'];
  command?: EditorChangeEvent['command'];
  /** Se aborta si el editor se desmonta antes de terminar el guardado. */
  signal: AbortSignal;
}

/**
 * Adaptador de autoguardado inyectado por el consumidor. El editor no conoce
 * el backend: debounce las llamadas y notifica el estado.
 */
export interface AutosaveAdapter {
  save(document: Document, meta: AutosaveMeta): Promise<void> | void;
  /** Tiempo de debounce en milisegundos (por defecto 800). */
  delayMs?: number;
}

export interface AutosaveState {
  status: AutosaveStatus;
  revision: number | null;
  error?: unknown;
}

export const DEFAULT_AUTOSAVE_DELAY_MS = 800;
