# Guía de integración — @conexys/content-builder

_Actualizada: 29-12-2026 · estado F3_

## 0. Estado de publicación

- **Todavía no hay paquete en npm.** F8 es la fase de publicación; hasta entonces se trabaja desde el monorepo local `/home/brauliorg/conexys-content-builder`.
- Paquete **`@conexys/content-builder`** ya existe en `packages/react` (privado hasta F8), con `<ContentBuilder />`, hooks y bloques custom React. Peer dependencies: `react >= 19` y `react-dom >= 19`.
- Paquetes internos (privados): `@conexys/content-builder-schema`, `@conexys/content-builder-core` y `@conexys/content-builder-dom`.
- En F1 está el **motor** (`core` + `schema`); en F2 el **renderizador DOM vanilla** (`dom`); en F3 la **capa React** (`react`).

Cuando llegue F8, el cambio en tu código será principalmente de import:

```diff
- import { Editor, renderDocumentToHtml } from '@conexys/content-builder-core';
+ import { Editor, renderDocumentToHtml } from '@conexys/content-builder';
```

---

## 1. Instalación y requisitos

- Node ≥ 20 (probado con 24.22.0).
- pnpm 10 para el monorepo.
- Para la capa React: `react >= 19` y `react-dom >= 19` en la app consumidora (peer dependencies; en el monorepo se usan 19.3.1).
- En el monorepo, los paquetes se enlazan con `workspace:*`; no hay que publicarlos.

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm install
pnpm check   # typecheck + lint + test + build
```

Si defines bloques custom, necesitarás `zod` para declarar sus esquemas:

```bash
pnpm add zod   # en tu app; en el monorepo ya está como devDependency de core
```

---

## 2. Inicio rápido: motor y export

```ts
import {
  Editor,
  createDocument,
  renderDocumentToStandaloneHtml,
} from '@conexys/content-builder-core';
import DOMPurify from 'dompurify';

// 1) Documento inicial (por defecto, una sección con una fila y una columna vacías)
const editor = new Editor();

// 2) Referencia a la columna vacía
const columnId = editor.document.sections[0]!.rows[0]!.columns[0]!.id;

// 3) Añadir bloques
editor.insertBlock(columnId, 'heading', {
  props: { text: 'Hola mundo', level: 1 },
});
editor.insertBlock(columnId, 'text', {
  props: { html: '<p>Contenido <strong>editable</strong>.</p>' },
});
editor.insertBlock(columnId, 'button', {
  props: { label: 'Empezar', href: 'https://example.com', variant: 'primary' },
});

// 4) Suscribirse a cambios (UI, autosave, depuración…)
editor.subscribe((event) => {
  console.log(event.source, event.revision, event.document);
});

// 5) Exportar HTML standalone con saneado
const html = renderDocumentToStandaloneHtml(editor.document, {
  sanitizeHtml: (dirty) =>
    DOMPurify.sanitize(dirty, { USE_PROFILES: { html: true } }),
  title: 'Mi página',
});

console.log(html);
```

Puedes probar un ejemplo completo sin DOM: `cd dev && pnpm ejemplo` genera `docs/ejemplos/export-ejemplo.html` y `docs/ejemplos/documento-ejemplo.json`.

---

## 3. Cargar y guardar documentos

```ts
import { parseDocument, safeParseDocument } from '@conexys/content-builder-schema';

// Guardar
const json = JSON.stringify(editor.document);

// Cargar (migra si hace falta y valida)
const data = parseDocument(JSON.parse(json));
const editor2 = new Editor(data);

// Sin lanzar excepciones
const result = safeParseDocument(JSON.parse(json));
if (!result.success) {
  console.error(result.error); // ZodError o DocumentVersionError
}
```

- El JSON es la fuente de verdad. Guárdalo en tu base de datos/CMS.
- `parseDocument` aplica migraciones futuras; **hoy no hay migraciones reales** (versión 1 es la primera). Ver [ADR-0002](../ADR/0002-modelo-del-documento.md).
- No inventes campos extra en el JSON: los esquemas son estrictos y las claves desconocidas fallan. Para datos de integración usa `document.meta.custom`.
- Si quieres validar sin migrar, usa `validateDocument(input, { registry })`.

---

## 4. Comandos y edición

El `Editor` expone `dispatch(command)` y algunos atajos. También puedes llamar directamente a `applyCommand(documento, comando)` si gestionas tú el estado.

### 4.1 Comandos frecuentes

```ts
import { CommandError } from '@conexys/content-builder-core';

try {
  // Insertar bloque al principio de una columna
  editor.dispatch({
    type: 'block/insert',
    columnId,
    block: editor.createBlock('text', { props: { html: '<p>Nuevo</p>' } }),
    index: 0,
  });

  // Mover un bloque a otra columna (índice final)
  editor.dispatch({
    type: 'block/move',
    blockId: 'b1',
    toColumnId: columnId,
    toIndex: 2,
  });

  // Duplicar (el ID nuevo es obligatorio en el comando)
  editor.dispatch({
    type: 'block/duplicate',
    blockId: 'b1',
    newId: editor.createBlock('spacer').id,
    toIndex: 1,
  });

  // Actualizar props (merge superficial) y meta
  editor.dispatch({
    type: 'block/update',
    blockId: 'b2',
    props: { text: 'Nuevo título' },
    meta: { label: 'Título principal' },
  });

  // Cambiar alto de una columna (span) y sus ajustes
  editor.dispatch({
    type: 'column/update',
    columnId,
    span: 8,
    settings: { verticalAlign: 'center' },
  });

  // Mover una sección
  editor.dispatch({ type: 'section/move', sectionId: 's1', toIndex: 0 });
} catch (error) {
  if (error instanceof CommandError) {
    console.warn(error.code, error.message);
  } else {
    throw error;
  }
}
```

### 4.2 Errores

`CommandError.code` es estable para condicionales de UI:

| Código | Significado |
| --- | --- |
| `NOT_FOUND` | No existe la sección/fila/columna/bloque/destino |
| `INVALID_INDEX` | Índice fuera de rango (`0..longitud`) |
| `INVALID_VALUE` | Nodo, props, ajustes, ID inválido o duplicado; documento inválido en `document/replace` |
| `ROW_CAPACITY` | La fila superaría 12 columnas de ancho o 12 columnas |
| `LAST_COLUMN` | No se puede borrar la última columna de una fila |
| `LIMIT` | Se supera 1000 secciones, 200 filas por sección o 500 bloques por columna |

Los errores se lanzan antes de modificar el estado: si un `dispatch` falla, el editor queda intacto.

### 4.3 Undo/redo e historial

```ts
editor.dispatch({ type: 'block/update', blockId: 'b1', props: { html: '<p>A</p>' } });
editor.dispatch({ type: 'block/update', blockId: 'b1', props: { html: '<p>B</p>' } });
editor.undo(); // vuelve a A
editor.undo(); // vuelve al estado inicial
editor.redo(); // vuelve a A

editor.canUndo; // false en el estado inicial
editor.canRedo; // true tras undo
```

- `historyLimit` por defecto 100; `new Editor(doc, { historyLimit: 25 })`; `0` desactiva el historial.
- Un comando no-op (mover al mismo índice o `block/update` sin campos) no añade historial ni emite evento.
- Después de un `undo`, un `dispatch` nuevo limpia el futuro (`redo`).

---

## 5. Exportación HTML

### 5.1 Opciones

```ts
interface HtmlExportOptions {
  registry?: BlockRegistry;                 // necesario si usas bloques custom
  sanitizeHtml?: (html: string) => string;  // DOMPurify (recomendado)
  allowRawHtml?: boolean;                   // INSEGURO: HTML crudo sin sanear
  renderers?: Record<string, BlockHtmlRenderer>;
}

interface StandaloneHtmlOptions extends HtmlExportOptions {
  title?: string;                           // por defecto meta.title o "Documento"
  lang?: string;                            // por defecto meta.language o "es"
  theme?: Record<string, string>;           // variables CSS, p. ej. { '--ccb-color-accent': '#0f766e' }
}
```

### 5.2 Fragmento + CSS una sola vez

```ts
import { BASE_CSS, renderDocumentToHtml } from '@conexys/content-builder-core';

const fragment = renderDocumentToHtml(editor.document, {
  sanitizeHtml: (dirty) => DOMPurify.sanitize(dirty, { USE_PROFILES: { html: true } }),
});

// En tu página: incluye BASE_CSS una vez y el fragmento donde quieras
const styleTag = `<style>${BASE_CSS}</style>`;
```

### 5.3 Documento completo

```ts
const standalone = renderDocumentToStandaloneHtml(editor.document, {
  sanitizeHtml: (dirty) => DOMPurify.sanitize(dirty, { USE_PROFILES: { html: true } }),
  theme: {
    '--ccb-color-accent': '#0f766e',
    '--ccb-color-heading': '#0f172a',
  },
});
```

`renderDocumentToStandaloneHtml` incluye `BASE_CSS` en `<head>` y un `<style data-ccb="theme">` con las variables.

### 5.4 Saneado

- **Navegador**: usa DOMPurify (`pnpm add dompurify`). El paquete React (F3) lo conectará por defecto.
- **Node**: DOMPurify necesita un DOM; usa JSDOM o `isomorphic-dompurify`, o exporta solo contenido de confianza que no use HTML libre.
- Sin `sanitizeHtml`:
  - `text.props.html` se escapa (`&lt;p&gt;…`) — se verían las etiquetas;
  - `html.props.html` se omite con un comentario.
- `allowRawHtml: true` emite el bloque `html` tal cual. **Nunca lo uses con contenido de usuarios.** Tiene prioridad sobre `sanitizeHtml` para ese bloque.

### 5.5 URLs y estilos

- `sanitizeUrl` se aplica a `img.src`, `img.href` y `button.href`: solo http(s), mailto, tel y relativas; `data:image/*;base64` (png/jpeg/gif/webp) para `src`.
- Si la URL no es válida, el botón se renderiza como `<span>` sin enlace; una imagen sin `src` válido se omite y un enlace de imagen inválido se descarta (la imagen queda sin enlace).
- Los estilos de sección/fila/columna se validan con Zod (números, colores seguros, clases) y se escapan como atributos.

### 5.6 Estructura y clases

- `.ccb-document`, `.ccb-section`, `.ccb-section__inner`, `.ccb-row`, `.ccb-column`, `.ccb-block`, modificadores `--text`, `--heading`, `--image`, `--button`, `--divider`, `--spacer`, `--html`.
- `data-ccb-id` y `data-ccb-type` en bloques; `data-ccb-id` en secciones/filas/columnas; `data-ccb-span` en columnas.
- Tema con variables `--ccb-*` (ver `BASE_CSS`).

---

## 6. Bloques personalizados (F1: motor + renderer)

### 6.1 Definir el bloque y el registro

```ts
import { z } from 'zod';
import {
  builtinBlocks,
  createBlockRegistry,
  defineBlock,
  type Block,
  type BlockRegistry,
} from '@conexys/content-builder-schema';

const callout = defineBlock({
  type: 'callout',
  label: 'Aviso',
  category: 'advanced',
  propsSchema: z.strictObject({
    tone: z.enum(['info', 'warn']),
    text: z.string().max(500),
  }),
  defaultProps: { tone: 'info', text: '' },
});

export const registry: BlockRegistry = createBlockRegistry(...builtinBlocks, callout);
```

### 6.2 Usarlo en el editor

```ts
import { Editor, createBlock, createDocument, createColumn, createRow, createSection } from '@conexys/content-builder-core';

const document = createDocument(
  {
    id: 'doc',
    sections: [
      createSection({
        id: 's1',
        rows: [
          createRow({
            id: 'r1',
            columns: [
              createColumn({
                id: 'c1',
                span: 12,
                blocks: [createBlock('callout', { id: 'b1', props: { text: 'Hola' } }, { registry })],
              }),
            ],
          }),
        ],
      }),
    ],
  },
  { registry },
);

const editor = new Editor(document, { registry });
editor.insertBlock('c1', 'callout', { props: { tone: 'warn', text: 'Cuidado' } });
```

> Pasa el mismo `registry` a `createDocument`, `Editor`, `createBlock` (vía options) y al export. Si no, la validación rechazará el tipo `callout`.

### 6.3 Renderer HTML

```ts
import type { Block, BlockHtmlRenderer } from '@conexys/content-builder-core';
import { renderDocumentToHtml } from '@conexys/content-builder-core';

const renderCallout: BlockHtmlRenderer = (block: Block, context) => {
  const props = block.props as { tone?: string; text?: string };
  const tone = props.tone === 'warn' ? 'warn' : 'info';
  const text = context.sanitizeRichText(props.text ?? '');
  return `<div class="ccb-block ccb-block--callout ccb-callout ccb-callout--${tone}" data-ccb-id="${block.id}" data-ccb-type="callout">${text}</div>`;
};

const html = renderDocumentToHtml(editor.document, {
  registry,
  renderers: { callout: renderCallout },
  sanitizeHtml: (dirty) => DOMPurify.sanitize(dirty),
});
```

Los estilos `.ccb-callout--info`/`--warn` los aportas tú (CSS de tu app) o los incluyes en tu tema; el export no los conoce.

> En F3/F5, los bloques custom tendrán además un componente React y un panel de ajustes declarativo. El registro de F1 es la base.

---

## 7. Integración con UI (F3 React y F2 DOM vanilla)

### 7.1 Alternativa sin React (F2): `DomEditor`

> Solo navegador. En modo edición `sanitizeHtml` es **obligatorio** (DOMPurify). `@conexys/content-builder-dom` es un paquete privado del monorepo; aún no está en npm.

```ts
import DOMPurify from 'dompurify';
import { Editor } from '@conexys/content-builder-core';
import { DomEditor, EDITOR_CSS } from '@conexys/content-builder-dom';

// Hoja de estilos completa: BASE_CSS + estados de edición
const style = document.createElement('style');
style.textContent = EDITOR_CSS;
document.head.append(style);

const editor = new Editor();
const container = document.querySelector<HTMLDivElement>('#editor')!;

const dom = new DomEditor(container, editor, {
  mode: 'edit', // o 'view'
  sanitizeHtml: (html) =>
    DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }),
});

dom.subscribeSelection((selection) => {
  console.log('selección:', selection); // { id, kind, blockType? } | null
});

// editor.subscribe(...) sigue disponible para JSON/autosave/UI
// dom.setMode('view');  // presentación (confirma edición activa)
// dom.destroy();        // desmonta y limpia listeners
```

- Registro custom: pásalo a `Editor` y, si difiere, a `DomEditor` (`registry`); los renderers HTML custom van en `renderers`.
- La edición inline cubre `text` y `heading`; el resto de bloques se muestran pero no se editan en F2.
- La API completa (reconciliación, eventos, atributos, CSS, límites) está en [docs/tecnica/dom.md](../tecnica/dom.md).
- La demo actual `apps/demo` usa React (`<ContentBuilder />`); para un uso directo de `DomEditor`, mira los tests de `packages/dom` y [docs/tecnica/dom.md](../tecnica/dom.md).

### 7.2 React: `<ContentBuilder />` (F3/F7-C, disponible en el monorepo)

> El paquete `@conexys/content-builder` ya existe en `packages/react`, pero sigue privado hasta F8 (no está en npm). En la app consumidora deben estar `react >= 19` y `react-dom >= 19`.

```tsx
import { useRef, useState } from 'react';
import {
  ContentBuilder,
  createDocument,
  type ContentBuilderHandle,
  type Document,
} from '@conexys/content-builder';

export function PageEditor() {
  const [document, setDocument] = useState<Document>(() => createDocument());
  const ref = useRef<ContentBuilderHandle>(null);

  return (
    <>
      <ContentBuilder
        ref={ref}
        value={document}
        onChange={(next, event) => {
          setDocument(next);
          console.log(event.source, event.revision, event.canUndo, event.canRedo);
        }}
        editable
        theme={{ '--ccb-color-accent': '#0f766e' }}
        className="mi-editor"
        onSelect={(selection) => console.log('selección', selection)}
      />
      {/* ref.current?.editor permite undo(), redo(), dispatch(), insertBlock()… */}
    </>
  );
}
```

Puntos clave:

- **Controlado**: `value` + `onChange`. `defaultValue` existe para uso no controlado. Mantén la identidad del documento (`onChange` ya entrega el objeto nuevo).
- **Cambios externos de `value`**: se aplican con `document/replace`, **sin** disparar `onChange`, y añaden un paso de historial.
- **`editable`**: alterna modo edición/presentación. En edición se activa toda la UX F4–F7-C (toolbar, biblioteca, plantillas/snippets, búsqueda, ajustes, texto rico, assets, DnD puntero/teclado, resizer, atajos); con `false` es modo solo lectura.
- **`preview`**: `'desktop' | 'tablet' | 'mobile'` — ancho simulado (768/390 px) y apilado forzado en móvil.
- **`theme`**: variables CSS aplicadas inline a `.ccb-document`; `className`/`style` van al wrapper externo.
- **Estilos**: `ContentBuilder` inyecta `CONTENT_BUILDER_CSS` (`EDITOR_CSS` + `REACT_UI_CSS`) una vez (`injectStyles`, por defecto `true`); puedes pasar `injectStyles={false}` si gestionas el CSS.
- **UX F4–F7-A integrada**: toolbar contextual, biblioteca (`＋ Bloque`) con 19 bloques + custom, búsqueda, categorías y favoritos (`localStorage`, clave `ccb-library-favorites-v1`), acción `＋ Sección` (modal con 1–12 columnas), panel de ajustes declarativo, toolbar de texto rico, gestor de recursos opcional (`uploadAdapter`/`mediaLibrary`), drag & drop (bloques/columnas/filas/secciones y biblioteca), resizer de columnas, preview, i18n/RTL/autosave y atajos configurables. El detalle está en [docs/tecnica/react.md](../tecnica/react.md).
- **Bloques de la biblioteca (F5)**: `list`, `quote`, `subtitle`, `video`, `audio`, `icon`, `form`, `table`, `cards`, `stats`, `accordion` y `tabs`. Cada uno tiene `propsSchema` Zod estricto y `defaultProps` exportados (p. ej. `cardsPropsSchema`, `ICON_NAMES`). `tabs` admite hasta 8 pestañas; `table` exige filas con tantas celdas como cabeceras.
- **Ajustes declarativos (F6)**: todos los bloques incorporados tienen formulario (form/table/cards/stats/accordion/tabs incluidos); los datos se validan en el comando/export (errores de schema visibles). `Heading`, imagen, vídeo, audio y tarjetas usan `AssetField` con subida y biblioteca.
- **Assets desacoplados (F6)**: `ContentBuilder` acepta `uploadAdapter` (`{ upload(file, { kind }) => Promise<string | AssetItem>; accept?; maxSizeBytes? }`) y `mediaLibrary` (`{ list({ kind }?) => Promise<AssetItem[]> }`). Sin adaptadores solo se muestra el campo de URL. Los tipos `UploadAdapter`, `MediaLibrary`, `AssetItem`, `AssetKind`, `UploadContext` y `MediaLibraryQuery` se exportan desde el paquete.
- **Texto rico (F6)**: el bloque `text` acepta `align`, `fontSize` (10–96), `lineHeight` (0.8–4) y `letterSpacing` (-2–20) opcionales; la toolbar rica aparece al seleccionarlo y confirma con `DomEditor.commitEditing()`.
- **i18n (F7-A)**: props `locale?: 'es' | 'en'` (defecto `es`) y `messages?: Partial<Messages>` para sobrescribir textos. `I18nProvider`, `createTranslator`, `esMessages` y `enMessages` se exportan; los placeholders de `DomEditor` y las etiquetas de los 19 bloques incorporados se traducen.
- **RTL (F7-A)**: prop `dir?: 'ltr' | 'rtl'` o `document.meta.direction`; el wrapper, `.ccb-document`, el DOM y el export (`renderDocumentToStandaloneHtml(..., { dir })`) emiten `dir`. El CSS base usa propiedades lógicas.
- **Autosave (F7-A)**: `autosaveAdapter?: { save(document, { revision, source, command, signal }): Promise<void> | void; delayMs?: number }` y `onAutosaveStatus?: (state) => void` con estados `pending/saving/saved/error`; debounce por defecto 800 ms y `AbortSignal` al desmontar. No guarda en el montaje ni cambios externos de `value`.
- **Atajos (F7-A)**: `shortcuts?: { undo?, redo?, redoAlt?, duplicate?, delete?, escape? }` con valores como `'Mod+Z'`, lista para `delete` y `null` para desactivar; helpers `matchesShortcut`, `resolveShortcuts`, `DEFAULT_SHORTCUTS`.
- **Plantillas y snippets (F7-B)**: `templateAdapter` (`TemplateAdapter`) y `snippetAdapter` (`SnippetAdapter`) inyectables; por defecto adaptadores locales en `localStorage` (`ccb-user-templates-v1`, `ccb-user-snippets-v1`). Se exportan `BUILTIN_TEMPLATES`, `cloneDocument`, `createLocalTemplateAdapter`, `createLocalSnippetAdapter` y `loadSnippets` (array, JSON, `{snippets}` o URL). La UI se abre con **Plantillas**: aplicar plantilla usa `document/replace` (undo en un paso); insertar snippet usa `editor.insertBlock` (ID nuevo).
- **Plugins (F7-B)**: `definePlugin({ id, blocks?, components?, actions? })`, `plugins` prop, `PluginRegistry`, `defaultPluginRegistry`, `registerBlock(definición, componente?)`, `registerAction(acción)`, `registerPlugin(plugin)` y `resetPlugins()`. Las acciones reciben `{ editor, document, selection }` y se muestran en la toolbar si `isEnabled` es true; los bloques se añaden al registro base si no existen. Hooks/eventos: `onChange`/`onSelect` y `editor.subscribe`.
- **F7-C**: bloque `embed` (20 bloques), `icon.src` para SVG subido, pegado HTML saneado en `DomEditor`, búsqueda/reemplazo con `findDocumentText`/`replaceDocumentText` y modal integrado. Accesibilidad: navegación/DnD por teclado, `aria-live` de selección, focus trap y `:focus-visible`; documentación en [docs/tecnica/accesibilidad.md](../tecnica/accesibilidad.md).
- **Saneado**: DOMPurify por defecto en navegador; puedes sustituirlo con `sanitizeHtml`.
- **Handle por `ref`**: `{ editor, domEditor, getSelection(), select() }`.
- **SSR**: el componente renderiza un wrapper vacío en servidor y monta el editor en cliente.
- **Exportar HTML con bloques custom**: pasa el mismo `registry` a `renderDocumentToStandaloneHtml` (y `sanitizeHtml: defaultSanitizeHtml` en navegador); ambos se re-exportan desde `@conexys/content-builder`. Ejemplo real en `apps/demo/src/main.tsx`.
- El ejemplo real de integración es [`apps/demo/src/main.tsx`](../../dev/apps/demo/src/main.tsx). La demo actual (F7-C) incluye todo F4–F7-C y una auditoría axe en e2e; sus tests están en `apps/demo/e2e/demo.spec.ts` (`pnpm e2e`, 9 tests).

#### Bloque custom en React

```tsx
import { z } from 'zod';
import {
  ContentBuilder,
  builtinBlocks,
  createBlockRegistry,
  defineBlock,
  type BlockComponentProps,
} from '@conexys/content-builder';

const notice = defineBlock({
  type: 'notice',
  label: 'Aviso',
  category: 'advanced',
  propsSchema: z.strictObject({ text: z.string(), tone: z.enum(['info', 'warn']) }),
  defaultProps: { text: '', tone: 'info' },
});

const registry = createBlockRegistry(...builtinBlocks, notice);

function NoticeBlock({ block, updateProps, selected }: BlockComponentProps) {
  const tone = block.props['tone'] === 'warn' ? 'warn' : 'info';
  return (
    <aside className={selected ? 'notice is-selected' : 'notice'}>
      {String(block.props['text'] ?? '')}
      <button onClick={() => updateProps({ tone: tone === 'warn' ? 'info' : 'warn' })}>
        Cambiar tono
      </button>
    </aside>
  );
}

<ContentBuilder
  value={document}
  onChange={setDocument}
  registry={registry}
  components={{ notice: NoticeBlock }}
/>;
```

- El componente recibe `{ block, updateProps, selected, editable }`.
- Cada bloque va en un **error boundary** con fallback `.ccb-react-block-error`.
- `registry` y las claves de `components` se fijan al montar; para cambiarlos, remonta el componente.
- Detalle completo (portales, bloques opacos, estado local, límites) en [docs/tecnica/react.md](../tecnica/react.md).

### 7.3 Hooks y uso headless

```tsx
import { useContentBuilder } from '@conexys/content-builder';

function MyToolbar() {
  const builder = useContentBuilder(); // crea un Editor propio
  return (
    <div>
      <button disabled={!builder.canUndo} onClick={builder.undo}>Deshacer</button>
      <span>{builder.revision}</span>
    </div>
  );
}
```

- `useContentBuilder(options?)` devuelve `{ editor, snapshot, document, revision, canUndo, canRedo, dispatch, undo, redo, replaceDocument, createBlock, insertBlock }`.
- `useEditorState(editor)` y `useEditorSnapshot(editor)` suscriben un componente a un `Editor` existente mediante `useSyncExternalStore`.
- `editor.getSnapshot()` devuelve la misma referencia mientras no haya cambios y `editor.subscribe` notifica dispatch/undo/redo.
- `snapshot.document` es inmutable: no lo mutéis a mano; despacha comandos.

---

## 8. Persistencia y migraciones

- Guarda `JSON.stringify(editor.document)`; recarga con `parseDocument`.
- Versión actual del esquema: **1**. Cuando se publique la 2, `parseDocument` aplicará la migración automáticamente.
- Conserva el `id` del documento y los IDs de nodos: la reconciliación y la selección de F2 ya los usan; el scroll/foco de F4 también lo hará.
- `meta` es un buen sitio para `updatedAt`, `title`, `language` y datos de CMS en `meta.custom`.
- No guardes HTML como fuente de verdad; si necesitas HTML, genéralo al vuelo con el export (o guárdalo como caché derivada).

---

## 9. Lista de seguridad para integradores

- [ ] En navegador, pasa `sanitizeHtml: (html) => DOMPurify.sanitize(html, { USE_PROFILES: { html: true } })` al exportar y a `DomEditor` en modo edición (en F3 el componente lo hará por defecto).
- [ ] En Node, inyecta un saneador con DOM (JSDOM/isomorphic-dompurify) si el contenido puede venir de usuarios.
- [ ] No uses `allowRawHtml: true` con contenido no confiable.
- [ ] No confíes en URLs antes de exportar: deja que `sanitizeUrl` filtre; si validas en servidor, aplica tu propia allowlist.
- [ ] No construyas `dangerouslySetInnerHTML` con el HTML del editor sin sanearlo con DOMPurify.
- [ ] No metas el JSON del documento sin validar (`parseDocument`/`validateDocument`).
- [ ] Aplica CSP en tu app (opcional, pero recomendable) para defensa en profundidad.

---

## 10. Pruebas de tu integración

- Unitarios de tu lógica (siempre que uses el motor): `pnpm test` en el monorepo.
- Prueba de export: genera HTML, ábrelo en el navegador y comprueba secciones/columnas/móvil/tema.
- Ejemplo reproducible: `pnpm ejemplo` y abrir `docs/ejemplos/export-ejemplo.html`.
- Tests de sanitización: incluye un `text.html` con `<script>` y confirma que tu `sanitizeHtml` lo elimina.
- Para pruebas manuales detalladas, ver [docs/pruebas/00-pruebas-locales.md](../pruebas/00-pruebas-locales.md).

---

## 11. Preguntas frecuentes

**¿Puedo usar el motor sin React?** Sí: `core` no depende de React ni del DOM. El export y los comandos funcionan en Node.

**¿Puedo usar el HTML exportado en una app Vue/Svelte?** Sí; el HTML y el CSS son estándar. La capa React es solo el editor.

**¿Por qué mi texto exportado muestra `&lt;p&gt;`?** Porque no pasaste `sanitizeHtml` al export. Sin saneador, el texto se escapa por seguridad. Pasa DOMPurify (o usa el componente React en F3).

**¿Por qué desaparece mi bloque HTML en el export?** Misma razón: sin `sanitizeHtml` ni `allowRawHtml`, el bloque `html` se omite con un comentario. Es deliberado.

**¿Dónde están los estilos del editor?** El export usa `BASE_CSS`. El renderizador DOM de F2 exporta `EDITOR_CSS` (= `BASE_CSS` + reglas de edición: selección, hover, placeholders); la demo lo inyecta en un `<style>`. La hoja empaquetada para React llegará en F3.

**¿Cómo añado un bloque al registro por defecto?** Mejor crea tu registro con `createBlockRegistry(...builtinBlocks, miBloque)` y pásalo a todas las APIs. `defaultBlockRegistry` es mutable, pero un registro propio evita efectos laterales entre tests y apps.

**¿El paquete está en npm?** Todavía no. Se publicará en F8 con OK explícito de Braulio y `@conexys/content-builder`.
