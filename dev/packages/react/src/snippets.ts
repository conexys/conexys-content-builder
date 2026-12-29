import { blockSchema } from '@conexys/content-builder-schema';
import type { Block } from '@conexys/content-builder-schema';

export interface SnippetDefinition {
  id: string;
  name: string;
  description?: string;
  block: Block;
}

export interface SnippetAdapter {
  list(): Promise<SnippetDefinition[]> | SnippetDefinition[];
  save?(snippet: SnippetDefinition): Promise<void> | void;
  remove?(id: string): Promise<void> | void;
}

function isSnippet(value: unknown): value is SnippetDefinition {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  if (typeof record['id'] !== 'string' || typeof record['name'] !== 'string') return false;
  return blockSchema.safeParse(record['block']).success;
}

function filterSnippets(items: unknown): SnippetDefinition[] {
  if (!Array.isArray(items)) return [];
  return items.filter(isSnippet);
}

/** Adaptador local de snippets basado en `localStorage` (con memoria de respaldo). */
export function createLocalSnippetAdapter(
  storageKey = 'ccb-user-snippets-v1',
): SnippetAdapter {
  let memory: SnippetDefinition[] = [];
  const read = (): SnippetDefinition[] => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          memory = filterSnippets(JSON.parse(raw));
        }
      }
    } catch {
      // almacenamiento no disponible: usar memoria
    }
    return memory;
  };
  const write = (items: SnippetDefinition[]): void => {
    memory = items;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(storageKey, JSON.stringify(items));
      }
    } catch {
      // se queda en memoria
    }
  };
  return {
    list: () => read(),
    save(snippet) {
      const items = read();
      const index = items.findIndex((item) => item.id === snippet.id);
      if (index === -1) items.push(snippet);
      else items[index] = snippet;
      write(items);
    },
    remove(id) {
      write(read().filter((item) => item.id !== id));
    },
  };
}

/**
 * Carga snippets desde un array, un JSON en texto o una URL `http(s)://`.
 * Acepta un array raíz o un objeto `{ snippets: [...] }` y valida cada bloque.
 */
export async function loadSnippets(
  source: string | readonly SnippetDefinition[],
): Promise<SnippetDefinition[]> {
  if (Array.isArray(source)) return filterSnippets(source);
  const text = source as string;
  let payload: unknown;
  if (/^https?:\/\//i.test(text.trim())) {
    const response = await fetch(text);
    if (!response.ok) throw new Error(`No se pudieron cargar los snippets (${response.status})`);
    payload = (await response.json()) as unknown;
  } else {
    payload = JSON.parse(text);
  }
  if (typeof payload === 'object' && payload !== null && 'snippets' in payload) {
    return filterSnippets((payload as { snippets?: unknown }).snippets);
  }
  return filterSnippets(payload);
}
