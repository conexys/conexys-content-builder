/**
 * Atajos de teclado configurables. Las especificaciones usan `Mod` (Ctrl en
 * Windows/Linux, Cmd en macOS) más modificadores y la tecla, p. ej. `Mod+Z`.
 */
export interface ShortcutsConfig {
  undo?: string | null;
  redo?: string | null;
  redoAlt?: string | null;
  duplicate?: string | null;
  delete?: string | readonly string[] | null;
  escape?: string | null;
}

export interface ResolvedShortcuts {
  undo: string | null;
  redo: string | null;
  redoAlt: string | null;
  duplicate: string | null;
  delete: readonly string[];
  escape: string | null;
}

export const DEFAULT_SHORTCUTS: ResolvedShortcuts = {
  undo: 'Mod+Z',
  redo: 'Mod+Shift+Z',
  redoAlt: 'Mod+Y',
  duplicate: 'Mod+D',
  delete: ['Delete', 'Backspace'],
  escape: 'Escape',
};

export function resolveShortcuts(config: ShortcutsConfig | undefined): ResolvedShortcuts {
  const resolve = (value: string | null | undefined, fallback: string | null): string | null =>
    value === undefined ? fallback : value;
  const deleteKeys =
    config?.delete === undefined
      ? DEFAULT_SHORTCUTS.delete
      : config.delete === null
        ? []
        : typeof config.delete === 'string'
          ? [config.delete]
          : [...config.delete];
  return {
    undo: resolve(config?.undo, DEFAULT_SHORTCUTS.undo),
    redo: resolve(config?.redo, DEFAULT_SHORTCUTS.redo),
    redoAlt: resolve(config?.redoAlt, DEFAULT_SHORTCUTS.redoAlt),
    duplicate: resolve(config?.duplicate, DEFAULT_SHORTCUTS.duplicate),
    delete: deleteKeys,
    escape: resolve(config?.escape, DEFAULT_SHORTCUTS.escape),
  };
}

type KeyEventLike = Pick<
  KeyboardEvent,
  'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'
>;

function matchesSpec(event: KeyEventLike, spec: string): boolean {
  const parts = spec
    .split('+')
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length > 0);
  if (parts.length === 0) return false;
  const key = parts[parts.length - 1];
  const modifiers = new Set(parts.slice(0, -1));
  const wantsMod = modifiers.has('mod') || modifiers.has('ctrl') || modifiers.has('meta');
  const modActive = event.ctrlKey || event.metaKey;
  if (modifiers.has('ctrl') && !event.ctrlKey) return false;
  if (modifiers.has('meta') && !event.metaKey) return false;
  if (modifiers.has('mod') && !modActive) return false;
  if (!wantsMod && modActive) return false;
  if (modifiers.has('shift') !== event.shiftKey) return false;
  if (modifiers.has('alt') !== event.altKey) return false;
  return event.key.toLowerCase() === key;
}

/** Indica si el evento corresponde a la especificación o lista de specs. */
export function matchesShortcut(
  event: KeyEventLike,
  spec: string | readonly string[] | null | undefined,
): boolean {
  if (!spec) return false;
  if (typeof spec === 'string') return matchesSpec(event, spec);
  return spec.some((item) => matchesSpec(event, item));
}
