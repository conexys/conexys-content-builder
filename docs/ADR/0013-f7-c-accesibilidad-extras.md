# ADR-0013 — F7-C: accesibilidad completa, pegado limpio, SVG, embed y búsqueda

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Ditto (técnica), Braulio (plan F7 por fases)

## Contexto

F7-C era la última fase de F7: completar accesibilidad (teclado, ARIA, foco, contraste y auditoría axe) y cerrar extras de contenido (pegado HTML limpio, picker de SVG subido, bloque `embed`, grid controlado, búsqueda/reemplazo y modo lectura documentado). F7-A y F7-B ya estaban cerradas.

## Decisión

### 1. Teclado y accesibilidad

- **DnD por teclado**: se añade `KeyboardSensor` al `DndContext` con un `keyboardCoordinateGetter` propio (`packages/react/src/dnd.tsx`) que salta al centro de la zona de drop más cercana en la dirección de la flecha. `collisionDetection` usa `pointerWithin` y, si no hay puntero (teclado), `closestCenter` filtrado por `zoneKind`.
- **Navegación**: `keyboardSelection(document, selection, key)` (helpers puros) mueve la selección:
  - `↑/↓` entre hermanos (secciones, filas, columnas o bloques);
  - `→` al primer hijo (sección→fila→columna→bloque);
  - `←` al padre (bloque→columna→fila→sección).
  - El viewport es focusable (`tabIndex=0`, `aria-label` traducido) y las flechas solo se capturan sin modificadores y fuera de inputs/contenteditable.
- **Anuncios**: región `aria-live="polite"` (`.ccb-sr-only`) que anuncia la selección (`Seleccionado: bloque text`, `Selección limpia`); se actualiza al cambiar selección.
- **Foco visible**: `:focus-visible` con outline teal en botones, inputs, viewport y nodos editables. Se mantiene el focus trap y la restauración de foco de F7-A.
- **Auditoría axe**: `axe-core` se añade como devDependency de la demo; el e2e inyecta `axe.min.js` y ejecuta las reglas `wcag2a`/`wcag2aa`, exigiendo **0 violaciones critical/serious**. Se corrigieron dos hallazgos reales de la demo: contraste de `.demo-status` en topbar/panel oscuro y `#json` scrollable sin foco (`tabIndex=0` + `aria-label`).

### 2. Pegado de HTML limpio

- `DomEditor.#onPaste` lee `text/html` y `text/plain`:
  - en bloques `text`, si hay HTML lo sanea con el `sanitizeHtml` configurado (DOMPurify) y lo inserta con un `Range` (`insertHtmlAtSelection`), conservando el formato permitido y eliminando `script`/manejadores;
  - en `heading` pega siempre texto plano (extrae `textContent` si solo hay HTML);
  - si el saneado queda vacío o no hay HTML, usa `text/plain` como hasta ahora.
- Tests de DOM: formato conservado, XSS eliminado, títulos sin etiquetas, pegado vacío/fuera sin cambios.

### 3. Icono SVG subido

- `iconPropsSchema` añade `src?: string` (≤2048) opcional. Si está presente y es segura (`sanitizeUrl`), `renderIcon` emite `<img class="ccb-icon ccb-icon--custom">` con el tamaño/color; si es insegura o falta, cae al icono SVG integrado.
- `SettingsPanel` del icono ofrece **SVG personalizado** con `AssetField` (`accept=".svg,image/svg+xml"`), con URL manual, subida y biblioteca; `AssetField` admite `accept` override.
- CSS `.ccb-icon--custom { object-fit: contain; }`.

### 4. Bloque `embed` (20.º bloque incorporado)

- `embedPropsSchema`: `src` (≤2048), `title?`, `aspectRatio?` (`16:9|4:3|1:1|21:9`).
- `renderEmbed`: `<iframe>` con URL saneada (`sanitizeUrl`), `title`, `loading="lazy"`, `allowfullscreen`, `referrerpolicy="no-referrer-when-downgrade"`; sin URL segura se omite el bloque.
- CSS `.ccb-embed` con `aspect-ratio` y iframe absoluto. Ajustes: URL, título (accesibilidad), proporción.
- La biblioteca pasa a **20 bloques** incorporados; el bloque está en categoría avanzada.

### 5. Búsqueda y reemplazo

- `search.ts`: `findDocumentText(document, query)` y `replaceDocumentText(document, query, replacement)` recorren props de bloque (strings, arrays y objetos anidados), **excluyendo** claves técnicas (`src`, `href`, `url`, `action`, `color`, `className`, `id`, `type`, `align`, `variant`, `aspectRatio`, `name`, `style`). El reemplazo es inmutable y en una sola pasada; si no hay cambios devuelve el mismo documento.
- `SearchPanel` (Modal): inputs Buscar/Reemplazar por, contador de coincidencias y bloques, seleccionar bloque, reemplazar todo con mensaje de resultado. Botón **Buscar** en `.ccb-add-actions`.
- El reemplazo despacha `document/replace`, por lo que **Deshacer** revierte todos los cambios en un paso.
- Test: helpers puros, UI (resultado, selección, reemplazo, undo, estados deshabilitados) y e2e.

### 6. Modo lectura y grid controlado

- **Modo lectura**: `editable={false}` ya existe desde F2; se documenta como modo solo lectura (sin overlay, toolbar, biblioteca, atajos ni edición) en `docs/tecnica/accesibilidad.md` y la guía de usuario; no requiere cambios de código.
- **Grid/columnas anidadas controladas**: se mantiene el modelo **plano** `Documento → Sección → Fila → Columna → Bloque`. No se permite anidar filas/columnas dentro de bloques (límite anti-caos del modelo); para rejillas complejas se usan varias secciones/filas/columnas y `cards` para tarjetas. Se documenta la decisión y se difiere un contenedor anidado real a F8+ si el producto lo necesita. Esta es la única casilla de F7-C que no se implementa como feature nueva, y queda explícitamente registrada.

### 7. Documentación y pruebas

- **Tests**: schema 26 (+1 embed/icono), core 88 (+2 render embed/icono), dom 48 (+2 pegado HTML limpio), react 127 (+13 en `f7c.test.tsx`: búsqueda, navegación por teclado, coordinate getter, embed/icono SVG, announcements); total **289**.
- **E2E**: 9 tests; el nuevo F7-C cubre navegación por teclado, buscar/reemplazar y auditoría axe (0 serious/critical).
- **Cobertura**: schema 97,97 % statements / 98,6 % líneas; core 96,68 / 98,34; dom 90,16 / 94,88; react 88,69 / 80,89 ramas / 95,18 funcs / 92,89 líneas. `pnpm check`, `pnpm test:coverage` y `pnpm e2e` verdes.
- **Docs**: ADR-0013, `docs/tecnica/accesibilidad.md`, `docs/pruebas/09-f7c-demo.md`; actualización de CHECKLIST/ROADMAP/PARITY/ARCHITECTURE, docs técnicas, guías y READMEs.

## Alternativas consideradas

- **Solo PointerSensor**: insuficiente para teclado; `KeyboardSensor` + coordinate getter reutiliza las zonas existentes.
- **Anunciar cada cambio de documento**: ruidoso; se anuncia selección y estados de modales/acciones clave.
- **Insertar HTML pegado sin sanear**: XSS; se sanea siempre con el puerto configurado.
- **SVG inline desde string**: riesgo de XSS/estilos; se opta por URL de SVG gestionada por assets y `<img>`.
- **Iframe embed arbitrario sin comprobar URL**: se filtra con `sanitizeUrl`; los embeds complejos siguen disponibles vía bloque `html` saneado.
- **Reemplazo bloque a bloque**: múltiples pasos de historial y estados intermedios; `document/replace` es atómico.
- **Anidar contenedores en el modelo**: rompe comandos, selección, DnD y export; se pospone y se documenta el límite.

## Consecuencias

- **Positivas:** navegación y DnD por teclado, anuncios ARIA, foco visible, auditoría axe limpia, pegado HTML seguro, SVG propio, bloque embed, búsqueda/reemplazo con undo atómico y modo lectura documentado; 289 tests y 9 e2e en verde.
- **Límites:** grid/columnas anidadas reales pospuesto (modelo plano por diseño); `embed` solo acepta URLs seguras y no valida proveedores; búsqueda es literal y sensible a mayúsculas; `KeyboardSensor` mueve el overlay por zonas (no ordena dentro de listas largas con precisión de píxel); `axe` se ejecuta sobre la demo, no sobre cada integración; `#json` y estados de demo son solo del playground.
- **Revisión:** F8 (empaquetado npm, CI con check + e2e + axe, presupuesto de bundle y publicación con OK de Braulio).
