/** Hijos directos de `parent` que cumplen `selector` (en orden DOM). */
export function directChildren(parent: Element, selector: string): HTMLElement[] {
  const result: HTMLElement[] = [];
  for (const child of Array.from(parent.children)) {
    if (child.matches(selector)) result.push(child as HTMLElement);
  }
  return result;
}

/** Busca un elemento `[data-ccb-id]` dentro de `root` por ID. */
export function findElementById(
  root: Element | null | undefined,
  id: string,
): HTMLElement | null {
  if (!root) return null;
  for (const element of Array.from(root.querySelectorAll<HTMLElement>('[data-ccb-id]'))) {
    if (element.getAttribute('data-ccb-id') === id) return element;
  }
  return null;
}
