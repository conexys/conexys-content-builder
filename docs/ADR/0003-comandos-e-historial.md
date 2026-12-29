# ADR-0003 — Comandos, inmutabilidad e historial

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Ditto (técnica), Braulio (requisitos)

## Contexto

El motor debe permitir editar el árbol del documento de forma segura y predecible, con undo/redo y eventos para la UI, sin depender de DOM ni React. La UX futura (drag & drop, resizer, edición inline) lanzará muchas operaciones pequeñas y necesitará una base fiable.

## Decisión

### Comandos como datos puros

`applyCommand(document, command, { registry }) → Document`

- **Comandos planos serializables** (unión discriminada por `type`):
  `document/replace`, `section/insert|remove|move|update`, `row/insert|remove|move|update`, `column/insert|remove|move|update`, `block/insert|remove|move|duplicate|update`.
- **Inmutabilidad**: se devuelve un documento nuevo; el original no se muta. Se comparte estructura no afectada y se recrean solo las ramas tocadas. Los nodos que entran se validan y se insertan desde la salida de Zod (objetos nuevos).
- **Validación selectiva**: no se valida el documento completo en cada comando (coste innecesario), pero cada comando protege sus invariantes:
  - IDs nuevos únicos y con formato;
  - props de bloque contra el registro;
  - `span` 1..12 y suma de fila ≤ 12;
  - no borrar la última columna de una fila (`LAST_COLUMN`);
  - límites de nodos;
  - índices en rango;
  - referencias existentes.
- **`document/replace`** sí valida el documento completo (`validateDocument`).
- **Errores tipados**: `CommandError` con código `NOT_FOUND | INVALID_INDEX | INVALID_VALUE | ROW_CAPACITY | LAST_COLUMN | LIMIT`. Mensaje en español, código estable para la UI.
- **Índices de movimiento**: `toIndex` es el **índice final** en el contenedor destino tras sacar el nodo de su origen. Ejemplo: en `[A, B, C]`, `move(A, toIndex=2)` → `[B, C, A]`. Si el origen y el destino son el mismo contenedor, el índice se interpreta sobre la lista ya sin el nodo.
- **Mover** entre contenedores (fila→sección, columna→fila, bloque→columna) comprueba capacidad del destino (`ROW_CAPACITY`).
- **Duplicar** exige `newId` explícito en el comando (determinismo y facilidad de test); `Editor` u operaciones de más alto nivel podrán generarlo.
- **No-op**: comandos como mover al mismo índice o `block/update` sin props ni meta devuelven **la misma referencia** de documento. El Editor lo detecta y no ensucia el historial ni emite eventos.

### Editor

`Editor(documentoInicial?, { registry?, historyLimit?, idFactory? })`

- Mantiene `document`, `past[]`, `future[]`, `revision`, listeners.
- `dispatch(command)`:
  1. Hace `applyCommand`; si devuelve la misma referencia, termina sin cambios.
  2. Empuja el documento anterior a `past`, limpia `future` y actualiza `document`.
  3. Incrementa `revision` (reloj monótono de cambios), recalcula el snapshot y emite.
- `undo()` / `redo()` mueven snapshots y emiten con `source: 'undo' | 'redo'` y `command: undefined`.
- **Historial acotado** (`historyLimit`, defecto 100, 0 lo desactiva); se descarta el más antiguo al llenar.
- **Eventos**: `EditorChangeEvent = { document, previousDocument, command?, source, canUndo, canRedo, revision }`. `subscribe(listener)` devuelve la función de baja; se notifica a todos los listeners.
- **`getSnapshot()`** devuelve un objeto estable (`document`, `canUndo`, `canRedo`, `revision`) que solo cambia cuando cambia el estado. Es la base para `useSyncExternalStore` en F3.
- **Inyección**: `registry` (bloques custom), `idFactory` (tests deterministas), `historyLimit`.
- Atajos del Editor: `replaceDocument`, `createBlock`, `insertBlock`.

### Por qué snapshots y no parches

- El documento es pequeño/mediano (página HTML) y su árbol es compartido estructuralmente; guardar referencias a documentos es barato frente a construir y mantener parches inversos.
- Reduce el riesgo de bugs de undo/redo (un comando mal invertido corrompe el estado).
- El comportamiento "reemplaza el futuro al despachar" es trivial de razonar.

## Alternativas consideradas

- **Immer / librería de parches**: añade dependencia y tamaño; el core debe ser ligero. No se descarta si el rendimiento lo exige.
- **Pila de comandos inversos** (cada comando devuelve su inverso): más eficiente en memoria, más complejo y propenso a errores; pospuesto.
- **Historial basado en el DOM** (`document.execCommand`/MutationObserver): acopla el motor al DOM y rompe el modo sin UI/SSR. Descartado.
- **Validación completa del documento en cada comando**: descartada por coste; se aplica en fronteras (`document/replace`, load, export). Los comandos validan sus propias invariantes.
- **`toIndex` como índice en la lista original**: más confuso al mover entre contenedores; se elige índice final.

## Consecuencias

- **Positivas:** motor puro y testeable; comandos serializables; undo/redo fiable; base lista para React (`getSnapshot`/`subscribe`); errores clasificados para la UI.
- **Negativas / a vigilar:**
  - La memoria del historial crece con el tamaño del documento × pasos (hasta 100). Con páginas muy grandes habrá que medir; posible ajustar límite o pasar a parches en F4/F8.
  - Sin validación completa por comando, un bug de comando puede crear un documento estructuralmente inválido; los tests por comando y `validateDocument` en export/replace son la red de seguridad. La UI de F4 debería poder validar el documento en modo desarrollo.
  - No hay `selection` en el snapshot todavía; F4 la añadirá como campo del estado (`selection?: NodeRef`) sin romper la API de suscripción (se ampliará el tipo del evento en ese momento).
  - `block/duplicate` requiere `newId`; la UI/Editor deberá generarlo con `Editor.createBlock` o un método `duplicateBlock` (no existe aún; añadir en F4).
- **Revisión:** F4 (selección/drag) y F8 (rendimiento/tamaño).

## Adenda F4 (29-12-2026)

- Nuevo comando **`row/set-spans`**: `{ type, rowId, spans: [{ columnId, span }] }`. Actualiza uno o varios anchos de columna de una fila en un solo paso atómico, validando spans 1..12, columnas pertenecientes a la fila, sin duplicados y suma ≤ 12 (`NOT_FOUND` / `INVALID_VALUE` / `ROW_CAPACITY`). Lo usa el resizer para registrar un único paso de historial por arrastre.
- `Editor.createId()` público: delega en la fábrica de IDs del editor; lo usa la UI para duplicar bloques con `Editor.createId()` + `block/duplicate`.
- Tests de core ampliados a 71 (incluye 2 de `row/set-spans` y la aserción de `createId`). Cobertura: 96,8 % statements, 94,1 % ramas.
