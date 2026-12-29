# Documentación técnica — `@conexys/content-builder` (capa React)

_Paquete · versión 0.1.0 · estado F3 · todavía privado (npm en F8)_

`packages/react` es la capa React del editor. Envuelve el `Editor` de `core` y el `DomEditor` de `dom`; no reimplementa el renderizado de bloques incorporados.

- **Peer dependencies:** `react >= 19.0.0`, `react-dom >= 19.0.0` (probado con 19.3.1).
- **Dependencias:** `core`, `dom`, `schema` (workspace) y `dompurify` 3.5.2.
- Entorno: navegador (usa DOM). Tests en **jsdom** con `react-dom/client` + `act`.
- Decisión de diseño: [ADR-0006](../ADR/0006-capa-react.md).

```text
packages/react/src/
├── ContentBuilder.tsx   # componente controlado, portales de bloques custom, error boundary
├── hooks.ts             # useContentBuilder, useEditorState, useEditorSnapshot
├── sanitize.ts          # defaultSanitizeHtml (DOMPurify; fallback SSR)
└── index.ts             # API pública + re-exportes de core/schema/dom
```

---

## 1. API pública

### 1.1 `ContentBuilder`

```tsx
import { ContentBuilder } from '@conexys/content-builder';
import type { ContentBuilderHandle } from '@conexys/content-builder';

const ref = useRef<ContentBuilderHandle>(null);

<ContentBuilder
  ref={ref}
  value={document}
  onChange={(next, event) => setDocument(next)}
  editable
  theme={{ '--ccb-color-accent': '#0f766e' }}
  className="mi-editor"
  style={{ minHeight: 400 }}
/>;
```

#### Props (`ContentBuilderProps`)

| Prop | Tipo | Defecto | Descripción |
| --- | --- | --- | --- |
| `value` | `Document` | — | Documento controlado. Si cambia por fuera se sincroniza con el editor. |
| `defaultValue` | `Document` | — | Documento inicial si no se usa `value` (no controlado). |
| `onChange` | `(document, event) => void` | — | Se llama en `dispatch`, `undo` y `redo` internos. `event` es `EditorChangeEvent` (`source`, `command`, `revision`, `canUndo`, `canRedo`, `previousDocument`). |
| `editable` | `boolean` | `true` | Modo edición o presentación (`DomEditor.setMode`). |
| `theme` | `Record<string, string>` | — | Variables CSS (`--ccb-*`) aplicadas inline a `.ccb-document`. |
| `className` | `string` | — | Se añade al wrapper externo `.ccb-react-root`. |
| `style` | `CSSProperties` | — | Estilo del wrapper externo. |
| `registry` | `BlockRegistry` | `defaultBlockRegistry` | Registro de bloques; debe incluir los tipos custom usados. Se fija al montar. |
| `components` | `Record<string, BlockComponent>` | — | Componentes React por tipo de bloque custom. Se fijan al montar. |
| `sanitizeHtml` | `(html: string) => string` | `defaultSanitizeHtml` | Saneador de HTML (texto enriquecido y bloque `html`). |
| `onSelect` | `(selection: DomSelection \| null) => void` | — | Cambios de selección del `DomEditor`. |
| `onEditorReady` | `(editor: Editor, domEditor: DomEditor) => void` | — | Se llama al montar el adaptador DOM (útil para integraciones imperativas). |
| `injectStyles` | `boolean` | `true` | Inyecta `EDITOR_CSS` una vez en `<head>` con `data-ccb-styles="editor"`. |

Si no se pasa `value` ni `defaultValue`, el editor crea un documento vacío (una sección con fila y columna).

#### Handle imperativo (`ContentBuilderHandle`)

```ts
interface ContentBuilderHandle {
  editor: Editor | null;
  domEditor: DomEditor | null;
  getSelection(): DomSelection | null;
  select(selection: DomSelection | null): void;
}
```

- `editor` está disponible tras el montaje y permite `dispatch`, `undo`, `redo`, `insertBlock`, etc.
- `domEditor` expone la API de F2 (`setMode`, `refresh`, `setTheme`, …).
- `select()` solo aplica en modo edición y con un ID existente.

### 1.2 DOM generado

```html
<div class="ccb-react-root [className]" style="[style]" data-ccb-react-container="">
  <div class="ccb-react-host">
    <!-- Contenido de DomEditor: .ccb-document … -->
  </div>
  <!-- portales React de bloques custom (no se ven en el HTML estático) -->
</div>
```

- El wrapper externo es estable durante toda la vida del componente; `DomEditor` maneja el host.
- El tema se aplica al `.ccb-document` (no al wrapper) para no afectar a otras instancias.

---

## 2. Valor controlado y ciclo de vida

### 2.1 Montaje

- El `Editor` se crea una vez con `useState(() => new Editor(value ?? defaultValue ?? createDocument(...), { registry }))`.
- `DomEditor` se monta en un `useLayoutEffect` con:
  - `mode: editable ? 'edit' : 'view'`;
  - `sanitizeHtml` (prop o `defaultSanitizeHtml`);
  - `renderers` para bloques custom (placeholders);
  - `opaqueBlockTypes` con los tipos de `components`;
  - `theme`.
- En el cleanup se destruye `DomEditor` y se quitan suscripciones.

### 2.2 Cambios internos

1. Un comando o la edición inline cambia el documento en el `Editor`.
2. `DomEditor` reconcilia el DOM.
3. `ContentBuilder` actualiza `lastExternalValueRef` y llama `onChange(document, event)`.
4. El padre actualiza `value`; si es el mismo objeto emitido, no se hace nada.

### 2.3 Cambios externos de `value`

Si `value` cambia a una referencia distinta de `editor.document` y de la última emitida:

```ts
syncingExternalRef.current = true;
try {
  editor.replaceDocument(value);
} finally {
  syncingExternalRef.current = false;
}
```

- Se valida/migra el documento en `document/replace`.
- **No** se dispara `onChange` por este cambio.
- Se añade un paso de historial (se puede deshacer al estado anterior).
- El contrato controlado asume **identidad estable**: si el padre clona el documento en cada render (`JSON.parse(JSON.stringify(...))`), se tratará como un cambio externo en cada render. Usa el objeto de `event.document` o el mismo estado.

### 2.4 `editable`, `theme` y estilos

- `editable` se sincroniza con un `useEffect` llamando `DomEditor.setMode`.
- `theme` se sincroniza con `DomEditor.setTheme(theme)`; quitar la prop elimina las variables aplicadas.
- `injectStyles` inyecta `EDITOR_CSS` (`BASE_CSS` + reglas de edición) una sola vez; no se elimina al desmontar (puede haber más instancias).
- `style`/`className` afectan solo al wrapper externo.

---

## 3. Hooks

### 3.1 `useEditorSnapshot` / `useEditorState`

```ts
const snapshot = useEditorSnapshot(editor); // o useEditorState(editor)
```

- `useSyncExternalStore` sobre `editor.subscribe` y `editor.getSnapshot`.
- Devuelve `{ document, canUndo, canRedo, revision }`; la referencia es estable entre cambios.
- `useEditorState` es un alias descriptivo.

### 3.2 `useContentBuilder`

Hook *headless* para usar el editor sin `<ContentBuilder />`:

```tsx
function MyToolbar() {
  const editor = useContentBuilder({ initialDocument });
  return (
    <div>
      <button disabled={!editor.canUndo} onClick={editor.undo}>Deshacer</button>
      <span>{editor.revision}</span>
    </div>
  );
}
```

Opciones: `initialDocument`, `registry`, `historyLimit`, `idFactory` (se leen al crear el `Editor`; no se recrea si cambian).

Devuelve:

| Campo | Descripción |
| --- | --- |
| `editor` | Instancia `Editor` creada y estable. |
| `snapshot` | `EditorSnapshot` actual. |
| `document`, `revision`, `canUndo`, `canRedo` | Atajos del snapshot. |
| `dispatch`, `undo`, `redo`, `replaceDocument`, `createBlock`, `insertBlock` | Acciones ligadas al editor. |

---

## 4. Saneado

- `defaultSanitizeHtml(html)`:
  - con `window`: `DOMPurify.sanitize(html, { USE_PROFILES: { html: true } })`;
  - sin `window` (SSR puro): `escapeHtml(html)`.
- `ContentBuilder` siempre pasa un saneador a `DomEditor`, por lo que abrir el modo edición nunca falla por falta de saneado.
- `sanitizeHtml` se puede sustituir por otro puerto; se llama al renderizar y al confirmar edición de texto.
- SSR: el componente no renderiza el contenido en servidor (solo el wrapper vacío) y monta el editor en cliente con `useLayoutEffect`. No usa `dangerouslySetInnerHTML`.

---

## 5. Bloques custom React

### 5.1 Definición

```tsx
import { z } from 'zod';
import {
  ContentBuilder,
  builtinBlocks,
  createBlockRegistry,
  defineBlock,
} from '@conexys/content-builder';
import type { BlockComponentProps } from '@conexys/content-builder';

const noticeDefinition = defineBlock({
  type: 'notice',
  label: 'Aviso',
  category: 'advanced',
  propsSchema: z.strictObject({
    tone: z.enum(['info', 'warn']),
    text: z.string(),
  }),
  defaultProps: { tone: 'info', text: '' },
});

const registry = createBlockRegistry(...builtinBlocks, noticeDefinition);

function Notice({ block, updateProps, selected, editable }: BlockComponentProps) {
  const tone = block.props['tone'] === 'warn' ? 'warn' : 'info';
  const text = typeof block.props['text'] === 'string' ? block.props['text'] : '';
  return (
    <aside className={selected ? 'notice is-selected' : 'notice'}>
      <span>{text}</span>
      <button
        disabled={!editable}
        onClick={() => updateProps({ tone: tone === 'warn' ? 'info' : 'warn' })}
      >
        Cambiar tono
      </button>
    </aside>
  );
}

<ContentBuilder
  value={doc}
  onChange={setDoc}
  registry={registry}
  components={{ notice: Notice }}
/>;
```

- El tipo debe estar en `registry` (validación y export) y en `components` (render React).
- `zod` es necesario para declarar `propsSchema`; el paquete no re-exporta `z`.
- Se pueden importar `defineBlock`, `createBlockRegistry`, `builtinBlocks` y las factories desde `@conexys/content-builder` (re-exportes de conveniencia).

### 5.2 Props del componente (`BlockComponentProps`)

| Prop | Tipo | Descripción |
| --- | --- | --- |
| `block` | `Block` | Bloque actual (`id`, `type`, `props`, `meta`). `props` es `Record<string, unknown>`; tipa/narrow según el esquema. |
| `updateProps` | `(patch: Record<string, unknown>) => void` | Merge superficial y `block/update` validado por el registro. |
| `selected` | `boolean` | El bloque está seleccionado en el `DomEditor`. |
| `editable` | `boolean` | Modo edición activo. |

### 5.3 Cómo se renderiza (portales + bloques opacos)

1. `ContentBuilder` registra un renderer HTML placeholder para cada tipo de `components`:
   ```html
   <div class="ccb-block ccb-block--notice" data-ccb-id="…" data-ccb-type="notice" data-ccb-react-block="true">
     <span class="ccb-react-block-root" data-ccb-react-root="…"></span>
   </div>
   ```
2. Pasa esos tipos en `opaqueBlockTypes` a `DomEditor`, que actualiza atributos pero **no toca su `innerHTML`**.
3. Un `useLayoutEffect` (tras cada cambio de documento o revisión) localiza los placeholders y actualiza el estado de portales.
4. Cada bloque se renderiza con `createPortal(..., target, key=block.id)` dentro de un `BlockErrorBoundary`.
5. Si un componente lanza, se muestra dentro del bloque:
   ```html
   <div class="ccb-react-block-error" role="alert">No se pudo renderizar el bloque «notice».</div>
   ```
   y el resto del documento sigue funcionando.
6. El estado local del componente se conserva si se reconcilian otros bloques (mismo target y key).

### 5.4 Límites

- `registry` y las claves de `components` se fijan en el montaje. Cambiarlos después requiere remontar el componente (p. ej. con `key`).
- El bloque custom se selecciona igual que cualquier bloque (clic en su wrapper).
- No hay edición inline automática para bloques custom; el componente decide sus propios inputs y llama a `updateProps` (y debe escapar/sanear lo que renderice).
- Los portales no se pueden ver en el HTML estático exportado; el export usa el renderer HTML que se pase a `renderDocumentToHtml` (F5/F8).
- `BlockErrorBoundary` no resetea automáticamente si el bloque se recupera sin remontar; hoy el fallback permanece hasta que el bloque cambie de identidad.
- `updateProps` lanza `CommandError` si la validación falla; no se captura dentro del componente.

---

## 6. Re-exportes de conveniencia

`@conexys/content-builder` exporta además:

- De `core`: `Editor`, `findBlock`, `findColumn`, `findRow`, `createBlock`, `createDocument`, `createSection`, `createRow`, `createColumn`, tipos `Command`, `EditorChangeEvent`, `EditorSnapshot`.
- De `schema`: `defineBlock`, `createBlockRegistry`, `builtinBlocks`, `defaultBlockRegistry`, tipos `Block`, `BlockDefinition`, `BlockRegistry`, `Column`, `Document`, `Row`, `Section`.
- De `dom`: `EDITOR_CSS`, `EDITOR_ONLY_CSS`, tipo `DomSelection`.

Para utilidades menos comunes (export HTML, URLs, etc.) se puede importar `@conexys/content-builder-core` directamente en el monorepo; en F8 se decidirá si se añaden subpaths o más re-exportes.

---

## 7. Tests

`packages/react/test/` (22 tests, jsdom, React 19 `act` + `createRoot`):

| Archivo | Nº | Cobertura funcional |
| --- | --- | --- |
| `content-builder.test.tsx` | 12 | Render, className/style/tema/estilos, defaultValue/documento vacío, editable, saneado DOMPurify y custom, tema dinámico, onEditorReady, edición controlada, undo/redo por handle, value externo, selección |
| `custom-blocks.test.tsx` | 7 | Render por portal, selección, `updateProps`, estado local preservado, editable=false, error boundary, tipo no presente |
| `hooks.test.tsx` | 3 | `useEditorSnapshot`/`useEditorState`, `useContentBuilder` (acciones y snapshot), documento por defecto |

Cobertura medida (29-12-2026): **94,6 % statements, 86,4 % ramas, 97,6 % funciones, 98,4 % líneas**.

```bash
pnpm --filter @conexys/content-builder typecheck
pnpm --filter @conexys/content-builder test
pnpm --filter @conexys/content-builder test:coverage
pnpm --filter @conexys/content-builder build
```

**No hay e2e Playwright todavía**; los tests de F3 son de integración en jsdom. El e2e de navegador real queda para F4/F8.

---

## 8. Limitaciones conocidas de F3

- Sin drag & drop, toolbar flotante, panel de ajustes, resizer ni preview por dispositivo (F4).
- Biblioteca de bloques base: 7; el resto en F5.
- Sin texto rico con toolbar ni gestor de assets (F6).
- `registry`/`components` fijos al montar (ver arriba).
- Cambios externos de `value` añaden historial y no disparan `onChange`; no hay API de reset sin historial.
- El paquete sigue siendo privado; los exports apuntan a `src/` hasta F8.
- El CSS se inyecta en runtime (`injectStyles`); F8 decidirá hoja empaquetada.
- SSR: solo se renderiza el wrapper vacío; el contenido se monta en cliente.
- El `ContentBuilder` no expone `onError` global de bloques; el fallback visual y el log de React son el mecanismo actual.
- El bundle de demo con React + DOMPurify ronda 390 KB sin minificar/gzip (~120 KB gzip); presupuesto final en F8.
