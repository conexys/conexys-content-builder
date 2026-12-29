import {
  defaultBlockRegistry,
  safeParseDocument,
} from '@conexys/content-builder-schema';
import type { Block, BlockRegistry, Document } from '@conexys/content-builder-schema';
import { applyCommand } from './commands.js';
import type { Command } from './commands.js';
import { createBlock, createDocument } from './factories.js';
import type { BlockInit } from './factories.js';
import { createId } from './id.js';
import type { IdFactory } from './id.js';

export interface EditorOptions {
  /** Registro de bloques (por defecto, los incorporados). */
  registry?: BlockRegistry;
  /** Número máximo de pasos de historial (por defecto 100; 0 lo desactiva). */
  historyLimit?: number;
  /** Fábrica de IDs (útil para tests deterministas). */
  idFactory?: IdFactory;
}

export interface EditorSnapshot {
  readonly document: Document;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly revision: number;
}

export interface EditorChangeEvent extends EditorSnapshot {
  readonly previousDocument: Document;
  readonly command: Command | undefined;
  readonly source: 'dispatch' | 'undo' | 'redo';
}

export type EditorListener = (event: EditorChangeEvent) => void;

const DEFAULT_HISTORY_LIMIT = 100;

/**
 * Editor controlado: mantiene el documento, el historial y notifica cambios.
 * No conoce el DOM ni React; es apto para Node, workers o tests.
 */
export class Editor {
  readonly #registry: BlockRegistry;
  readonly #idFactory: IdFactory;
  readonly #historyLimit: number;
  readonly #past: Document[] = [];
  readonly #future: Document[] = [];
  readonly #listeners = new Set<EditorListener>();
  #document: Document;
  #revision = 0;
  #snapshot: EditorSnapshot;

  constructor(initial?: Document, options: EditorOptions = {}) {
    this.#registry = options.registry ?? defaultBlockRegistry;
    this.#idFactory = options.idFactory ?? createId;
    this.#historyLimit = options.historyLimit ?? DEFAULT_HISTORY_LIMIT;

    if (!Number.isInteger(this.#historyLimit) || this.#historyLimit < 0) {
      throw new RangeError('historyLimit debe ser un entero mayor o igual que 0');
    }

    const parsed = safeParseDocument(
      initial ??
        createDocument(
          {},
          { registry: this.#registry, idFactory: this.#idFactory },
        ),
      { registry: this.#registry },
    );
    if (!parsed.success) {
      throw new Error(`Documento inicial inválido: ${parsed.error.message}`);
    }
    this.#document = parsed.data;
    this.#snapshot = this.#buildSnapshot();
  }

  get document(): Document {
    return this.#document;
  }

  get registry(): BlockRegistry {
    return this.#registry;
  }

  get revision(): number {
    return this.#revision;
  }

  get canUndo(): boolean {
    return this.#past.length > 0;
  }

  get canRedo(): boolean {
    return this.#future.length > 0;
  }

  /** Snapshot estable (misma referencia mientras no haya cambios). */
  getSnapshot(): EditorSnapshot {
    return this.#snapshot;
  }

  /** Suscribe un listener de cambios; devuelve la función para desuscribir. */
  subscribe(listener: EditorListener): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  /** Aplica un comando. Devuelve el documento resultante (o el mismo si es no-op). */
  dispatch(command: Command): Document {
    const previousDocument = this.#document;
    const nextDocument = applyCommand(previousDocument, command, { registry: this.#registry });
    if (nextDocument === previousDocument) return nextDocument;

    this.#pushPast(previousDocument);
    this.#document = nextDocument;
    this.#future.length = 0;
    this.#revision += 1;
    this.#refreshSnapshot();
    this.#emit({ command, source: 'dispatch', previousDocument });
    return nextDocument;
  }

  /** Deshace el último cambio. Devuelve `true` si se ha deshecho algo. */
  undo(): boolean {
    const previousDocument = this.#document;
    const target = this.#past.pop();
    if (!target) return false;

    this.#pushFuture(previousDocument);
    this.#document = target;
    this.#revision += 1;
    this.#refreshSnapshot();
    this.#emit({ command: undefined, source: 'undo', previousDocument });
    return true;
  }

  /** Rehace el último cambio deshecho. Devuelve `true` si se ha rehecho algo. */
  redo(): boolean {
    const previousDocument = this.#document;
    const target = this.#future.pop();
    if (!target) return false;

    this.#pushPast(previousDocument);
    this.#document = target;
    this.#revision += 1;
    this.#refreshSnapshot();
    this.#emit({ command: undefined, source: 'redo', previousDocument });
    return true;
  }

  /** Reemplaza el documento completo (pasa por validación). */
  replaceDocument(document: Document): Document {
    return this.dispatch({ type: 'document/replace', document });
  }

  /** Genera un ID nuevo con la fábrica del editor (útil para duplicar). */
  createId(): string {
    return this.#idFactory();
  }

  /** Crea un bloque con el registro y la fábrica de IDs del editor. */
  createBlock(type: string, init: BlockInit = {}): Block {
    return createBlock(type, init, {
      idFactory: this.#idFactory,
      registry: this.#registry,
    });
  }

  /** Atajo: crea un bloque y lo inserta en una columna. */
  insertBlock(
    columnId: string,
    type: string,
    init: BlockInit = {},
    index?: number,
  ): Block {
    const block = this.createBlock(type, init);
    this.dispatch(
      index === undefined
        ? { type: 'block/insert', columnId, block }
        : { type: 'block/insert', columnId, block, index },
    );
    return block;
  }

  #pushPast(document: Document): void {
    if (this.#historyLimit === 0) return;
    this.#past.push(document);
    if (this.#past.length > this.#historyLimit) this.#past.shift();
  }

  #pushFuture(document: Document): void {
    if (this.#historyLimit === 0) return;
    this.#future.push(document);
    if (this.#future.length > this.#historyLimit) this.#future.shift();
  }

  #buildSnapshot(): EditorSnapshot {
    return {
      document: this.#document,
      canUndo: this.#past.length > 0,
      canRedo: this.#future.length > 0,
      revision: this.#revision,
    };
  }

  #refreshSnapshot(): void {
    this.#snapshot = this.#buildSnapshot();
  }

  #emit(
    details:
      | { command: Command; source: 'dispatch'; previousDocument: Document }
      | { command: undefined; source: 'undo' | 'redo'; previousDocument: Document },
  ): void {
    const event: EditorChangeEvent = { ...this.#snapshot, ...details };
    for (const listener of [...this.#listeners]) listener(event);
  }
}
