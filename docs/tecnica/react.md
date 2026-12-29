# Documentación técnica — `@conexys/content-builder` (capa React)

_Paquete · versión 0.1.0 · estado F7-C · todavía privado (npm en F8)_

`packages/react` es la capa React del editor. Envuelve el `Editor` de `core` y el `DomEditor` de `dom`; no reimplementa el renderizado de bloques incorporados.

- **Peer dependencies:** `react >= 19.0.0`, `react-dom >= 19.0.0` (probado con 19.3.1).
- **Dependencias:** `core`, `dom`, `schema` (workspace), `dompurify` 3.5.2 y `@dnd-kit/core` 6.3.1.
- Entorno: navegador (usa DOM). Tests en **jsdom** con `react-dom/client` + `act`.
- Decisiones de diseño: [ADR-0006](../ADR/0006-capa-react.md) (capa React), [ADR-0007](../ADR/0007-ux-edicion-f4.md) (UX F4), [ADR-0008](../ADR/0008-biblioteca-bloques-f5.md) (biblioteca F5) y [ADR-0009](../ADR/0009-recursos-texto-rico-f6.md) (F6) y [ADR-0011](../ADR/0011-base-f7-a-i18n-rtl-autosave.md) (F7-A) y [ADR-0012](../ADR/0012-plantillas-snippets-plugins-f7-b.md) (F7-B) y [ADR-0013](../ADR/0013-f7-c-accesibilidad-extras.md) (F7-C).

```text
packages/react/src/
├── ContentBuilder.tsx   # componente controlado, portales custom, overlay de edición
├── SettingsPanel.tsx    # panel de ajustes declarativo por tipo de bloque
├── RichTextToolbar.tsx  # toolbar de formato del bloque text (F6)
├── assets.ts            # interfaces UploadAdapter / MediaLibrary / AssetItem (F6)
├── AssetField.tsx       # campo URL + subir + biblioteca (F6)
├── MediaPicker.tsx      # modal de biblioteca de medios (F6)
├── Modal.tsx            # diálogo reutilizable con focus trap (F6/F7-A)
├── i18n.tsx             # mensajes es/en, I18nProvider y useT (F7-A)
├── autosave.ts          # interfaces AutosaveAdapter/Estado (F7-A)
├── shortcuts.ts         # atajos configurables y matcher (F7-A)
├── templates.ts         # plantillas incorporadas, adaptador local y cloneDocument (F7-B)
├── snippets.ts          # snippets, adaptador local y loadSnippets (F7-B)
├── plugins.ts           # PluginRegistry, registerBlock/registerAction y definePlugin (F7-B)
├── TemplatesModal.tsx   # modal de plantillas y snippets (F7-B)
├── search.ts            # findDocumentText/replaceDocumentText (F7-C)
├── SearchPanel.tsx      # modal Buscar y reemplazar (F7-C)
├── ColorPicker.tsx      # input color + paleta (F6)
├── IconPicker.tsx       # select + rejilla de iconos (F6)
├── dnd.tsx              # DropZone, LibraryItem y DragHandle (dnd-kit)
├── drop.ts              # applyDropToEditor (lógica de drop sin React)
├── helpers.ts           # selección, acciones, geometría, resizer
├── dom-utils.ts         # utilidades DOM compartidas
├── ui-css.ts            # REACT_UI_CSS y CONTENT_BUILDER_CSS
├── hooks.ts             # useContentBuilder, useEditorState, useEditorSnapshot
├── sanitize.ts          # defaultSanitizeHtml (DOMPurify; fallback SSR)
└── index.ts             # API pública + re-exportes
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
| `preview` | `'desktop' \| 'tablet' \| 'mobile'` | `'desktop'` | Ancho simulado del viewport (`768px` tableta, `390px` móvil) y apilado forzado en móvil. |
| `theme` | `Record<string, string>` | — | Variables CSS (`--ccb-*`) aplicadas inline a `.ccb-document`. |
| `className` | `string` | — | Se añade al wrapper externo `.ccb-react-root`. |
| `style` | `CSSProperties` | — | Estilo del wrapper externo. |
| `registry` | `BlockRegistry` | `defaultBlockRegistry` | Registro de bloques; debe incluir los tipos custom usados. Se fija al montar. |
| `components` | `Record<string, BlockComponent>` | — | Componentes React por tipo de bloque custom. Se fijan al montar. |
| `sanitizeHtml` | `(html: string) => string` | `defaultSanitizeHtml` | Saneador de HTML (texto enriquecido y bloque `html`). |
| `uploadAdapter` | `UploadAdapter` | — | Adaptador de subida de recursos (imagen/vídeo/audio/tarjetas). Sin él no aparece «Subir». |
| `mediaLibrary` | `MediaLibrary` | — | Biblioteca de medios para elegir recursos existentes (modal). |
| `onSelect` | `(selection: DomSelection \| null) => void` | — | Cambios de selección del `DomEditor`. |
| `onEditorReady` | `(editor: Editor, domEditor: DomEditor) => void` | — | Se llama al montar el adaptador DOM (útil para integraciones imperativas). |
| `injectStyles` | `boolean` | `true` | Inyecta `CONTENT_BUILDER_CSS` (`EDITOR_CSS` + `REACT_UI_CSS`) una vez en `<head>` con `data-ccb-styles="editor"`. |
| `locale` | `'es' \| 'en'` | `'es'` | Idioma de la UI (F7-A). |
| `messages` | `Partial<Messages>` | — | Sobrescritura parcial de mensajes de UI. |
| `dir` | `'ltr' \| 'rtl'` | `meta.direction` | Dirección del documento (F7-A); se aplica al wrapper, `.ccb-document` y export si se pasa. |
| `autosaveAdapter` | `AutosaveAdapter` | — | Autosave con debounce (`save(document, {revision, source, command, signal})`, `delayMs`). |
| `onAutosaveStatus` | `(state: AutosaveState) => void` | — | Estado `pending/saving/saved/error` + revisión/error. |
| `shortcuts` | `ShortcutsConfig` | defaults | Atajos configurables; `null` desactiva uno (F7-A). |
| `plugins` | `readonly PluginDefinition[]` | — | Plugins declarativos: bloques, componentes y acciones (F7-B). |
| `templateAdapter` | `TemplateAdapter` | local (`localStorage`) | Plantillas de usuario; las incorporadas (`BUILTIN_TEMPLATES`) siempre están. |
| `snippetAdapter` | `SnippetAdapter` | local (`localStorage`) | Snippets guardados/eliminables. |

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
- `domEditor` expone la API de F2/F6 (`setMode`, `refresh`, `setTheme`, `commitEditing`, …).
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
- `injectStyles` inyecta `CONTENT_BUILDER_CSS` (`BASE_CSS` + reglas de edición + UI de F4) una sola vez; no se elimina al desmontar (puede haber más instancias).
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
- F6: los enlaces de la toolbar rica se validan con `sanitizeUrl` antes de insertarse; DOMPurify conserva el formato rico permitido (`b`, `strong`, `i`, `em`, `u`, `ul`, `ol`, `li`, `h2`, `h3`, `span style`) y elimina scripts/manejadores.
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
| `uploadAdapter` | `UploadAdapter \| undefined` | Adaptador de subida inyectado por el consumidor (F6). |
| `mediaLibrary` | `MediaLibrary \| undefined` | Biblioteca de medios inyectada por el consumidor (F6). |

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

- De `core`: `BASE_CSS`, `Editor`, `findBlock`, `findColumn`, `findRow`, `createBlock`, `createDocument`, `createSection`, `createRow`, `createColumn`, `renderDocumentToHtml`, `renderDocumentToStandaloneHtml`, tipos `Command`, `EditorChangeEvent`, `EditorSnapshot`.
- Propios: `CONTENT_BUILDER_CSS`, `REACT_UI_CSS`, `defaultSanitizeHtml`, tipos `PreviewMode`, `UploadAdapter`, `UploadContext`, `MediaLibrary`, `MediaLibraryQuery`, `AssetItem`, `AssetKind`.
- De `schema`: `defineBlock`, `createBlockRegistry`, `builtinBlocks`, `defaultBlockRegistry`, tipos `Block`, `BlockDefinition`, `BlockRegistry`, `Column`, `Document`, `Row`, `Section`.
- De `dom`: `EDITOR_CSS`, `EDITOR_ONLY_CSS`, tipo `DomSelection`.

Para utilidades menos comunes (URLs, helpers de árbol, etc.) se puede importar `@conexys/content-builder-core` directamente en el monorepo; en F8 se decidirá si se añaden subpaths o más re-exportes.

---

## 7. UX de edición (F4)

La UI de edición vive en una capa absoluta `.ccb-react-overlay` (pointer-events: none salvo controles) dentro del viewport, encima del host de `DomEditor`. Se recalcula con `measureOverlay()` (secciones/filas/columnas, selección, resizer y toolbar) tras cambios de documento, selección, `editable`, `preview` y resize.

- **Toolbar contextual**: aparece al seleccionar bloque/columna/fila/sección. Incluye asa de arrastre (dnd-kit), etiqueta del tipo, Mover arriba/abajo, Duplicar (solo bloques), Eliminar y Ajustes (solo bloques). Duplicar usa `Editor.createId()` y selecciona la copia.
- **Biblioteca** (`＋ Bloque`): 20 bloques incorporados + custom con componente; búsqueda por label/tipo/categoría, filtro por categoría, agrupación visual y favoritos persistidos en `localStorage` (`ccb-library-favorites-v1`). Clic inserta en la columna destino; arrastrar (`kind: 'library-block'`) suelta en una columna en el índice del puntero. Aviso si no hay columnas o sin resultados.
- **Nueva sección** (`＋ Sección`, F6.1): abre `Modal` «Nueva sección» con selector 1–12 columnas (por defecto 2). `equalColumnSpans(count)` reparte la rejilla de 12 (resto a las primeras) y se despacha un único `section/insert` con una fila de columnas vacías; se inserta después de la sección seleccionada o al final. La sección creada queda seleccionada; `CommandError` se muestra en el diálogo.
- **Ajustes**: `SettingsPanel` es un `Modal` variante panel con formularios declarativos para todos los bloques incorporados (F5 + F6: form/table/cards/stats/accordion/tabs; texto con estilos de bloque; custom con nota genérica). Cada campo despacha `block/update`; se cierra con botón, `Escape` o clic en el fondo, al cambiar `editable`, al eliminar el bloque o al seleccionar un no-bloque.
- **Drag & drop** (`@dnd-kit/core`): `DndContext` con `PointerSensor` (distancia 4 px) y `DragOverlay`. Zonas virtuales `DropZone` (`useDroppable`) sobre secciones, filas, columnas y raíz; `pointerWithin` filtrado por tipo destino (`block/library-block→column`, `column→row`, `row→section`, `section→root`). `applyDropToEditor` (en `drop.ts`) lee los rects de hermanos, calcula el índice con `computeDropIndex` y despacha move/insert; ignora no-ops y captura `CommandError` (p. ej. `ROW_CAPACITY`).
- **Resizer**: handles en fronteras entre columnas (filas con ≥2 columnas). Durante el arrastre se previsualiza `style.flex`; al soltar se restaura y se despacha un único `row/set-spans` con los dos spans nuevos (`pixelsToGridDelta` + `resizeAdjacentSpans`, mínimo 1 por columna).
- **Preview**: `preview` añade clase `ccb-react-viewport--tablet|mobile` con `max-width` 768/390 px; el modo móvil fuerza el apilado de `.ccb-row--stack` (las media queries no reaccionan al ancho del contenedor).
- **Atajos** (`window` keydown, ignorando inputs/textarea/select/contenteditable): `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl/Cmd+Y`, `Ctrl/Cmd+D` (duplica bloque), `Delete`/`Backspace`, y `Escape` (cierra biblioteca → ajustes → limpia selección; dentro de un editable lo gestiona `DomEditor`).
- **CSS**: `REACT_UI_CSS` contiene toolbar, paneles, drop zones, resizer, preview y drag preview; `CONTENT_BUILDER_CSS = EDITOR_CSS + REACT_UI_CSS`.
- **Límites de la implementación**: el DnD es solo con puntero (sin teclado ni lector de pantalla; F7); las zonas dependen de rects medidos del DOM; `registry`/`components` se fijan al montar; la biblioteca no tiene búsqueda/categorías colapsables (F5); el panel custom no tiene formulario.

---

## 8. F6: texto rico, recursos y pickers

- **Texto rico**: `RichTextToolbar` se renderiza en el overlay cuando el bloque seleccionado es `text`. Ofrece formato inline con `document.execCommand` + `styleWithCSS` (negrita, cursiva, subrayado, listas con viñetas/numeradas, formato de bloque `p`/`h2`/`h3`, color de texto) y un panel de enlace con `sanitizeUrl` (rechaza `javascript:`). Los controles de bloque (alineación, `fontSize`, `lineHeight`, `letterSpacing`) despachan `block/update`; el bloque `text` los declara en `textPropsSchema` y `renderText` los aplica con estilos validados.
- **Confirmación**: tras un comando inline, `RichTextToolbar` llama a `domEditor.commitEditing()`; el `DomEditor` lee el HTML editable y despacha `block/update` si cambió, sin esperar a blur, y la reconciliación no pisa el bloque en edición (mismo mecanismo `#committingBlockId`).
- **Assets**: `AssetField` combina un input de URL manual con «Subir» (si `uploadAdapter`) y «Biblioteca» (si `mediaLibrary`). `uploadAdapter.upload(file, { kind })` puede devolver una URL o un `AssetItem`; se aplica `accept` y `maxSizeBytes`, con estados «Subiendo…»/error. `MediaPicker` es un `Modal` con carga asíncrona (`list({ kind })`), búsqueda cliente por nombre/URL/alt y selección. Sin adaptadores el campo muestra el aviso correspondiente. `settings-panel` usa `AssetField` en imagen, vídeo, audio y en la imagen de cada tarjeta.
- **Pickers**: `ColorPicker` (input color + 11 swatches) en divider e icono; `IconPicker` (select + rejilla de los 12 `ICON_NAMES`) en icono.
- **Modal**: `Modal` (`role="dialog"`, `aria-modal`, Escape/backdrop/botón) se usa en `SettingsPanel` (variante `panel`) y `MediaPicker` (variante `dialog`). No atrapa el foco (F7).
- **Drag & drop en formularios**: no hay reordenación de entradas; los botones «Añadir/Quitar» respetan los límites del esquema.

## 8bis. F7-A: i18n, RTL, autosave, foco y atajos

- **i18n**: `I18nProvider` envuelve el árbol; `ContentBuilder` calcula `t = createTranslator(locale, messages)`. Todos los componentes usan `useT()`; `esMessages`/`enMessages` tienen claves planas con interpolación `{var}`; `messages` permite override parcial. Etiquetas de los 20 bloques incorporados usan `builtinBlockMessageKeys`. `DomEditor` recibe `placeholders` traducidos y los actualiza con `setPlaceholders`. Sin provider, el traductor por defecto es español.
- **RTL**: `dir` se aplica al wrapper `.ccb-react-root` y al `.ccb-document` vía `DomEditor` (`dir`/`setDir`); si falta, se usa `document.meta.direction`; core emite `dir` en `.ccb-document` y `<html>` standalone; CSS base usa propiedades lógicas (`padding-inline-start`, `border-inline-start`, `margin-inline`, `text-align:start`).
- **Autosave**: suscriptor al `Editor` con debounce (`delayMs` 800 por defecto), estados `pending → saving → saved/error`, `AbortController` al desmontar, cambios pendientes durante un guardado se reprograman; ignora sincronizaciones de `value` externo y el montaje inicial; sin adaptador no hace nada.
- **Modal**: `Modal` guarda el foco previo, enfoca el primer controlable, atrapa `Tab`/`Shift+Tab`, restaura el foco al desmontar y mantiene una pila global (`hasOpenModal`) para que `Escape` cierre solo el modal superior.
- **Atajos**: `matchesShortcut` compara `Mod`/`Ctrl`/`Meta`/`Shift`/`Alt` y tecla de forma estricta; defaults `Mod+Z`, `Mod+Shift+Z`, `Mod+Y`, `Mod+D`, `Delete|Backspace`, `Escape`. Se ignoran dentro de inputs/contenteditable.
- **Tema/documento**: la dirección no cambia la selección ni el historial; `meta.direction` es opcional y aditivo (sin cambio de versión).

## 8ter. F7-B: plantillas, snippets y plugins

- **Plantillas**: `templates.ts` define `TemplateDefinition`/`TemplateAdapter`, `BUILTIN_TEMPLATES` (Landing básica y Página de contacto), `cloneDocument` y `createLocalTemplateAdapter` (`localStorage` `ccb-user-templates-v1` + memoria; valida documentos al leer). `TemplatesModal` (botón `Plantillas`) muestra lista + vista previa (HTML de `renderDocumentToHtml` con el saneador), aplica con `editor.replaceDocument(cloneDocument)` (un paso de historial) y permite guardar/eliminar propias.
- **Snippets**: `snippets.ts` define `SnippetDefinition` (bloque único) y `SnippetAdapter`; adaptador local en `ccb-user-snippets-v1`; `loadSnippets` acepta array, JSON, `{snippets}` o URL; valida bloques con `blockSchema`. La pestaña Snippets guarda el bloque seleccionado, inserta con `editor.insertBlock` (IDs nuevos) y elimina.
- **Plugins**: `plugins.ts` expone `definePlugin`, `PluginRegistry`, `defaultPluginRegistry`, `registerBlock`, `registerAction`, `registerPlugin` y `resetPlugins`; `ContentBuilderProps.plugins` combina bloques/componentes/acciones con el registro global. Los bloques se añaden al registro si no existen; componentes se mezclan (prop `components` gana); acciones se renderizan en la toolbar con `PluginActionContext { editor, document, selection }` y `isEnabled`. Hooks/eventos: `onChange`/`onSelect` y `editor.subscribe`.
- **Demo**: botón `Plantillas`, `demoPlugin` con la acción «Insertar aviso plugin».

## 8quater. F7-C: accesibilidad, pegado, embed, SVG y búsqueda

- **Teclado/ARIA**: `KeyboardSensor` + `keyboardCoordinateGetter` (`dnd.tsx`), `keyboardSelection` (`helpers.ts`, flechas ↑↓←→), viewport focusable (`tabIndex=0`, `aria-label`) y región `aria-live="polite"` (`.ccb-sr-only`) que anuncia la selección. `collisionDetection` usa `pointerWithin` y cae a `closestCenter` cuando no hay puntero. CSS `:focus-visible` en controles.
- **Pegado**: `DomEditor.#onPaste` sanea `text/html` con el sanitizador configurado e inserta con `Range`; en títulos solo texto plano; `text/plain` como fallback.
- **SVG/embed**: `icon` acepta `src` seguro (se renderiza `<img class="ccb-icon ccb-icon--custom">`) y `AssetField` acepta `accept`; nuevo bloque incorporado `embed` (`src`/`title`/`aspectRatio`) con iframe saneado.
- **Búsqueda/reemplazo**: `findDocumentText`/`replaceDocumentText` recorren strings/anidados excepto claves técnicas (`src`, `href`, `color`, `className`, etc.); `SearchPanel` (botón `Buscar`) selecciona bloque o reemplaza todo con `document/replace` (undo atómico).
- **Grid anidado**: no se implementa (modelo plano Section→Row→Column→Block); decisión documentada en ADR-0013.

## 9. Tests

`packages/react/test/` (127 tests en jsdom con `react-dom/client` + `act`):

| Archivo | Nº | Cobertura funcional |
| --- | --- | --- |
| `content-builder.test.tsx` | 12 | Render, className/style/tema/estilos, defaultValue/documento vacío, editable, saneado DOMPurify y custom, tema dinámico, onEditorReady, edición controlada, undo/redo por handle, value externo, selección |
| `custom-blocks.test.tsx` | 8 | Render por portal, selección, `updateProps`, estado local preservado, editable=false, error boundary, ajustes genéricos, tipo no presente |
| `hooks.test.tsx` | 3 | `useEditorSnapshot`/`useEditorState`, `useContentBuilder` (acciones y snapshot), documento por defecto |
| `helpers.test.ts` | 10 | `getSelectionInfo`, `targetColumnId`, move/delete/duplicate, `computeDropIndex`, `pixelsToGridDelta`, `resizeAdjacentSpans`, `getClientPoint`, `equalColumnSpans` |
| `drop.test.tsx` | 9 | `applyDropToEditor`: bloque/biblioteca/columna/fila/sección, no-ops, capacidad, orígenes/destinos inválidos, `zoneKindForDrag` |
| `editor-ui.test.tsx` | 15 | Toolbar, biblioteca (20 bloques, búsqueda, categoría, favoritos), ajustes por tipo, cierre de panel, atajos, foco en input, preview, resizer real con rects simulados |
| `settings-panel.test.tsx` | 11 | Defaults, formularios F5/F6 (incluidos form/table/cards/stats/accordion/tabs declarativos), pickers, assets y notas |
| `f6.test.tsx` | 13 | Toolbar rica (formato, alineación, enlace seguro), assets (upload, límites, errores, biblioteca, modal, adaptadores en custom), XSS |
| `f6-units.test.tsx` | 6 | `normalizeUploadResult`, `defaultAssetAccept`, `Modal` (Escape/fondo), `ColorPicker`, `IconPicker`, `MediaPicker` |
| `sections.test.tsx` | 4 | Diálogo «Nueva sección», 3 columnas tras la seleccionada, 2 al final por defecto + undo, 5 columnas entre secciones, Escape |
| `f7a.test.tsx` | 10 | i18n en/override, SettingsPanel traducido, RTL prop/meta, autosave (debounce/estados/error/sin adaptador), atajos remapeados, Modal focus trap y restauración |
| `f7b.test.tsx` | 13 | Plantillas/snippets (`loadSnippets`, adaptadores), UI de plantillas y snippets, plugins por prop/globales y `PluginRegistry` |
| `f7c.test.tsx` | 13 | Búsqueda/reemplazo, navegación por teclado y coordinate getter, embed/icono SVG, announcements ARIA |

Cobertura medida (29-12-2026): **88,69 % statements, 80,89 % ramas, 95,18 % funciones, 92,89 % líneas**.

```bash
pnpm --filter @conexys/content-builder typecheck
pnpm --filter @conexys/content-builder test
pnpm --filter @conexys/content-builder test:coverage
pnpm --filter @conexys/content-builder build
```

### E2E Playwright

`dev/playwright.config.ts` + `apps/demo/e2e/demo.spec.ts` (9 tests, Chromium, `pnpm e2e`):

1. carga, edición de texto con commit, biblioteca (clic), undo/redo;
2. toolbar (duplicar/eliminar), panel de ajustes, preview móvil con apilado, descarga de HTML y comprobación de contenido;
3. drag & drop real de un bloque entre columnas y arrastre del resizer con cambio de spans (suma 12).
4. biblioteca F5: búsqueda de «acordeón», filtro avanzado (4 incorporados + `notice`), favoritos e inserción de un bloque nuevo.
5. F6: negrita y alineación en el texto del hero, selección de recurso desde la biblioteca de medios y subida con el adaptador de ejemplo.
6. F6.1: nueva sección con 3 columnas creada desde `＋ Sección` (suma 12 y sección seleccionada).
7. F7-A: cambio a inglés, activación de RTL, inserción de un bloque y espera de `autosave: saved`.
8. F7-B: acción de plugin, aplicación/undo de plantilla, guardado e inserción de snippet.
9. F7-C: navegación con flechas, buscar/reemplazar y auditoría axe (0 violaciones serious/critical).

`webServer` arranca Vite con `--host 127.0.0.1 --port 4173`. Si falta el navegador de la versión de Playwright: `pnpm exec playwright install chromium`. Solo Chromium; CI en F8.

---

## 10. Limitaciones conocidas de F7-C

- El formato inline depende de `document.execCommand` (obsoleto pero ampliamente soportado); está aislado en `RichTextToolbar`. En navegadores sin soporte, los controles de bloque siguen funcionando.
- `fontSize`, `lineHeight` y `letterSpacing` se aplican al bloque completo, no a una selección parcial.
- La toolbar rica solo existe para `text`; `heading` sigue siendo texto plano.
- i18n es/en sin pluralización avanzada ni formatos de fecha/número; el padding de sección sigue siendo físico (top/right/bottom/left).
- Autosave sin reintentos/backoff y sin guardar cambios externos de `value`; el foco del `Modal` no usa `inert` en el fondo; atajos solo combinaciones simples; DnD por teclado y auditoría axe quedan para F7-C.
- F7-B: snippets de un solo bloque; sin miniaturas/versionado de plantillas; `loadSnippets` descarta inválidos en silencio; plugins/componentes se fijan al montar; acciones de plugin solo con selección; sin `registerHook` adicional (se usan `onChange`/`onSelect` y `editor.subscribe`).
- F7-C: grid/columnas anidadas no se implementan (modelo plano); `embed` solo URLs seguras; búsqueda literal/sensible a mayúsculas; `KeyboardSensor` salta entre zonas; axe se audita en la demo.
- `Modal` no tiene focus trap ni restaura el foco al cerrar (F7); `MediaPicker` carga la lista y filtra en cliente, sin paginación.
- `AssetField` no cancela subidas (`AbortSignal` se expone en el tipo pero no se usa) ni muestra progreso; sin adaptador no hay subida.
- Los formularios declarativos añaden/quitan entradas al final (sin reordenar); los límites están en el esquema.
- Crear sección genera una fila con columnas vacías; no hay aún botón para añadir filas/columnas sueltas ni para copiar ajustes de la sección seleccionada.
- Sin plantillas/snippets, RTL, i18n de UI, autosave, API global de plugins ni auditoría de accesibilidad (F7).
- Drag & drop solo con puntero; sin teclado/ARIA de arrastre (F7).
- `registry`/`components` fijos al montar.
- Cambios externos de `value` añaden historial y no disparan `onChange`; sin reset sin historial.
- Panel de ajustes solo para bloques incorporados; bloques custom muestran nota.
- Formularios: solo HTML estándar, sin envío/validación JS. Pestañas: patrón radio+CSS hasta 8; acordeón nativo `<details>` sin exclusividad.
- El paquete sigue privado; exports a `src/` hasta F8.
- CSS inyectado en runtime; hoja empaquetada a decidir en F8.
- SSR: wrapper vacío y montaje en cliente.
- `ContentBuilder` no expone `onError` global de bloques; fallback visual + log de React.
- Demo: ~512 KB JS sin gzip (~154 KB gzip) con React + DOMPurify + dnd-kit; presupuesto final en F8.
- E2E solo Chromium, sin CI todavía.
