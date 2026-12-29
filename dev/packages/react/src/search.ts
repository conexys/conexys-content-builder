import type { Block, Document } from '@conexys/content-builder-schema';

const SKIP_KEYS = new Set([
  'src',
  'href',
  'url',
  'action',
  'color',
  'background',
  'textColor',
  'className',
  'id',
  'type',
  'align',
  'variant',
  'aspectRatio',
  'name',
  'style',
]);

export interface SearchMatch {
  blockId: string;
  blockType: string;
  count: number;
}

export interface SearchResult {
  total: number;
  blocks: SearchMatch[];
}

function countOccurrences(value: string, query: string): number {
  if (!query) return 0;
  return value.split(query).length - 1;
}

function scanValue(value: unknown, query: string, key: string | undefined): number {
  if (typeof value === 'string') {
    if (key && SKIP_KEYS.has(key)) return 0;
    return countOccurrences(value, query);
  }
  if (Array.isArray(value)) {
    return value.reduce((sum: number, item) => sum + scanValue(item, query, undefined), 0);
  }
  if (value && typeof value === 'object') {
    let total = 0;
    for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
      if (SKIP_KEYS.has(childKey)) continue;
      total += scanValue(childValue, query, childKey);
    }
    return total;
  }
  return 0;
}

/** Busca coincidencias de texto en las props de todos los bloques del documento. */
export function findDocumentText(document: Document, query: string): SearchResult {
  if (!query) return { total: 0, blocks: [] };
  const blocks: SearchMatch[] = [];
  let total = 0;
  for (const section of document.sections) {
    for (const row of section.rows) {
      for (const column of row.columns) {
        for (const block of column.blocks) {
          const count = scanValue(block.props, query, undefined);
          if (count > 0) {
            blocks.push({ blockId: block.id, blockType: block.type, count });
            total += count;
          }
        }
      }
    }
  }
  return { total, blocks };
}

interface ReplaceOutcome {
  value: unknown;
  changed: boolean;
  count: number;
}

function replaceValue(
  value: unknown,
  query: string,
  replacement: string,
  key: string | undefined,
): ReplaceOutcome {
  if (typeof value === 'string') {
    if (key && SKIP_KEYS.has(key)) return { value, changed: false, count: 0 };
    const count = countOccurrences(value, query);
    if (count === 0) return { value, changed: false, count: 0 };
    return {
      value: value.split(query).join(replacement),
      changed: true,
      count,
    };
  }
  if (Array.isArray(value)) {
    let changed = false;
    let count = 0;
    const next = value.map((item) => {
      const outcome = replaceValue(item, query, replacement, undefined);
      if (outcome.changed) changed = true;
      count += outcome.count;
      return outcome.value;
    });
    return { value: changed ? next : value, changed, count };
  }
  if (value && typeof value === 'object') {
    let changed = false;
    let count = 0;
    const next: Record<string, unknown> = {};
    for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
      if (SKIP_KEYS.has(childKey)) {
        next[childKey] = childValue;
        continue;
      }
      const outcome = replaceValue(childValue, query, replacement, childKey);
      next[childKey] = outcome.value;
      if (outcome.changed) changed = true;
      count += outcome.count;
    }
    return { value: changed ? next : value, changed, count };
  }
  return { value, changed: false, count: 0 };
}

export interface ReplaceResult {
  document: Document;
  replacements: number;
  blocks: number;
}

/** Reemplaza texto en todas las props de bloque en una sola pasada inmutable. */
export function replaceDocumentText(
  document: Document,
  query: string,
  replacement: string,
): ReplaceResult {
  if (!query) return { document, replacements: 0, blocks: 0 };
  let replacements = 0;
  let blocks = 0;
  const sections = document.sections.map((section) => ({
    ...section,
    rows: section.rows.map((row) => ({
      ...row,
      columns: row.columns.map((column) => ({
        ...column,
        blocks: column.blocks.map((block: Block) => {
          const outcome = replaceValue(block.props, query, replacement, undefined);
          if (!outcome.changed) return block;
          blocks += 1;
          replacements += outcome.count;
          return { ...block, props: outcome.value as Record<string, unknown> };
        }),
      })),
    })),
  }));
  if (replacements === 0) return { document, replacements: 0, blocks: 0 };
  return { document: { ...document, sections }, replacements, blocks };
}
