# Documentación técnica — `@conexys/content-builder-core`

_Paquete interno · versión 0.1.0 · estado F1_

`packages/core` es el motor: crea documentos, aplica comandos inmutables, gestiona historial y eventos y exporta HTML. **No depende del DOM ni de React**; su única dependencia declarada es `@conexys/content-builder-schema` (que aporta `zod`).

Dependencias reales en runtime: `@conexys/content-builder-schema` (y `zod`).

```text
src/
├── errors.ts        # CommandError + códigos
├── id.ts            # createId
├── tree.ts          # localización y recorrido de nodos
├── factories.ts     # createDocument / Section / Row / Column / Block
├── commands.ts      # Command + applyCommand
├── editor.ts        # Editor (estado, historial, eventos, snapshot)
└── html/
    ├── escape.ts    # escapeHtml, sanitizeUrl, styleString
    ├── css.ts       # BASE_CSS
    ├── blocks.ts    # renderers HTML de bloques + tipos
    └── export.ts    # renderDocumentToHtml / renderDocumentToStandaloneHtml
```

---

## 1. Factories

Todas aceptan `options?: { idFactory?: () => string; registry?: BlockRegistry }`. Si no se pasa `idFactory`, se usa `createId()` (`crypto.randomUUID` con fallback). Las factories validan con Zod y lanzan `Error` si la entrada es inválida.

| Función | Init | Por defecto |
| --- | --- | --- |
| `createBlock(type, init?, options?)` | `{ id?, props?, meta? }` | props = defaults del registro + override; valida props; `id` generado |
| `createColumn(init?, options?)` | `{ id?, span?, blocks?, settings? }` | `span: 12`, `blocks: []` |
| `createRow(init?, options?)` | `{ id?, columns?, settings? }` | una columna de `span 12` |
| `createSection(init?, options?)` | `{ id?, rows?, settings? }` | una fila con una columna |
| `createDocument(init?, options?)` | `{ id?, sections?, meta? }` | una sección vacía lista para editar |

Ejemplo con IDs deterministas:

```ts
import { createBlock, createDocument } from '@conexys/content-builder-core';

let n = 0;
const idFactory = () => `id-${++n}`;

const document = createDocument({}, { idFactory });
// document.id = 'id-1'; section 'id-2'; row 'id-3'; column 'id-4'

const heading = createBlock(
  'heading',
  { id: 'title', props: { text: 'Hola', level: 1 } },
  {},
);
// { id: 'title', type: 'heading', props: { text: 'Hola', level: 1, align: 'left' } }
// (align viene de defaultProps)
```

**Notas:**

- `createBlock` mezcla `defaultProps` con `init.props` (shallow) y valida el resultado contra `propsSchema`. Claves desconocidas fallan (objetos estrictos).
- `createDocument` valida además con el registro: IDs únicos, props de todos los bloques.
- Para bloques custom, pasa tu `registry` a todas las factories y al `Editor`/export.

---

## 2. Helpers de árbol (`tree.ts`)

| Función | Devuelve |
| --- | --- |
| `findRow(document, rowId)` | `{ section, sectionIndex, row, rowIndex } \| undefined` |
| `findColumn(document, columnId)` | Lo anterior + `{ column, columnIndex }` |
| `findBlock(document, blockId)` | Lo anterior + `{ block, blockIndex }` |
| `collectDocumentIds(document)` | `Set<string>` con todos los IDs (documento incluido) |
| `listNodeIds(node)` | `string[]` de un subárbol en orden de lectura (puede incluir duplicados; útil para comprobar unicidad) |
| `collectNodeIds(node)` | `Set<string>` de un subárbol (sección, fila, columna o bloque) |
| `listBlocks(document)` | `Block[]` en orden de lectura |

Son lecturas; no modifican el documento. Útiles para resaltar selección, depurar o construir índices.

---

## 3. Comandos

### 3.1 Firma

```ts
applyCommand(document: Document, command: Command, options?: { registry?: BlockRegistry }): Document;
```

- **Pura**: no muta `document`; devuelve uno nuevo o **la misma referencia** si es no-op.
- Valida las invariantes afectadas y lanza `CommandError` si algo no es aplicable.
- `options.registry` se usa para validar props de bloques insertados/actualizados y para `document/replace`.

### 3.2 Tabla de comandos

| `type` | Campos | Comportamiento | Errores típicos |
| --- | --- | --- | --- |
| `document/replace` | `document` | Valida el documento completo (estructura + registro) y lo devuelve parseado | `INVALID_VALUE` |
| `section/insert` | `section`, `index?` (fin) | Inserta sección validada; IDs del subárbol libres | `INVALID_VALUE`, `INVALID_INDEX`, `LIMIT` |
| `section/remove` | `sectionId` | Elimina la sección | `NOT_FOUND` |
| `section/move` | `sectionId`, `toIndex` | Mueve a índice final `0..len-1` | `NOT_FOUND`, `INVALID_INDEX` |
| `section/update` | `sectionId`, `settings: SectionSettings \| null` | Reemplaza ajustes; `null` los elimina | `INVALID_VALUE`, `NOT_FOUND` |
| `row/insert` | `sectionId`, `row`, `index?` | Inserta fila validada (incluye props de sus bloques) | `NOT_FOUND`, `INVALID_VALUE`, `INVALID_INDEX`, `LIMIT` |
| `row/remove` | `rowId` | Elimina la fila (la sección puede quedar sin filas) | `NOT_FOUND` |
| `row/move` | `rowId`, `toSectionId?`, `toIndex` | Mueve a otra sección o dentro de la misma; índice final | `NOT_FOUND`, `INVALID_INDEX` |
| `row/update` | `rowId`, `settings: RowSettings \| null` | Reemplaza/limpia ajustes | `INVALID_VALUE`, `NOT_FOUND` |
| `row/set-spans` | `rowId`, `spans: Array<{ columnId, span }>` | Actualiza uno o varios anchos de columna de la fila en un solo paso atómico (usado por el resizer) | `NOT_FOUND`, `INVALID_VALUE`, `ROW_CAPACITY` |
| `column/insert` | `rowId`, `column`, `index?` | Inserta si hay hueco (nº columnas ≤ 12 y suma ≤ 12) | `NOT_FOUND`, `INVALID_VALUE`, `ROW_CAPACITY`, `INVALID_INDEX` |
| `column/remove` | `columnId` | Elimina; falla si es la última de la fila | `NOT_FOUND`, `LAST_COLUMN` |
| `column/move` | `columnId`, `toRowId?`, `toIndex` | Mueve dentro o entre filas comprobando capacidad | `NOT_FOUND`, `ROW_CAPACITY`, `INVALID_INDEX` |
| `column/update` | `columnId`, `span?`, `settings?: ColumnSettings \| null` | Cambia span y/o ajustes; si no se pasa `settings`, conserva las actuales | `NOT_FOUND`, `INVALID_VALUE`, `ROW_CAPACITY` |
| `block/insert` | `columnId`, `block`, `index?` | Inserta bloque validado | `NOT_FOUND`, `INVALID_VALUE`, `INVALID_INDEX`, `LIMIT` |
| `block/remove` | `blockId` | Elimina bloque | `NOT_FOUND` |
| `block/move` | `blockId`, `toColumnId`, `toIndex` | Mueve dentro o entre columnas; índice final | `NOT_FOUND`, `INVALID_INDEX` |
| `block/duplicate` | `blockId`, `newId`, `toColumnId?`, `toIndex?` | Copia profunda con nuevo ID; por defecto tras el original en su columna (o al final del destino) | `NOT_FOUND`, `INVALID_VALUE`, `INVALID_INDEX`, `LIMIT` |
| `block/update` | `blockId`, `props?`, `meta?: BlockMeta \| null` | Mezcla `props` (shallow) y valida; `meta: null` la elimina; sin campos es no-op | `NOT_FOUND`, `INVALID_VALUE` |

Detalles importantes:

- **Índices de inserción**: `index` va de `0` a `longitud` (inclusive; `longitud` = al final). Por defecto, al final.
- **Índices de movimiento**: `toIndex` es el índice **final** tras extraer el nodo. Rango `0..longitud_destino_tras_extraer`.
- **No-op**: `section/move` al mismo índice y `block/update` sin `props` ni `meta` devuelven la misma referencia del documento.
- **Duplicar**: `newId` es obligatorio en el comando; debe ser válido y libre. El bloque copiado se clona con `structuredClone` (props anidados incluidos). `meta` también se copia.
- **Actualizar props**: es un merge superficial (`{ ...block.props, ...command.props }`); las claves con valor `null` no se eliminan automáticamente (usa `undefined` o un valor válido según el esquema). Los objetos anidados se reemplazan completos.
- **Actualizar ajustes** (sección/fila/columna): se **reemplaza** el objeto completo, no se mezcla. Envía el objeto entero o `null` para limpiar.
- **Límites**: se comprueban al insertar/duplicar (`LIMIT` en secciones/filas/bloques, `ROW_CAPACITY` en columnas). Mover no aumenta el número de nodos.
- **Inmutabilidad**: las ramas no afectadas se comparten; las modificadas se recrean. Los objetos insertados provienen de la salida de Zod (nuevos), salvo en movimientos, donde se reutiliza el nodo ya existente.

### 3.3 `CommandError`

```ts
class CommandError extends Error {
  readonly code: CommandErrorCode;
}

type CommandErrorCode =
  | 'NOT_FOUND'      // no existe el nodo/destino
  | 'INVALID_INDEX'  // índice fuera de rango
  | 'INVALID_VALUE'  // nodo/ajustes/props/ID inválidos o duplicados
  | 'ROW_CAPACITY'   // la fila superaría 12 columnas de ancho o 12 columnas
  | 'LAST_COLUMN'    // no se puede borrar la única columna de una fila
  | 'LIMIT';         // límite de secciones/filas/bloques
```

Ejemplo de captura selectiva:

```ts
import { CommandError } from '@conexys/content-builder-core';

try {
  editor.dispatch({ type: 'column/remove', columnId: 'c1' });
} catch (error) {
  if (error instanceof CommandError && error.code === 'LAST_COLUMN') {
    // ofrecer borrar la fila en su lugar
  } else {
    throw error;
  }
}
```

---

## 4. `Editor`

```ts
interface EditorOptions {
  registry?: BlockRegistry;  // por defecto: defaultBlockRegistry
  historyLimit?: number;     // por defecto 100; 0 desactiva; entero ≥ 0
  idFactory?: () => string;  // por defecto: createId
}

class Editor {
  constructor(initial?: Document, options?: EditorOptions);

  readonly document: Document;
  readonly registry: BlockRegistry;
  readonly revision: number;
  readonly canUndo: boolean;
  readonly canRedo: boolean;

  getSnapshot(): EditorSnapshot;
  subscribe(listener: EditorListener): () => void;

  dispatch(command: Command): Document;
  undo(): boolean;
  redo(): boolean;

  replaceDocument(document: Document): Document;
  createId(): string;
  createBlock(type: string, init?: BlockInit): Block;
  insertBlock(columnId: string, type: string, init?: BlockInit, index?: number): Block;
}

interface EditorSnapshot {
  document: Document;
  canUndo: boolean;
  canRedo: boolean;
  revision: number;
}

interface EditorChangeEvent extends EditorSnapshot {
  previousDocument: Document;
  command: Command | undefined;      // undefined en undo/redo
  source: 'dispatch' | 'undo' | 'redo';
}
```

Comportamiento:

- **Constructor**: si no se pasa documento, crea uno con `createDocument` usando el registro y la fábrica de IDs. Si el documento es inválido/no migra, lanza `Error('Documento inicial inválido: …')`. Valida/migra con `safeParseDocument`.
- **`dispatch`**: aplica el comando; si es no-op, no toca historial ni emite. En caso contrario: apila el documento anterior en `past`, limpia `future`, actualiza `document`, incrementa `revision`, refresca snapshot y emite.
  - Si un comando lanza `CommandError`, el estado no cambia (el error ocurre antes de tocar el estado).
- **`undo`/`redo`**: mueven snapshots entre pilas; devuelven `false` si no hay nada. Emiten con `command: undefined` y `source` correspondiente. No recortan `future`/`past` a `historyLimit` de más: los helpers de apilado respetan el límite.
- **`historyLimit`**: 0 desactiva el historial (`canUndo/canRedo` siempre `false`). Si se supera, se descarta el paso más antiguo. Los redo también se limitan.
- **`getSnapshot`**: devuelve **siempre la misma referencia** mientras no cambie el estado. Ideal para `useSyncExternalStore`.
- **`subscribe`**: añade el listener y devuelve función de baja. Se notifica a una copia de la lista (puedes desuscribirte dentro del listener). Si un listener lanza, la excepción se propaga y los listeners restantes no se ejecutan; el estado ya está actualizado.
- **`createBlock`**: usa el registro y la fábrica del editor; no despacha.
- **`insertBlock`**: crea el bloque y despacha `block/insert`; devuelve el bloque creado (útil para seleccionarlo en F4).
- **`replaceDocument`**: despacha `document/replace` (valida y genera historial).

### 4.1 Ejemplo

```ts
import { Editor, createColumn, createRow, createSection } from '@conexys/content-builder-core';

const editor = new Editor(undefined, { historyLimit: 50 });

const unsubscribe = editor.subscribe((event) => {
  console.log(event.source, event.revision, event.canUndo, event.canRedo);
  render(event.document); // tu UI
});

const columnId = editor.document.sections[0]!.rows[0]!.columns[0]!.id;
const block = editor.insertBlock(columnId, 'heading', {
  props: { text: 'Hola mundo', level: 1 },
});

editor.dispatch({ type: 'block/update', blockId: block.id, props: { text: 'Nuevo título' } });
editor.undo(); // vuelve a "Hola mundo"
editor.redo(); // vuelve a "Nuevo título"

unsubscribe();
```

### 4.2 Integración con React (avance de F3)

Mientras llega el hook oficial, el editor ya cumple el contrato de `useSyncExternalStore`:

```tsx
import { useCallback, useSyncExternalStore } from 'react';
import { Editor } from '@conexys/content-builder-core';

function useEditor(editor: Editor) {
  const subscribe = useCallback((onStoreChange: () => void) => editor.subscribe(onStoreChange), [editor]);
  return useSyncExternalStore(subscribe, () => editor.getSnapshot(), () => editor.getSnapshot());
}
```

El snapshot puede usarse tal cual en render; los cambios de estado cambian la referencia.

---

## 5. Export HTML

### 5.1 API

```ts
import {
  BASE_CSS,
  renderDocumentToHtml,
  renderDocumentToStandaloneHtml,
} from '@conexys/content-builder-core';

interface HtmlExportOptions {
  registry?: BlockRegistry;
  sanitizeHtml?: (html: string) => string;
  allowRawHtml?: boolean;
  renderers?: Readonly<Record<string, BlockHtmlRenderer>>;
}

interface StandaloneHtmlOptions extends HtmlExportOptions {
  title?: string;
  lang?: string;
  theme?: Readonly<Record<string, string>>;
}

function renderDocumentToHtml(document: Document, options?: HtmlExportOptions): string;
function renderDocumentToStandaloneHtml(document: Document, options?: StandaloneHtmlOptions): string;
```

| Opción | Efecto |
| --- | --- |
| `registry` | Registro para validar y resolver tipos. Debe incluir los bloques custom del documento. |
| `sanitizeHtml` | Saneador de HTML (DOMPurify). Se aplica a `text.html` y `html.html`. |
| `allowRawHtml` | Emite `html.html` sin sanear (inseguro). Tiene prioridad sobre `sanitizeHtml` para el bloque `html`. |
| `renderers` | Añade o sustituye renderers por tipo de bloque. |
| `title` (standalone) | `<title>`; si no, `meta.title`; si no, `Documento`. |
| `lang` (standalone) | `<html lang>`; si no, `meta.language`; si no, `es`. Se valida contra `^[a-zA-Z]{2,8}(-[a-zA-Z0-9]{1,8})*$`; si no coincide, `es`. |
| `theme` (standalone) | Variables CSS extra en `:where(.ccb-document)`. Claves `--nombre`; valores sin `;{}<>`. |

- `renderDocumentToHtml` **no** incluye `<style>`; para incrustar, añade tú `BASE_CSS` (o incluye el CSS una vez en tu página).
- `renderDocumentToStandaloneHtml` incluye `BASE_CSS` en `<head>` y un bloque `<style data-ccb="theme">` si hay tema.
- Ambas validan antes de renderizar y lanzan `Error('No se puede exportar un documento inválido: ruta: mensaje')`.

### 5.2 Salida (resumen)

```html
<div class="ccb-document">
  <section class="ccb-section" data-ccb-id="s1" style="background:#f9fafb">
    <div class="ccb-section__inner" style="max-width:900px;padding:20px 0px 20px 0px">
      <div class="ccb-row ccb-row--stack" data-ccb-id="r1" style="gap:20px;align-items:center">
        <div class="ccb-column" data-ccb-id="c1" data-ccb-span="6" style="flex:6 1 0">
          <div class="ccb-block ccb-block--text" data-ccb-id="b1" data-ccb-type="text">
            <p>Hola <strong>mundo</strong></p>
          </div>
        </div>
      </div>
    </div>
  </section>
</div>
```

- La columna usa `flex: <span> 1 0` (crecer proporcional al span, encoger 1, base 0).
- `stackOnMobile` (por defecto `true`) añade `ccb-row--stack`; la media query `max-width: 767px` apila con `flex: 0 0 100% !important`.
- Sección: `background`/`color` en el `<section>`; `max-width`/padding en `.ccb-section__inner`. `tag` cambia la etiqueta (`article`, `header`, `div`…).
- Cada bloque va envuelto en `.ccb-block.ccb-block--<tipo>` con `data-ccb-id` y `data-ccb-type`.
- Imagen: `<figure class="ccb-image ccb-image--center|left|right">` con `<img loading="lazy" decoding="async">`, `<figcaption>` opcional y `<a target="_blank" rel="noopener noreferrer">` si hay `href` válido. Sin `src` válido, el bloque no se emite.
- Botón: `<a class="ccb-button ccb-button--variant">` o `<span>` si no hay URL válida; alineación con `justify-content` en el wrapper.
- Separador: `<hr>` con `border-top-style` y color validado.
- Espaciador: `<div aria-hidden="true" style="height:Npx">`.
- HTML libre: wrapper `.ccb-block--html` con el HTML saneado; sin `sanitizeHtml` (y sin `allowRawHtml`) se emite un comentario y se omite.
- Renderer ausente para un tipo registrado: `<!-- ccb: sin renderer para el tipo "x" -->`.

### 5.3 CSS base

`BASE_CSS` es una constante string con variables y reglas `:where(.ccb-document)` y `.ccb-*`:

- Variables: `--ccb-color-text`, `--ccb-color-heading`, `--ccb-color-muted`, `--ccb-color-border`, `--ccb-color-accent`, `--ccb-color-accent-contrast`, `--ccb-font-body`, `--ccb-font-heading`, `--ccb-content-width`, `--ccb-radius`, `--ccb-column-gap`.
- Reglas para secciones, filas, columnas, texto enriquecido, encabezados h1–h6, imagen, botón, separador, espaciador y responsive.
- `BASE_CSS` no incluye estilos específicos de ningún consumidor.

### 5.4 Seguridad

> Regla de oro: **nunca** pases `allowRawHtml: true` con contenido de usuarios. Para texto enriquecido, inyecta DOMPurify en `sanitizeHtml`.

```ts
// Navegador
import DOMPurify from 'dompurify';
import { renderDocumentToStandaloneHtml } from '@conexys/content-builder-core';

const html = renderDocumentToStandaloneHtml(document, {
  sanitizeHtml: (dirty) => DOMPurify.sanitize(dirty, { USE_PROFILES: { html: true } }),
});
```

En Node, DOMPurify necesita un DOM (p. ej. JSDOM o `isomorphic-dompurify`). Si solo exportas contenido de confianza generado por ti (sin `text.html` ni `html`), no necesitas saneador.

- `escapeHtml` escapa `& < > " '`.
- `sanitizeUrl` permite `http`, `https`, `mailto`, `tel` y relativas; `data:image/(png|jpe?g|gif|webp);base64` solo si `allowDataImage` (se usa en `src` de imagen). Bloquea `javascript:` aunque venga con mayúsculas, controles o entidades HTML.
- `escapeAttribute` = `escapeHtml`.

---

## 6. Renderers

```ts
interface BlockRenderContext {
  sanitizeRichText(html: string): string;
  sanitizeHtml?: (html: string) => string;
  allowRawHtml: boolean;
}

type BlockHtmlRenderer = (block: Block, context: BlockRenderContext) => string;
```

- `builtinHtmlRenderers`: `text`, `heading`, `image`, `button`, `divider`, `spacer`, `html`.
- `renderers` en `HtmlExportOptions` se mezcla sobre los incorporados (`{ ...builtin, ...options.renderers }`), por tipo.
- El renderer devuelve HTML completo del bloque (wrapper incluido). Si devuelve `''`, el bloque se omite del documento.
- `columnFlexValue(span)` está exportado como utilidad (`"${safeSpan} 1 0"`).

---

## 7. Recetas

### 7.1 Crear un documento con contenido

```ts
import {
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
} from '@conexys/content-builder-core';

const document = createDocument({
  id: 'landing',
  meta: { title: 'Landing', language: 'es' },
  sections: [
    createSection({
      id: 'hero',
      settings: { maxWidth: 960, background: '#f8fafc' },
      rows: [
        createRow({
          id: 'hero-row',
          columns: [
            createColumn({
              id: 'hero-copy',
              span: 7,
              blocks: [
                createBlock('heading', {
                  id: 'hero-title',
                  props: { text: 'Tu producto', level: 1 },
                }),
                createBlock('text', {
                  id: 'hero-text',
                  props: { html: '<p>Explica <strong>qué hace</strong>.</p>' },
                }),
                createBlock('button', {
                  id: 'hero-cta',
                  props: { label: 'Probar', href: '/signup', variant: 'primary' },
                }),
              ],
            }),
            createColumn({
              id: 'hero-media',
              span: 5,
              blocks: [
                createBlock('image', {
                  id: 'hero-img',
                  props: { src: '/hero.png', alt: 'Captura del producto' },
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ],
});
```

### 7.2 Mover un bloque a otra columna

```ts
editor.dispatch({
  type: 'block/move',
  blockId: 'hero-cta',
  toColumnId: 'hero-media',
  toIndex: 0,
});
```

### 7.3 Duplicar un bloque

```ts
editor.dispatch({
  type: 'block/duplicate',
  blockId: 'hero-title',
  newId: 'hero-title-2',
  toColumnId: 'hero-copy',
  toIndex: 1,
});
```

> `newId` es obligatorio. En F4 se añadirá un atajo en `Editor` para generarlo con `idFactory`.

### 7.4 Bloque custom de extremo a extremo

```ts
import { z } from 'zod';
import {
  builtinBlocks,
  createBlockRegistry,
  defineBlock,
  type Block,
  type BlockRegistry,
} from '@conexys/content-builder-schema';
import {
  createBlock,
  renderDocumentToHtml,
  type BlockHtmlRenderer,
} from '@conexys/content-builder-core';

const callout = defineBlock({
  type: 'callout',
  label: 'Aviso',
  category: 'advanced',
  propsSchema: z.strictObject({ tone: z.enum(['info', 'warn']), text: z.string() }),
  defaultProps: { tone: 'info', text: '' },
});

const registry: BlockRegistry = createBlockRegistry(...builtinBlocks, callout);

const renderCallout: BlockHtmlRenderer = (block: Block, context) => {
  const props = block.props as { tone?: string; text?: string };
  const tone = props.tone === 'warn' ? 'warn' : 'info';
  const text = context.sanitizeRichText(props.text ?? '');
  return `<div class="ccb-block ccb-block--callout ccb-callout ccb-callout--${tone}" data-ccb-id="${block.id}" data-ccb-type="callout">${text}</div>`;
};

const document = createDocument(
  {
    id: 'doc',
    sections: [
      {
        id: 's1',
        rows: [
          {
            id: 'r1',
            columns: [
              {
                id: 'c1',
                span: 12,
                blocks: [createBlock('callout', { id: 'b1', props: { text: 'Hola' } }, { registry })],
              },
            ],
          },
        ],
      },
    ],
  },
  { registry },
);

const html = renderDocumentToHtml(document, {
  registry,
  renderers: { callout: renderCallout },
  sanitizeHtml: (value) => value, // ejemplo: usa DOMPurify en producción
});
```

Recuerda:
- El registro debe pasarse a `createBlock`, `createDocument`, `Editor` y export.
- El renderer recibe el contexto de saneado; respétalo.
- Para `validateDocument` sobre el documento, pasa `{ registry }`.

---

## 8. Limitaciones conocidas de F1

- Sin selección, foco ni estado de UI; sin DOM.
- Sin atajo de duplicado en `Editor` (solo comando con `newId`).
- Historial por snapshots: coste O(profundidad) por paso, acotado a 100.
- Las props de bloque en el documento no se normalizan al validar; los defaults solo se aplican en factories.
- `block/update` hace merge superficial; no hay parche profundo.
- `column/insert` no reequilibra anchos: si no cabe, falla con `ROW_CAPACITY`.
- `row/remove` puede dejar una sección sin filas (documento válido).
- Export: sin CSS para estados de editor (solo presentación); el texto sin `sanitizeHtml` se escapa; bloque `html` omitido.
- Los paquetes internos exportan `src/` en `exports` (se corrige en F8).

---

## 9. Tests

`test/` (88 tests):

| Archivo | Cobertura funcional |
| --- | --- |
| `factories.test.ts` (19) | defaults, IDs, validaciones, límites, documento por defecto |
| `commands.test.ts` (24) | todos los comandos (incluido `row/set-spans`), errores, no-ops, inmutabilidad, límites |
| `editor.test.ts` (12) | dispatch, undo/redo, límite de historial, eventos, suscripción, registro custom, `createId` |
| `escape.test.ts` (5) | escape HTML, `sanitizeUrl` (entidades, esquemas, data:image), `styleString` |
| `html-export.test.ts` (13) | render de bloques/ajustes, sanitizadores, URLs, custom renderers, standalone, tema, `dir` RTL en fragmento/standalone |
| `blocks-extra.test.ts` (15) | renderers de list, quote, subtitle, video/audio, icon/SVG, embed, form, table, cards, stats, accordion y tabs; URLs peligrosas; estilos F6 de `text` |

Cobertura medida (29-12-2026): **96,68 % statements, 90,12 % ramas, 98,2 % funciones, 98,34 % líneas**. 20 bloques incorporados con renderer HTML propio (`builtinHtmlRenderers`) y CSS en `BASE_CSS`. `renderText` aplica `align`/`fontSize`/`lineHeight`/`letterSpacing` cuando son válidos; sin saneador, el HTML de texto se escapa. `HtmlExportOptions.dir` y `meta.direction` emiten `dir` en `.ccb-document` y en `<html>` standalone. `renderIcon` usa `src` seguro si existe (`ccb-icon--custom`); `renderEmbed` emite iframe saneado con proporción.

```bash
pnpm --filter @conexys/content-builder-core test
pnpm --filter @conexys/content-builder-core test:coverage
pnpm --filter @conexys/content-builder-core build
```
