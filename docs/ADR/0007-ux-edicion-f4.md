# ADR-0007 — UX de edición (F4): toolbar, biblioteca, ajustes, resizer, preview, atajos y drag & drop

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Ditto (técnica), Braulio (aprobación de F4)

## Contexto

La capa React de F3 ya permite renderizar, seleccionar y editar texto/títulos, pero la experiencia de edición seguía lejos de la referencia: faltaban acciones contextuales, biblioteca de bloques, panel de ajustes, drag & drop, resizer de columnas, preview por dispositivo y atajos de teclado. Además, el e2e real con navegador estaba pendiente.

Se quería mantener una regla de F2/F3: **no duplicar el renderizado** de bloques incorporados; `DomEditor` sigue siendo el dueño del DOM y React aporta la capa de interacción.

## Decisión

### 1. Overlay de UI sobre el viewport del editor

La UX vive en `packages/react` como una capa absoluta `.ccb-react-overlay` dentro del viewport del editor (que también contiene el host de `DomEditor`). La capa tiene `pointer-events: none`; solo los controles (toolbar, paneles, handles de resizer) lo reactivan.

- El DOM de bloques/estructura sigue siendo el HTML canónico de `DomEditor`; la UI no se mete dentro del contenido y no aparece en el export.
- Un `measureOverlay()` lee `getBoundingClientRect()` de secciones/filas/columnas, del nodo seleccionado y de las columnas para calcular:
  - **zonas virtuales de drop** (`zone:kind:id`) para dnd-kit;
  - posición de la **toolbar flotante** (encima o debajo del nodo);
  - posiciones de los **resizers** en cada frontera entre columnas.
- Se recalcula tras cambios de documento (`snapshot.revision`), selección, `editable`, `preview`, y con `ResizeObserver`/`resize` de ventana. Las zonas se comparan antes de actualizar estado para evitar bucles.

### 2. Toolbar contextual

Se muestra al seleccionar cualquier nodo (bloque, columna, fila o sección) en modo edición:

- asa de arrastre (`DragHandle`, dnd-kit) para mover el nodo seleccionado;
- etiqueta del tipo (`bloque`, `columna`, `fila`, `sección`);
- **Mover arriba / Mover abajo** (comandos de move dentro de su contenedor; deshabilitados en extremos);
- **Duplicar** (solo bloques; usa `Editor.createId()` y `block/duplicate`, selecciona la copia);
- **Eliminar** (bloques, columnas con >1 columna, filas, secciones; deshabilitado cuando no aplica);
- **Ajustes del bloque** (solo bloques; abre/cierra el panel de ajustes).

### 3. Biblioteca de bloques

- Botón persistente `＋ Bloque` en la esquina superior izquierda del viewport.
- Panel con las definiciones del registro que sean incorporadas o tengan componente en `components` (los tipos custom sin componente no se ofrecen).
- **Clic** inserta al final de la columna destino (según selección: bloque/columna/fila/sección; si no hay, primera columna del documento) y selecciona el bloque nuevo.
- **Arrastrar** un ítem (`useDraggable`, `kind: 'library-block'`) permite soltarlo en una columna en un índice calculado por la posición del puntero.
- Si el documento no tiene columnas se muestra aviso; no se inventan secciones desde la biblioteca.

### 4. Panel de ajustes por bloque

- Formulario por tipo (heading, image, button, divider, spacer, html); texto indica que se edita en el lienzo; bloques custom muestran nota genérica.
- Cada cambio despacha `block/update` (merge superficial validado) y se refleja al instante en el lienzo y el JSON.
- Campos: texto/nivel/alineación; URL/alt/pie/enlace/alineación; etiqueta/enlace/variante/alineación/nueva pestaña; estilo/color; altura numérica limitada 0–500; HTML con aviso de saneado.
- El panel se cierra al cerrar, al cambiar `editable` a `false`, al eliminar el bloque o al seleccionar un nodo que no es bloque.

### 5. Drag & drop con `@dnd-kit/core` 6.3.1

No se usa `SortableContext`/DOM React por bloque: los nodos son DOM de `DomEditor`, no elementos React. En su lugar:

- `DndContext` con `PointerSensor` (distancia 4 px) y `DragOverlay` con etiqueta.
- **Arrastrables**: asa de la toolbar (nodo seleccionado: bloque/columna/fila/sección) e ítems de la biblioteca.
- **Droppables virtuales**: `DropZone` (`useDroppable`) son divs posicionados sobre secciones, filas, columnas y la raíz; datos `{ zoneKind, zoneId }`.
- **Detección de colisiones**: `pointerWithin` filtrado por el tipo de zona que corresponde al origen (`block`/`library-block`→`column`; `column`→`row`; `row`→`section`; `section`→`root`).
- **Cálculo de índice**: al soltar se leen los rects de los hermanos (excluyendo el nodo arrastrado en su mismo contenedor), se aplica `computeDropIndex` por centros X/Y y se despacha el comando de move/insert correspondiente. Si el resultado es el mismo índice en el mismo contenedor, no se despacha nada (evita historial basura).
- `applyDropToEditor` se extrajo a `src/drop.ts` (sin dependencias de React) para probarlo directamente en jsdom; la UI solo le pasa host, editor, datos y puntero.
- Errores de comando (p. ej. `ROW_CAPACITY` al mover una columna a una fila llena) se capturan y el drop se ignora.

### 6. Resizer de columnas

- Handles visuales en cada frontera entre columnas de filas con ≥ 2 columnas.
- `pointerdown` captura `clientX`, columnas DOM y estilos `flex` originales. Durante `pointermove` se calcula `pixelsToGridDelta(dx, rowWidth)` y `resizeAdjacentSpans(current, next, delta)` (mantiene la suma y mínimo 1 por columna) y se **previsualiza** cambiando `style.flex` directamente en el DOM.
- En `pointerup` se restauran estilos y se despacha un único comando nuevo **`row/set-spans`** con los dos spans resultantes. Así el historial guarda un paso por arrastre, no uno por píxel.
- El comando `row/set-spans` valida ids, enteros 1..12, duplicados, pertenencia a la fila y suma ≤ 12; está cubierto en core.

### 7. Preview desktop / tablet / mobile

- Nueva prop `preview?: 'desktop' | 'tablet' | 'mobile'` (defecto `desktop`).
- Clases de viewport: `ccb-react-viewport--tablet` (`max-width: 768px`) y `--mobile` (`max-width: 390px`), centradas.
- Como las `@media` queries miran la ventana y no el contenedor, el modo móvil añade reglas por clase que fuerzan el apilado de `.ccb-row--stack` dentro del viewport (columnas al 100 %).
- La demo añade botones Escritorio/Tableta/Móvil en la topbar.

### 8. Atajos de teclado

Listener en `window` cuando `editable`:

- Se ignoran eventos cuyo target sea `input`, `textarea`, `select` o `contenteditable` (dentro del texto manda el comportamiento nativo y `DomEditor`).
- `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z` / `Ctrl/Cmd+Y`: undo/redo del `Editor`.
- `Ctrl/Cmd+D`: duplica el bloque seleccionado (si aplica) y selecciona la copia.
- `Delete` / `Backspace`: elimina el nodo seleccionado si `canDelete`.
- `Escape`: cierra biblioteca, si no ajustes, si no limpia la selección. (Dentro de un editable, `DomEditor` ya usa Escape para confirmar/blur.)

### 9. Estilos y demo

- Nuevo `REACT_UI_CSS` (toolbar, paneles, drop zones, resizer, preview, drag preview) y `CONTENT_BUILDER_CSS = EDITOR_CSS + REACT_UI_CSS`; se inyecta en el mismo `<style data-ccb-styles="editor">` con `injectStyles`.
- `apps/demo` pasa a ser demo F4: topbar con Deshacer/Rehacer/**Exportar HTML**/preview/Escritorio-Tableta-Móvil/Modo edición; sin botones propios de añadir bloque (ahora manda la biblioteca del componente). Exporta HTML standalone pasando `registry` y `defaultSanitizeHtml`.
- `.demo-canvas` pasa a `overflow: visible` y el host recorta su radio para que la toolbar pueda sobresalir sin recortarse.

### 10. Cambios en `core`

- Comando `row/set-spans` (batch atómico de anchos de columnas de una fila) con validaciones y tests.
- `Editor.createId()` público (delegado a la fábrica de IDs) para duplicar desde la UI.

### 11. Pruebas

- **Core**: 71 tests (2 nuevos de `row/set-spans` y aserción de `createId`).
- **React**: 57 tests en jsdom, 7 archivos:
  - `helpers.test.ts` (8): selección/acciones, geometría, resizer, puntos de evento.
  - `drop.test.tsx` (9): drops de bloque/biblioteca/columna/fila/sección, no-ops, capacidad, orígenes inválidos, `zoneKindForDrag`.
  - `editor-ui.test.tsx` (13): toolbar (mover/duplicar/eliminar por tipo, última columna), biblioteca, ajustes por tipo, cierre de panel, atajos, foco en input, preview y resizer real con rects simulados.
  - `settings-panel.test.tsx` (3): valores por defecto con props incompletas y notas.
  - Más los 22 tests de F3 (componente/hooks/custom).
- **E2E Playwright 1.66.1** (`dev/playwright.config.ts`, `apps/demo/e2e/demo.spec.ts`, Chromium):
  1. carga, edición de texto con commit, biblioteca (clic), undo/redo;
  2. toolbar (duplicar/eliminar), panel de ajustes, preview móvil (apilado), exportación HTML descargada y comprobada;
  3. drag & drop real de un bloque de una columna a otra y arrastre del resizer con cambio de spans (suma 12).
- `pnpm e2e` arranca Vite con `webServer` en `127.0.0.1:4173` y reutiliza servidor si existe. En esta máquina se descargó Chromium/headless shell v1260 para Playwright 1.66.1 (la caché previa era de otra versión).

## Alternativas consideradas

1. **`useSortable`/`SortableContext` de dnd-kit**: exige que cada ítem sea un componente React con su nodo; aquí los nodos son DOM imperativo de `DomEditor`. Se optó por handles arrastrables + drop zones virtuales.
2. **HTML5 drag & drop nativo**: menos control de sensores, touch y overlay; dnd-kit da consistencia y `DragOverlay`.
3. **Renderizador React completo**: sigue pospuesto; duplicaría marcado y reconciliación.
4. **Toolbar dentro del HTML exportado**: contaminaría el export y la reconciliación; el overlay separado mantiene el HTML canónico limpio.
5. **Resizer despachando en cada `pointermove`**: llenaría el historial y provocaría reconciliaciones por frame; se previsualiza en DOM y se confirma en un comando batch al soltar.
6. **Preview con `transform: scale()`**: no cambia el layout real ni prueba el responsive; se usa ancho real simulado + reglas de apilado por clase.
7. **Mover comandos de selección al `Editor`**: evita acoplar la selección al motor todavía; la UI mantiene selección local. Se reevaluará si F5/F7 lo requiere.

## Consecuencias

- **Positivas:** experiencia de edición completa y demostrable; acciones contextuales para todos los nodos; biblioteca con clic y arrastre; ajustes por bloque; resizer con un solo paso de historial; preview real; atajos; e2e real en Chromium; sin tocar la pureza de `core`/`dom` (solo un comando nuevo).
- **Negativas / límites:**
  - El drag & drop es solo con puntero (`PointerSensor`); teclado/accesibilidad de arrastre queda para F7.
  - Las zonas virtuales y posiciones dependen de medir el DOM; hay que recalcular ante cambios de layout (ResizeObserver/resize/documento) y no cubren scroll interno de contenedores ajenos.
  - El resizer no muestra valores numéricos ni permite teclado; el mínimo por columna es 1.
  - El panel de ajustes no tiene formulario para bloques custom (solo nota); cada componente gestiona sus props.
  - La biblioteca no tiene búsqueda ni categorías colapsables todavía (F5).
  - Preview aproxima anchos (768/390) y apilado; no sustituye un dispositivo real.
  - El e2e solo se ejecuta en Chromium y no está en CI todavía (F8).
  - El bundle de la demo crece (~461 KB sin gzip / ~142 KB gzip) con React + DOMPurify + dnd-kit.
- **Revisión:** F5 (biblioteca/snippets, arrastre de más bloques), F7 (accesibilidad/atajos completos) y F8 (CI/e2e/bundle).
