# Documentación técnica — `@conexys/content-builder-schema`

_Paquete interno · versión 0.1.0 · estado F1_

`packages/schema` contiene el **modelo de datos** y su validación. No conoce el DOM, los comandos ni el HTML de salida.

```text
src/
├── primitives.ts   # constantes, IDs, colores, clases, espaciado
├── blocks.ts       # definiciones de bloque, props Zod y BlockRegistry
├── document.ts     # secciones/filas/columnas/documento + validación
├── migrations.ts   # versionado y migraciones
└── index.ts        # re-exporta todo
```

Dependencia de runtime: **`zod` 4.6.x** (única).

---

## 1. Modelo

### 1.1 Documento

```ts
interface Document {
  version: number;          // entero ≥ 1; actual: 1
  id: string;               // único en todo el documento
  sections: Section[];      // máx. 1000
  meta?: DocumentMeta;
}

interface DocumentMeta {
  title?: string;           // máx. 300
  language?: string;        // máx. 35 (BCP-47 recomendado)
  createdAt?: string;       // máx. 40 (ISO recomendado)
  updatedAt?: string;
  custom?: Record<string, unknown>; // datos de integración (CMS, tags…)
}
```

`version` es obligatorio. Un documento sin versión válida se trata como versión 0 y falla con `DocumentVersionError` (no hay migración 0→1).

### 1.2 Sección

```ts
interface Section {
  id: string;
  rows: Row[];              // máx. 200
  settings?: SectionSettings;
}

interface SectionSettings {
  label?: string;           // nombre para el panel de estructura
  tag?: 'section' | 'article' | 'aside' | 'header' | 'footer' | 'main' | 'div';
  maxWidth?: number;        // px, entero 0..4000; se aplica al contenedor interior
  padding?: Spacing;        // px
  background?: string;      // color CSS seguro
  textColor?: string;       // color CSS seguro
  className?: string;       // una o varias clases CSS
}
```

### 1.3 Fila

```ts
interface Row {
  id: string;
  columns: Column[];        // 1..12
  settings?: RowSettings;
}

interface RowSettings {
  gap?: number;             // px, 0..200 (separación entre columnas)
  alignItems?: 'start' | 'center' | 'end' | 'stretch';
  justifyContent?: 'start' | 'center' | 'end' | 'space-between';
  stackOnMobile?: boolean;  // por defecto true (comportamiento del export)
  padding?: Spacing;
  background?: string;
  className?: string;
}
```

**Invariante**: `sum(columns[i].span) ≤ 12`. Puede ser menor de 12; no se exige exactamente 12.

### 1.4 Columna

```ts
interface Column {
  id: string;
  span: number;             // entero 1..12
  blocks: Block[];          // máx. 500
  settings?: ColumnSettings;
}

interface ColumnSettings {
  padding?: Spacing;
  verticalAlign?: 'start' | 'center' | 'end';
  className?: string;
}
```

### 1.5 Bloque

```ts
interface Block {
  id: string;
  type: string;             // ^[a-z][a-z0-9-]*$, máx. 64
  props: Record<string, unknown>; // validado por la definición del tipo
  meta?: { label?: string };      // máx. 120
}
```

`blockSchema` solo comprueba la forma (`id`, `type`, `props` como registro, `meta`). Las **props** se validan en `validateDocument` contra el registro de bloques.

### 1.6 Primitivas

| Esquema | Regla |
| --- | --- |
| `idSchema` | `[A-Za-z0-9_-]{1,128}` |
| `CSS_COLOR_PATTERN` | hex 3/4/6/8, `rgb()/rgba()/hsl()/hsla()` con caracteres numéricos, o nombre alfabético |
| `classNameSchema` | tokens `[A-Za-z_-][A-Za-z0-9_-]*` separados por espacios |
| `spacingSchema` | `{ top?, right?, bottom?, left? }` enteros/numbers 0..2000 px |
| `GRID_COLUMNS` | `12` |
| `DOCUMENT_SCHEMA_VERSION` | `1` |

Los colores no admiten `url()`, `;`, llaves ni paréntesis arbitrarios; las clases no admiten comillas ni caracteres raros.

### 1.7 Límites

| Nodo | Máximo |
| --- | --- |
| Secciones por documento | 1000 |
| Filas por sección | 200 |
| Columnas por fila | 12 |
| Bloques por columna | 500 |
| Textos de títulos/etiquetas | 120–500 según campo |
| `text.html` | 100 000 caracteres |
| `html.html` | 200 000 caracteres |
| `src`/`href` | 2048 caracteres |

Los límites están en Zod y en los comandos (`CommandError` con código `LIMIT`, `ROW_CAPACITY`, `LAST_COLUMN`).

---

## 2. Registro de bloques

### 2.1 `BlockDefinition`

```ts
interface BlockDefinition<Props = unknown> {
  type: string;                     // clave única
  label: string;                    // etiqueta visible (i18n en F7)
  category: 'basic' | 'media' | 'layout' | 'advanced';
  description?: string;
  propsSchema: z.ZodType<Props>;
  defaultProps: Props;
}
```

`defineBlock(definition)` es un helper que conserva la inferencia de `Props` y devuelve `BlockDefinition<unknown>` para poder guardarlo en el registro.

### 2.2 `BlockRegistry`

```ts
class BlockRegistry {
  constructor(definitions?: readonly BlockDefinition<unknown>[]);
  register(definition: BlockDefinition<unknown>): this; // lanza si el tipo ya existe
  get(type: string): BlockDefinition<unknown> | undefined;
  has(type: string): boolean;
  list(): BlockDefinition<unknown>[];  // orden de registro
  get size(): number;
}

createBlockRegistry(...definitions): BlockRegistry;
defaultBlockRegistry; // contiene builtinBlocks
```

- `register` falla con `El tipo de bloque "x" ya está registrado` si se duplica.
- `defaultBlockRegistry` es un registro **mutable** exportado por conveniencia; para apps, crea el tuyo con `createBlockRegistry(...builtinBlocks, miBloque)` y pásalo a `Editor`, `createDocument` y `export` para evitar efectos laterales entre tests.
- `builtinBlocks` contiene las 20 definiciones (7 de F1 + 12 de la biblioteca F5 + `embed` de F7-C).

### 2.3 Bloques incorporados (F1 + F5)

| Tipo | Label | Categoría | Props (`strictObject`) | Defaults |
| --- | --- | --- | --- | --- |
| `text` | Texto | basic | `html: string` (≤100 000), `align?`, `fontSize?` (10–96), `lineHeight?` (0.8–4), `letterSpacing?` (-2–20) | `{ html: '' }` |
| `heading` | Título | basic | `text: string` (≤500), `level: 1\|2\|3\|4\|5\|6`, `align?: 'left'\|'center'\|'right'` | `{ text: 'Título', level: 2, align: 'left' }` |
| `image` | Imagen | media | `src: string` (≤2048), `alt?`, `caption?`, `href?` (≤2048), `align?` | `{ src: '', alt: '', align: 'center' }` |
| `button` | Botón | basic | `label: string` (≤200), `href: string` (≤2048), `variant?: 'primary'\|'secondary'\|'outline'`, `align?`, `newTab?: boolean` | `{ label: 'Botón', href: '#', variant: 'primary', align: 'left' }` |
| `divider` | Separador | layout | `style?: 'solid'\|'dashed'\|'dotted'`, `color?: CSS color` | `{ style: 'solid' }` |
| `spacer` | Espaciador | layout | `height: number` entero 0..500 | `{ height: 32 }` |
| `html` | HTML | advanced | `html: string` (≤200 000) | `{ html: '' }` |

Los esquemas de props se exportan con sus tipos: `textPropsSchema`/`TextProps`, `headingPropsSchema`/`HeadingProps`, `imagePropsSchema`/`ImageProps`, `buttonPropsSchema`/`ButtonProps`, `dividerPropsSchema`/`DividerProps`, `spacerPropsSchema`/`SpacerProps`, `rawHtmlPropsSchema`/`RawHtmlProps`.

**Estilos de texto (F6):** `align`, `fontSize`, `lineHeight` y `letterSpacing` son opcionales y aditivos; `renderText` (core) los aplica al wrapper con estilos inline validados. No cambia la versión del documento.

**Biblioteca F5 (12 bloques nuevos; 19 en total) + `embed` F7-C:**

| Tipo | Label | Categoría | Props (`strictObject`) | Notas |
| --- | --- | --- | --- | --- |
| `list` | Lista | basic | `items: string[]` (≤50), `ordered?`, `align?` | `items` puede ser vacío (renderer omite) |
| `quote` | Cita | basic | `text` (≤2000), `cite?` (≤200), `align?` | |
| `subtitle` | Título con subtítulo | basic | `title` (≤300), `subtitle` (≤500), `align?` | |
| `video` | Vídeo | media | `src` (≤2048), `title?`, `caption?`, `aspectRatio?: 16:9\|4:3\|1:1` | YouTube/Vimeo se convierten a iframe; resto `<video>` |
| `audio` | Audio | media | `src` (≤2048), `title?`, `caption?` | `<audio controls>` |
| `icon` | Icono | media | `name: ICON_NAMES`, `size` 16..128, `color?`, `align?`, `src?` | 12 SVG propios; `src` seguro muestra `<img>` |
| `embed` | Embed | advanced | `src` (≤2048), `title?`, `aspectRatio?: 16:9\|4:3\|1:1\|21:9` | iframe saneado (F7-C) |
| `form` | Formulario | advanced | `title?`, `fields[]` (1..12), `submitLabel` (≤80), `action?` (≤2048) | Campo `{ label, type: text\|email\|tel\|textarea, required? }` |
| `table` | Tabla | layout | `headers[]` (1..10), `rows[][]`, `caption?` | `superRefine`: cada fila con el mismo nº de celdas que cabeceras |
| `cards` | Tarjetas | layout | `columns: 2\|3\|4`, `items[]` (1..12) | Item `{ title, text, image?, href? }` |
| `stats` | Cifras | layout | `items[]` (1..8) | Item `{ value, label }` |
| `accordion` | Acordeón | advanced | `items[]` (1..12) | Item `{ title, content }` |
| `tabs` | Pestañas | advanced | `tabs[]` (1..8) | Item `{ title, content }` |

Los esquemas y tipos de props se exportan con el nombre del bloque (`listPropsSchema`/`ListProps`, `videoPropsSchema`/`VideoProps`, `formFieldSchema`/`FormField`, `statsPropsSchema`/`StatsProps`, etc.). `ICON_NAMES`/`iconNameSchema`/`IconName` también se exportan.

**Los defaults no se aplican al validar**: `validateDocument` valida lo presente. Los rellena `createBlock` (core) a partir de `defaultProps` + override. Un `props` válido puede omitir campos opcionales; los esquemas no los exigen.

### 2.4 Registro de un bloque custom

```ts
import { z } from 'zod';
import {
  builtinBlocks,
  createBlockRegistry,
  defineBlock,
} from '@conexys/content-builder-schema';

const callout = defineBlock({
  type: 'callout',
  label: 'Aviso',
  category: 'advanced',
  description: 'Recuadro de aviso',
  propsSchema: z.strictObject({
    tone: z.enum(['info', 'warn']).optional(),
    text: z.string().max(500),
  }),
  defaultProps: { tone: 'info', text: '' },
});

const registry = createBlockRegistry(...builtinBlocks, callout);
```

Para crear y renderizar el bloque en core necesitarás:
- `createBlock('callout', { props: { text: 'Hola' } }, { registry })`;
- un renderer HTML (ver [core.md](core.md#7-recetas)) y pasarlo en `renderDocumentToHtml(doc, { registry, renderers })`;
- en F3/F5, su componente React y panel de ajustes.

---

## 3. Validación

### 3.1 `validateDocument(input, { registry? })`

Devuelve un resultado discriminado:

```ts
type ValidationResult =
  | { success: true; data: Document }
  | { success: false; error: z.ZodError };
```

Comprueba, en este orden:
1. Estructura completa (`documentSchema`): objetos estrictos, tipos, longitudes, límites de arrays.
2. IDs únicos en todo el árbol (documento incluido).
3. Suma de `span` por fila ≤ 12.
4. Para cada bloque: existe en el registro y `props` pasa el esquema del tipo. Los issues de props se reportan con la ruta completa (`sections.0.rows.0.columns.0.blocks.0.props.level`).

No modifica ni migra la entrada. `data` es el objeto parseado por Zod (sin claves desconocidas, porque los objetos son estrictos).

### 3.2 `safeParseDocument(input, { registry? })`

```ts
type SafeParseDocumentResult =
  | { success: true; data: Document }
  | { success: false; error: Error }; // ZodError | DocumentVersionError
```

1. `migrateDocument(input)`.
2. `validateDocument(...)`.
3. Nunca lanza.

### 3.3 `parseDocument(input, { registry? })`

Igual que `safeParseDocument` pero lanza el error (`ZodError` o `DocumentVersionError`). `documentSchema` está exportado por si necesitas validar solo la forma (sin registro de bloques ni props).

### 3.4 Ejemplo de issue

```ts
const result = validateDocument({
  version: 1,
  id: 'doc',
  sections: [/* … */],
});
if (!result.success) {
  console.error(result.error.issues);
  // [{ code: 'custom', path: ['sections', 0, 'rows', 0, 'columns', 0, 'blocks', 0, 'props', 'level'], message: '…' }]
}
```

---

## 4. Versión y migraciones

### 4.1 Contrato

```ts
type DocumentMigration = (input: Record<string, unknown>) => Record<string, unknown>;
const documentMigrations: Readonly<Record<number, DocumentMigration>> = {};
```

- La clave es la **versión de origen**: `documentMigrations[1]` transforma de 1 → 2.
- La migración debe devolver el documento con `version` incrementada.
- `migrateDocument` itera hasta `DOCUMENT_SCHEMA_VERSION`.
- Versión futura (`> actual`) → `DocumentVersionError`.
- Versión sin migración (p. ej. 0, o cualquier hueco) → `DocumentVersionError`.
- Si la entrada no es un objeto, se devuelve tal cual y falla la validación estructural.

### 4.2 Cómo añadir la versión 2

1. Cambiar `DOCUMENT_SCHEMA_VERSION` a `2` y actualizar los esquemas.
2. Registrar:

```ts
// migrations.ts
export const documentMigrations: Readonly<Record<number, DocumentMigration>> = {
  1: (doc) => {
    const sections = Array.isArray(doc['sections']) ? doc['sections'] : [];
    const migrated = sections.map((section) => {
      if (!isRecord(section)) return section;
      const settings = isRecord(section['settings']) ? section['settings'] : {};
      return {
        ...section,
        settings: { ...settings, /* nuevo campo con valor por defecto */ },
      };
    });
    return { ...doc, version: 2, sections: migrated };
  },
};
```

3. Añadir tests: documento v1 mínimo → `parseDocument` devuelve v2 con el campo nuevo; documento v2 pasa; documento v3 lanza.

> **Nota:** actualmente `documentMigrations` está vacío. La rama de migración exitosa se cubrirá cuando exista la primera migración real (F5 previsiblemente). Hasta entonces, los tests cubren versión futura y versión sin migración.

---

## 5. Ejemplos

### Documento mínimo válido

```json
{
  "version": 1,
  "id": "doc",
  "sections": [
    {
      "id": "s1",
      "rows": [
        {
          "id": "r1",
          "columns": [
            {
              "id": "c1",
              "span": 12,
              "blocks": [
                { "id": "b1", "type": "text", "props": { "html": "<p>Hola</p>" } }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

### Documento inválido (props de bloque)

```ts
import { validateDocument } from '@conexys/content-builder-schema';

const result = validateDocument({
  version: 1,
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
              blocks: [{ id: 'b1', type: 'heading', props: { text: 'Hola', level: 9 } }],
            },
          ],
        },
      ],
    },
  ],
});
// result.success === false; issue en props.level
```

---

## 6. Tests

`test/schema.test.ts` (26 tests) cubre:
- documento válido; IDs duplicados; span 0/13; suma de spans > 12; props inválidas; claves extra; tipo desconocido; bloque custom con registro; ajustes inválidos; claves raíz extra; `className` inválida; versión ausente/inválida; documento vacío;
- `parseDocument` / `safeParseDocument` / versión futura / sin versión / error estructural;
- `BlockRegistry`: registro, duplicados, tamaño, `list`, `has`, `get`, registro vacío.
- Biblioteca F5: 19 bloques con `defaultProps` válidos; rechazo de tabla con filas de distinta longitud, formulario sin campos, icono/tipo de vídeo/pestañas fuera de rango.
- F7-C: `embed` y `icon.src` validan sus props y rangos.
- F6: estilos de texto opcionales válidos y rechazo de `fontSize`/`lineHeight`/`letterSpacing` fuera de rango o con decimales donde no toca.
- F7-A: `meta.direction` acepta `ltr`/`rtl` y rechaza otros valores.
- F7-C: `embed` (src/title/aspectRatio) y `icon.src` opcional; `builtinBlocks` pasa a 20 definiciones.

Cobertura medida (29-12-2026): **97,97 % statements, 92,1 % ramas, 100 % funciones, 98,6 % líneas**.

```bash
pnpm --filter @conexys/content-builder-schema test
pnpm --filter @conexys/content-builder-schema test:coverage
pnpm --filter @conexys/content-builder-schema build
```
