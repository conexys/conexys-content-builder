import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import type { ReactElement } from 'react';
import { afterEach } from 'vitest';

interface Mounted {
  container: HTMLDivElement;
  root: Root;
}

const mounted: Mounted[] = [];

export interface RenderResult {
  container: HTMLDivElement;
  rerender(ui: ReactElement): void;
}

/** Monta un componente en un contenedor dentro de `document.body`. */
export function render(ui: ReactElement): RenderResult {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  act(() => {
    root.render(ui);
  });
  mounted.push({ container, root });
  return {
    container,
    rerender: (next: ReactElement) => {
      act(() => {
        root.render(next);
      });
    },
  };
}

export function cleanup(): void {
  while (mounted.length > 0) {
    const item = mounted.pop();
    if (!item) break;
    try {
      act(() => item.root.unmount());
    } catch {
      // el test ya pudo desmontar el root
    }
    item.container.remove();
  }
  document.body.innerHTML = '';
  window.localStorage.clear();
  for (const style of Array.from(
    document.head.querySelectorAll('style[data-ccb-styles="editor"]'),
  )) {
    style.remove();
  }
}

afterEach(() => {
  cleanup();
});
