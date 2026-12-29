# ADR-0006 — Capa React, valor controlado y bloques custom

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Ditto (técnica), Braulio (aprobación de F3)

## Contexto

F3 debía convertir el motor y el renderizador DOM en un componente React reutilizable:

- Paquete **`@conexys/content-builder`** con React ≥ 19.
- `<ContentBuilder value onChange />` controlado, hooks y estado predecible.
- Bloques custom como **componentes React**.
- DOMPurify por defecto, tema por variables CSS y estilos listos para usar.
- Sin duplicar el renderizador DOM de F2 ni romper la pureza de `core`.

El paquete aún no se publica en npm (F8), así que en F3 es un paquete privado del monorepo.

## Decisión

### Paquete y API

- `dev/packages/react` → nombre **`@conexys/content-builder`**, `private: true` hasta F8.
- `peerDependencies`: `react >=19.0.0`, `react-dom >=19.0.0`. En desarrollo se usan React/React DOM 19.3.1.
- Dependencias: `core`, `dom`, `schema` (workspace) y **`dompurify` 3.5.2** como runtime del paquete React.
- El entry re-exporta, además de la API React, utilidades habituales de `core`/`schema` (Editor, factories, `find*`, `defineBlock`, `createBlockRegistry`, `builtinBlocks`, tipos `Document`, `Block`, etc.) para que el consumidor tenga una sola importación.
- Exports principales:
  - `ContentBuilder` + tipos `ContentBuilderProps`, `ContentBuilderHandle`, `BlockComponentProps`, `BlockComponent`.
  - Hooks `useContentBuilder`, `useEditorState`, `useEditorSnapshot`.
  - `defaultSanitizeHtml`, `EDITOR_CSS`, `EDITOR_ONLY_CSS`, `DomSelection` y re-exportes de core/schema.

### Render: `DomEditor` como motor imperativo

El componente React **no implementa un segundo renderizador**. `ContentBuilder`:

1. Crea un `Editor` una sola vez por instancia (con `value ?? defaultValue ?? createDocument`).
2. En un `useLayoutEffect` monta `DomEditor` en un `div` host y se suscribe a sus eventos.
3. En el cleanup desmonta `DomEditor` y sus suscripciones.
4. Refleja `editable` con `DomEditor.setMode('edit' | 'view')`.
5. Refleja `theme` con `DomEditor.setTheme(...)`; el tema se aplica inline al `.ccb-document` para no afectar a otras instancias.
6. Aplica `className`/`style` en el wrapper externo `.ccb-react-root`.

Ventajas: reutiliza reconciliación, edición inline, selección, sanitización y CSS de F2 con paridad total con el export.

### Valor controlado

- `value` es el documento controlado; `defaultValue` solo se usa al montar si no hay `value`.
- Cambios internos (edición, comandos, undo/redo):
  1. `DomEditor` reconcilia el DOM.
  2. Se actualiza `lastExternalValueRef` con el documento emitido.
  3. Se llama `onChange(document, event)` (con `source`, `revision`, `canUndo`, `canRedo`).
  4. El padre actualiza `value`; si es el mismo documento emitido, no se re-sincroniza.
- Cambios **externos** de `value` (referencia distinta a `editor.document` y al último documento emitido):
  - se despacha `editor.replaceDocument(value)` con `onChange` **suprimido**;
  - esto añade un paso de historial (permite deshacer hacia el estado anterior);
  - si el padre clona el documento en cada render, se interpretará como cambio externo; el contrato es mantener la identidad (`event.document` o el mismo objeto).
- No se añadió todavía un `Editor.reset()` sin historial; se valorará si F4 lo necesita.

### Hooks

- `useEditorSnapshot(editor)` y `useEditorState(editor)` (alias): `useSyncExternalStore` sobre `editor.subscribe` / `editor.getSnapshot`. Snapshot estable entre cambios.
- `useContentBuilder(options)` es un hook *headless*: crea un `Editor` estable (`useState` inicializador), se suscribe con `useEditorSnapshot` y devuelve `{ editor, snapshot, document, revision, canUndo, canRedo, dispatch, undo, redo, replaceDocument, createBlock, insertBlock }`.

### Bloques custom React

API:

```tsx
<ContentBuilder
  value={doc}
  onChange={setDoc}
  registry={registry}              // incluye la definición del bloque
  components={{ notice: Notice }}  // componente React por type
/>
```

- El renderizador HTML de `dom` no sabe pintar componentes React. Para cada tipo en `components`, `ContentBuilder` registra un **renderer HTML placeholder**:
  `<div class="ccb-block ccb-block--type" data-ccb-id data-ccb-type><span data-ccb-react-root="id"></span></div>`.
- `DomEditor` recibe `opaqueBlockTypes` con esos tipos: reconcilia atributos pero **no** sincroniza su `innerHTML` (evita pisar el árbol de React).
- Un `useLayoutEffect` localiza los placeholders por `data-ccb-react-root` y crea **portales** de React hacia ellos, con `key = block.id`.
- El componente recibe `{ block, updateProps, selected, editable }`.
  - `updateProps(patch)` despacha `block/update` (merge superficial, validado por el registro).
  - `selected` refleja la selección actual del `DomEditor`.
  - `editable` refleja el modo.
- Cada bloque va dentro de un `BlockErrorBoundary` con fallback `.ccb-react-block-error`; un componente que lanza no rompe el resto del documento.
- El estado local del componente se conserva al reconciliar otros bloques (mismo portal y misma key).
- **Limitación deliberada:** `registry` y las claves de `components` se fijan al montar. Cambiarlos en caliente exigiría remontar; se documenta y se revisará en F5/F7 (API de plugins).

### Saneado

- `defaultSanitizeHtml`: DOMPurify con `USE_PROFILES: { html: true }` cuando hay `window`; sin DOM (SSR puro) escapa el HTML.
- `ContentBuilder` pasa siempre un saneador a `DomEditor` (el prop `sanitizeHtml` o el de defecto), por lo que el modo edición siempre cumple la regla de seguridad.
- SSR: el componente renderiza el wrapper vacío y monta en cliente (`useLayoutEffect`); no hay `dangerouslySetInnerHTML` en React para bloques incorporados.

### Estilos

- `injectStyles` (por defecto `true`) inyecta `EDITOR_CSS` una vez en `<head>` con `data-ccb-styles="editor"`; el componente funciona sin configuración.
- El tema se aplica por variables CSS inline en `.ccb-document` vía `DomEditor`.
- En F8 se decidirá si se mantiene la inyección o se distribuye además una hoja CSS empaquetada.

### Cambios en `packages/dom` para F3

- `DomEditorOptions.theme` y `DomEditor.setTheme(theme?)`: variables CSS aplicadas al root; se reaplican tras cada reconciliación (el `style` del root se sincroniza con el HTML) y se eliminan al quitar el tema. Se validan claves `--*` y se rechazan valores con `;{}<>`.
- `DomEditorOptions.opaqueBlockTypes`: los tipos indicados no sincronizan `innerHTML`.
- Tests nuevos en `dom` (42 en total).

### Demo

- `apps/demo` pasa a Vite + React (`@vitejs/plugin-react` 6.4.0), usando `<ContentBuilder />`.
- El documento de ejemplo añade un bloque custom **`notice`** con componente React (`NoticeBlock`) y botón que cambia el tono con `updateProps`.
- Se mantienen JSON en vivo, deshacer/rehacer (vía ref handle), añadir párrafo/título y modo presentación. `host: true` para acceso desde la red local.

### Tests

- 22 tests React en jsdom (3 archivos): render/props/tema/estilos, valor controlado, edición, undo/redo por handle, sincronización externa, selección, saneado por defecto y custom, hooks, bloques custom, estado local, error boundary y `editable=false`.
- Cobertura React: 94,6 % statements, 86,4 % ramas, 97,6 % funciones, 98,4 % líneas.
- E2E con navegador real/Playwright se mantiene para F4/F8 (los tests de F3 son integración en jsdom).

## Alternativas consideradas

1. **Renderizador React propio** (árbol JSX para secciones/filas/columnas/bloques): más idiomático para custom blocks, pero duplica marcado/estilos del export y obliga a reimplementar edición inline, reconciliación y selección; se pospone. Los portales dan componentes React sin duplicar el render.
2. **Bloques custom solo con renderer HTML**: no cumple "bloques custom como componentes React".
3. **Montar un `createRoot` por bloque custom** en lugar de portales: pierde contexto React de la app (temas/providers) y complica el ciclo de vida. Se eligen portales.
4. **Renderizar HTML con `dangerouslySetInnerHTML` en React**: repetiría el problema de sincronización/edición y sanitización; el DOM sigue siendo gestionado por `DomEditor`.
5. **Inyectar estilos con CSS import obligatorio**: peor DX en F3; se inyecta `EDITOR_CSS` por defecto y `injectStyles={false}` permite gestionarlo.
6. **Tema global en CSS**: afectaría a múltiples editores; se aplica por instancia en `.ccb-document`.

## Consecuencias

- **Positivas:** una sola implementación del marcado; componente controlado predecible; hooks simples; custom blocks con React real, error boundary y estado local; DOMPurify por defecto; demo React que ejercita todo; paquete con exports de conveniencia.
- **Negativas / límites:**
  - El wrapper imperativo implica que el DOM interno no lo posee React; no se debe manipular a mano fuera de `DomEditor`.
  - `registry`/`components` fijos al montar; cambios requieren remontar.
  - Cambios externos de `value` se registran como paso de historial; no hay reset sin historial.
  - El padre debe respetar la identidad del documento en modo controlado.
  - SSR solo renderiza el wrapper vacío (el editor es cliente).
  - Aún sin e2e de navegador real; sin npm; la hoja CSS se inyecta en runtime.
- **Revisión:** F4 (selección/herramientas, rendimiento), F5/F7 (API de plugins, registro dinámico), F8 (empaquetado, CSS y tamaño de bundle).
