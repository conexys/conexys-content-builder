# Accesibilidad — `@conexys/content-builder` (F7-C)

_Actualizada: 29-12-2026_

Guía de las capacidades de accesibilidad del editor, cómo usarlas y cómo se auditan.

## 1. Teclado

- **Navegación de selección** (fuera de inputs/contenteditable, sin modificadores):
  - `↑` / `↓`: hermano anterior/siguiente del mismo tipo (sección, fila, columna o bloque).
  - `→`: entra al primer hijo (sección → fila → columna → bloque).
  - `←`: sube al padre (bloque → columna → fila → sección).
  - Si no hay selección y el foco está dentro del editor, `↓`/`→` seleccionan la primera sección y `↑`/`←` la última.
  - Helpers puros: `keyboardSelection()` en `packages/react/src/helpers.ts`.
- **Drag & drop por teclado**: `KeyboardSensor` de `@dnd-kit/core` con `keyboardCoordinateGetter` (en `packages/react/src/dnd.tsx`): `Espacio`/`Enter` inicia el arrastre en el asa (`⠿`), cada flecha salta a la zona de drop más cercana en esa dirección y `Espacio`/`Enter` suelta; `Escape` cancela. `collisionDetection` usa `pointerWithin` o `closestCenter` filtrado por tipo de zona.
- **Atajos configurables**: `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`/`Y`, `Ctrl/Cmd+D`, `Delete`/`Backspace`, `Escape`; se pueden remapear con `shortcuts` y desactivar con `null`.
- **Modales**: focus trap (`Tab`/`Shift+Tab`), foco inicial en el primer control, restauración del foco al cerrar y pila de modales para que `Escape` cierre solo el superior (`Modal`, `hasOpenModal`).
- **Modo solo lectura**: `editable={false}` en `ContentBuilder` desactiva overlay, toolbar, biblioteca, atajos, arrastre y edición inline; el DOM queda sin `contenteditable` y sin atributos de edición (`DomEditor.setMode('view')`).

## 2. ARIA y anuncios

- El viewport tiene `tabIndex={0}` y `aria-label` traducido (`editor.canvasLabel`).
- Región `aria-live="polite"` con clase `.ccb-sr-only` que anuncia la selección (`Seleccionado: bloque text`) y el estado vacío (`Selección limpia`); se actualiza al cambiar selección.
- Botones y controles tienen `aria-label`, `title` y estados (`aria-expanded`, `aria-pressed`, `aria-selected`, `role="dialog"`, `aria-modal`, `role="tab"`).
- El bloque `embed` añade `title` en el iframe.
- Los textos visibles y accesibles se traducen con i18n (`locale`/`messages`).

## 3. Foco y contraste

- `:focus-visible` con outline `2px solid #0f766e` en botones, inputs, selects, textareas, viewport y separador de columnas.
- El foco del modal no sale del diálogo; al cerrar vuelve al elemento que lo abrió.
- La demo usa colores con contraste suficiente (se corrigieron `.demo-status` y el foco del panel `#json` tras la auditoría).

## 4. Auditoría axe

- `axe-core` es devDependency de `apps/demo`.
- El e2e `F7-C: navegación por teclado, buscar/reemplazar y auditoría axe` inyecta `axe.min.js` y ejecuta las reglas `wcag2a`/`wcag2aa` sobre la página de la demo.
- Criterio: **0 violaciones `critical` o `serious`**. La auditoría se ejecuta en `pnpm e2e`.
- Para auditar una integración propia: añade `axe-core` y ejecuta `axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } })` en tu app.

## 5. Límites conocidos

- El DnD por teclado salta entre zonas por dirección; no ordena con precisión dentro de listas muy largas.
- Los anuncios `aria-live` cubren selección/estado; no todos los cambios de documento tienen anuncio.
- `axe` se ejecuta solo sobre la demo; cada integración debe repetir la auditoría con sus estilos.
- No hay atajos para abrir ajustes/biblioteca/plantillas ni un `skip link` propio.
- El grid anidado no existe por diseño (modelo plano); ver ADR-0013.
