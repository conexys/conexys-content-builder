# Documentación técnica — `@conexys/content-builder-dom`

_Paquete interno · versión 0.1.0 · estado F2 (ampliado en F3 con tema y bloques opacos)_

`packages/dom` es el **renderizador DOM vanilla** del editor. Se usó primero en `apps/demo` y será la base sobre la que se apoye la capa React (F3). Es un paquete pensado para navegador (usa `HTMLElement`, `document`, eventos DOM); sus pruebas corren en Vitest con entorno **jsdom**.

Dependencias de runtime: `@conexys/content-builder-core` y `@conexys/content-builder-schema` (solo tipos/registro). **No** incluye DOMPurify: el saneador se inyecta (ver seguridad).

```text
packages/dom/src/
├── dom-editor.ts   # DomEditor: montaje, reconciliación, selección, edición inline
├── css.ts          # EDITOR_CSS = BASE_CSS + reglas de edición
└── index.ts
```

Ver decisión de arquitectura en [ADR-0005](../ADR/0005-renderizador-dom.md).

---

## 1. API

```ts
import { DomEditor, EDITOR_CSS, EDITOR_ONLY_CSS } from '@conexys/content-builder-dom';

const dom = new DomEditor(container, editor, {
  mode: 'edit',                 // 'edit' (defecto) | 'view'
  sanitizeHtml: (html) => DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }),
  registry: editor.registry,    // opcional; por defecto el del editor
  renderers: customRenderers,   // opcional; renderers HTML por tipo de bloque
});
```

### `DomEditorOptions`

| Opción | Tipo | Descripción |
| --- | --- | --- |
| `mode` | `'edit' \| 'view'` | Modo inicial. `edit` por defecto. |
| `sanitizeHtml` | `(html: string) => string` | **Obligatorio en modo edición**; en `view` es opcional (mismo comportamiento que el export: texto escapado y bloque `html` omitido). |
| `registry` | `BlockRegistry` | Registro para validar/renderizar; por defecto `editor.registry`. |
| `renderers` | `Record<string, BlockHtmlRenderer>` | Renderers HTML extra/override; se pasan a `renderDocumentToHtml`. |
| `theme` | `Record<string, string>` | Variables CSS de tema aplicadas inline a `.ccb-document` (claves `--*`, valores sin `;{}<>`). |
| `opaqueBlockTypes` | `ReadonlySet<string>` | Tipos cuyo `innerHTML` no se sincroniza (los gestiona un adaptador externo, p. ej. React). |

Si se intenta construir en modo edición sin `sanitizeHtml` (o cambiar a edición desde presentación sin él), lanza:

```text
DomEditor: sanitizeHtml es obligatorio en modo edición (inyecta DOMPurify)
```

### Propiedades y métodos

| Miembro | Descripción |
| --- | --- |
| `dom.editor` | `Editor` asociado (solo lectura). |
| `dom.mode` | `'edit' \| 'view'`. |
| `dom.selection` | `DomSelection \| null` (solo lectura). |
| `dom.setMode(mode)` | Cambia de modo. Antes de pasar a `view` confirma la edición activa si la hay. |
| `dom.refresh()` | Fuerza una reconciliación con `editor.document`. |
| `dom.select(selection \| null)` | Selección programática (solo en `edit`; en `view` o si el ID no existe, limpia). |
| `dom.setTheme(theme \| undefined)` | Actualiza las variables CSS de tema aplicadas a la raíz. |
| `dom.subscribeSelection(listener)` | Escucha cambios de selección; devuelve función de baja. |
| `dom.destroy()` | Confirma edición activa, quita listeners (del DOM y del editor), limpia la selección y vacía el contenedor. |

```ts
interface DomSelection {
  id: string;
  kind: 'section' | 'row' | 'column' | 'block';
  blockType?: string; // solo en kind === 'block' (p. ej. 'text')
}
```

El constructor **vacía** el contenedor y monta el documento. Tras `destroy()`, las llamadas a `setMode`, `refresh`, `select` no hacen nada.

---

## 2. Contrato DOM

El marcado sale de `renderDocumentToHtml` (core), por lo que es **idéntico al export** salvo los atributos/clases que añade el editor:

| Elemento | Atributos del export | Añadido en modo edición |
| --- | --- | --- |
| `.ccb-document` (raíz) | `class` | clase `ccb-editor--edit` |
| `.ccb-block--text` | `data-ccb-id`, `data-ccb-type`, `class`, `style` | `contenteditable="true"`, `spellcheck="true"`, `data-ccb-editable="text"`, `data-placeholder="Escribe un texto…"` |
| `.ccb-block--heading h1…h6` | `class`, `style` | `contenteditable="true"`, `spellcheck="true"`, `data-ccb-editable="heading"`, `data-placeholder="Escribe un título…"` |
| Cualquier nodo seleccionado | — | clase `ccb-selected` |
| Editable vacío | — | clase `ccb-editable--empty` (muestra el placeholder por CSS) |

- La selección usa `data-ccb-id` del nodo más cercano al clic (bloque, columna, fila o sección).
- Los atributos gestionados por el editor **no** se copian del HTML canónico ni se eliminan al reconciliar: `contenteditable`, `spellcheck`, `data-ccb-editable`, `data-placeholder`. Las clases `ccb-selected`, `ccb-editable--empty` y `ccb-editor--edit` se reaplican tras cada reconciliación.
- Los IDs son válidos por el esquema (`[A-Za-z0-9_-]`), por lo que no hay problemas de selectores.

---

## 3. Render y reconciliación incremental

`DomEditor` **no usa un VDOM propio**: la vista canónica es el HTML de `renderDocumentToHtml`.

### Montaje inicial

1. `container.replaceChildren()`.
2. Se genera el HTML del documento (con `registry`, `renderers` y `sanitizeHtml`).
3. Se parsea en un `div` desconectado y se toma la raíz `.ccb-document`.
4. Se inserta en el contenedor, se decoran los editables y se aplica la selección.

### Cambios posteriores (`editor.subscribe`)

En cada cambio del `Editor`:

1. Se genera el HTML nuevo en un contenedor desconectado.
2. Se construye un índice `id → elemento vivo` con todos los `[data-ccb-id]` del árbol actual.
3. Se reconcilia nivel a nivel usando `data-ccb-id`:
   - **raíz** → secciones;
   - **sección** → `.ccb-section__inner` → filas;
   - **fila** → columnas;
   - **columna** → bloques;
   - **bloque** → atributos + `innerHTML` (salvo si es un bloque de texto/título que está editándose, o si su tipo está en `opaqueBlockTypes`: en ese caso solo se sincronizan los atributos).
4. Se eliminan los nodos que ya no están y se **clonan** los nuevos.
5. Un nodo que se ha movido a otro contenedor se **reutiliza** desde el índice global (no se recrea si estaba en el árbol al inicio de la reconciliación).
6. Se vuelven a aplicar decoraciones, se poda la selección si el nodo desapareció y se repinta la clase `.ccb-selected`.

Consecuencias prácticas:

- Cambiar el texto de un bloque no recrea los demás: se conservan referencias y el foco de otros editables.
- Insertar, mover o eliminar bloques reutiliza los nodos existentes siempre que sea posible.
- **Auto-commit**: si el cambio viene de `block/update` emitido por el propio `DomEditor` al confirmar una edición, no se reconcilia (el DOM ya tiene el contenido) para no perder foco ni parpadear.
- Si el contenedor fue vaciado por fuera, el siguiente cambio hace un montaje completo.
- Si un bloque con foco recibe un cambio **externo** de `props`, su contenido no se pisa mientras dure la edición (ver límites).
- **Tema**: las variables de `theme` se aplican inline al `.ccb-document` después de cada reconciliación/decoración (el atributo `style` del root se sincroniza con el HTML, así que se reaplican). `setTheme(undefined)` las elimina. Los valores con `;{}<>` o claves que no empiecen por `--` se ignoran.
- **Bloques opacos**: los tipos de `opaqueBlockTypes` conservan su contenido interno; el adaptador externo es responsable de mantenerlo (React lo usa para portales de bloques custom).

> Nota de alcance: el roadmap hablaba de un "modelo de vista puro" con nodos. En F2 se ha adaptado a "HTML canónico + reconciliación keyed": una sola implementación de marcado (la del export), menos código y paridad garantizada. Ver ADR-0005.

---

## 4. Edición inline

### Bloques editables

- **`text`**: el wrapper `.ccb-block--text` es `contenteditable`. Su `innerHTML` es el `props.html` del bloque.
- **`heading`**: el `h1`–`h6` interno es `contenteditable`. Se edita como texto plano (se guarda `textContent` normalizado).

Otros bloques no son editables en F2 (sus ajustes llegarán en F4/F6).

### Ciclo de edición

| Evento | Efecto |
| --- | --- |
| `focusin` en un editable | Se marca `editingBlockId`, se limpia `dirty` y se selecciona el bloque. |
| `input` | Se marca `dirty` y se actualiza la clase `ccb-editable--empty` (placeholder). |
| `paste` | Se cancela el pegado por defecto y se inserta **solo texto plano** en la selección (Range/Selection). Marca `dirty`. |
| `keydown` `Enter` en título | `preventDefault()`: los títulos son de una línea. |
| `keydown` `Escape` | `preventDefault()` y `blur()` del editable (confirma). |
| `focusout` (fuera del editable) | Si hubo cambios, se confirma con `block/update`; si no, no se despacha nada. |
| `setMode('view')`, `destroy()` | Si hay edición activa con cambios, se confirma antes de continuar. |

### Confirmación (commit)

- **Texto**: `raw = isEditableEmpty(el) ? '' : el.innerHTML`; `clean = sanitizeHtml(raw)`; si `clean !== current` se despacha `block/update` con `{ html: clean }`. El DOM se normaliza a `clean` antes del dispatch.
- **Título**: se colapsan espacios (`\s+` → un espacio) y se recorta; si cambia respecto a `props.text`, se despacha `block/update` con `{ text }`. La DOM se normaliza al texto resultante.
- **Vacío**: un bloque de texto vacío se guarda como `html: ''` y muestra el placeholder.
- El commit usa `#committingBlockId` para que la emisión del `Editor` no dispare una reconciliación innecesaria; luego se limpia.
- Al hacer clic fuera, el orden `focusout` → `click` permite que la selección del nuevo nodo se aplique después del commit sin que el DOM se reemplace.

### Seguridad

- `sanitizeHtml` se usa en **dos** puntos: al renderizar el HTML del documento y al confirmar `text.html`. En modo edición es obligatorio.
- El bloque `html` no tiene edición inline en F2; se renderiza si hay saneador (o si el export recibió `allowRawHtml`, que `DomEditor` no expone: aquí siempre se pasa `sanitizeHtml`).
- **Pegado**: nunca entra HTML del portapapeles; solo `text/plain`.
- **Enlaces/botones**: en modo edición un clic sobre un `<a>` hace `preventDefault()` y selecciona su bloque; las imágenes y enlaces de botón tienen `pointer-events: none` por CSS.
- La lista de etiquetas permitidas la decide el saneador inyectado (en la demo: DOMPurify con `USE_PROFILES: { html: true }`).

---

## 5. Selección

- Un clic en cualquier `[data-ccb-id]` selecciona el nodo más cercano (bloque, columna, fila o sección) y añade `.ccb-selected`.
- Se notifica a los suscriptores con `{ id, kind, blockType? }` o `null`.
- `select()` en modo presentación o con un ID inexistente equivale a limpiar la selección.
- Al reconciliar, si el nodo seleccionado desaparece, la selección se limpia y se notifica.
- La selección es estado del adaptador, no del `Editor`; no entra en el historial.

---

## 6. CSS

`packages/dom` exporta:

- `EDITOR_ONLY_CSS`: reglas exclusivas del editor:
  - `.ccb-editor--edit .ccb-block:hover` (contorno discontinuo, salvo seleccionado);
  - `[data-ccb-id].ccb-selected` (contorno sólido con `--ccb-color-accent`);
  - `[data-ccb-editable]` (sin outline propio, cursor texto, caret accent, `min-height` en texto);
  - placeholder `[data-ccb-editable].ccb-editable--empty::before { content: attr(data-placeholder); … }`;
  - bloqueo de punteros en enlaces/imágenes de botón e imagen, y `user-select: none` en imágenes;
  - `cursor: text` en enlaces dentro de texto editable.
- `EDITOR_CSS = BASE_CSS + EDITOR_ONLY_CSS`: hoja completa para la página que monta el editor.

La demo inyecta `EDITOR_CSS` en un `<style>` y usa `demo.css` para la carcasa (topbar, panel, etc.). En F3 el paquete React distribuirá su propia hoja.

---

## 7. Ejemplo de integración (navegador)

```ts
import DOMPurify from 'dompurify';
import { Editor, createDocument, createSection } from '@conexys/content-builder-core';
import { DomEditor, EDITOR_CSS } from '@conexys/content-builder-dom';

const style = document.createElement('style');
style.textContent = EDITOR_CSS;
document.head.append(style);

const editor = new Editor(createDocument());
const container = document.querySelector<HTMLDivElement>('#editor')!;

const dom = new DomEditor(container, editor, {
  mode: 'edit',
  sanitizeHtml: (html) => DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }),
});

// Selección
dom.subscribeSelection((selection) => console.log('selección:', selection));

// Cambios del documento (JSON, autosave, UI…)
editor.subscribe((event) => console.log(event.source, event.revision, event.document));

// Cambio a modo presentación y limpieza
// dom.setMode('view');
// dom.destroy();
```

Con un registro custom, pasarlo a `Editor` **y** a `DomEditor` (o dejar que `DomEditor` use `editor.registry`):

```ts
const registry = createBlockRegistry(...builtinBlocks, miBloque);
const editor = new Editor(documento, { registry });
const dom = new DomEditor(container, editor, { sanitizeHtml, renderers: { miBloque: renderMiBloque } });
```

---

## 8. Límites conocidos de F2

- Solo se editan inline `text` y `heading`; el resto de bloques necesita panel de ajustes/toolbar (F4–F6). `commitEditing()` (F6) permite confirmar cambios programáticos sin blur. `DomEditor` acepta `dir`/`setDir` y placeholders traducidos (`placeholders`/`setPlaceholders`) desde F7-A. El pegado de HTML se sanea con el `sanitizeHtml` configurado; en títulos se pega solo texto.
- Commit en **blur**: el documento no cambia tecla a tecla; cada edición confirmada es un paso de historial (no se agrupan pulsaciones).
- Si un cambio **externo** afecta al bloque que tiene el foco, su contenido no se actualiza hasta salir; la UI normal (blur antes de pulsar botones) lo evita.
- No hay drag & drop, toolbar flotante ni resizer (F4).
- No hay preview por dispositivo ni zoom (F4).
- Bloques custom: se renderizan si su renderer HTML está registrado, pero no se editan inline ni tienen UI propia.
- El modo presentación no añade interacción a bloques interactivos (F5/F7).
- La reconciliación regenera el HTML completo en memoria en cada cambio (parseo desconectado). Aceptable para páginas normales; se medirá en F4.
- `refresh()` no restaura foco/caret si el DOM fue reemplazado.
- La selección no está en el snapshot del `Editor`; no se comparte entre adaptadores.

---

## 9. Tests

`packages/dom/test/` (48 tests, entorno jsdom, DOMPurify real para el saneado):

| Bloque de pruebas | Qué cubre |
| --- | --- |
| Montaje y modos | Render de los 7 bloques, vaciado del contenedor, view mode sin atributos de edición, sanitize obligatorio en edición, XSS con DOMPurify, cambio de modo |
| Selección | Clic en bloque/columna/fila/sección, enlaces sin navegación, `select`/`subscribeSelection`, persistencia tras reconciliar, limpieza si desaparece, view mode |
| Edición inline | Placeholders, commit de texto y título, normalización, vacío, saneado, pegado solo texto, Enter/Escape, cambio de modo y `destroy` con edición activa |
| `commitEditing` (F6) | Confirma cambios programáticos del DOM sin blur; no-op en presentación o sin edición activa |
| `dir` y placeholders (F7-A) | `dir`/`setDir` en `.ccb-document`; `placeholders`/`setPlaceholders` traducidos y actualizables |
| Pegado HTML limpio (F7-C) | `text/html` saneado e insertado con Range; scripts/manejadores fuera; títulos solo texto |
| Reconciliación | Reutilización de nodos por ID, insertar/mover/eliminar, foco preservado en edición, refresh, remontaje si se vacía el contenedor |
| Casos límite | Atributos `style` al añadir/quitar ajustes, limpieza de atributos de edición corruptos, bloque eliminado mientras se edita, pegado vacío/fuera/sin selección, renderers personalizados |
| Tema y bloques opacos | Variables CSS aplicadas, persistencia tras reconciliar, `setTheme` actualiza/limpia, validación de claves/valores, `opaqueBlockTypes` no sincroniza `innerHTML` |

Cobertura medida (29-12-2026): **90,16 % statements, 80,89 % ramas, 98,3 % funciones, 94,88 % líneas**.

```bash
pnpm --filter @conexys/content-builder-dom test
pnpm --filter @conexys/content-builder-dom test:coverage
pnpm --filter @conexys/content-builder-dom build
```
