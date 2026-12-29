# ADR-0005 — Renderizador DOM vanilla

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Ditto (técnica), Braulio (aprobación de F2)

## Contexto

F2 necesita ver y editar el documento en el navegador sin React todavía:

- Render fiel del árbol (modo edición y modo presentación).
- Edición inline de texto y títulos con commit al motor.
- Selección visual básica y placeholder de bloques vacíos.
- Actualización del DOM sin perder el foco/caret mientras se escribe.
- Reutilizar la política de seguridad del export (sanitizador inyectado, URLs ya saneadas en el marcado).
- Tests automáticos sin navegador (jsdom).

`core` es puro y no conoce el DOM. El export HTML ya produce un marcado canónico con clases `ccb-*` y estilos validados.

## Decisión

### Paquete nuevo: `packages/dom`

Nombre interno `@conexys/content-builder-dom` (privado). Depende de `core` y `schema`. API principal:

```ts
new DomEditor(container, editor, { sanitizeHtml, mode?, registry?, renderers? })
```

- `mode`: `'edit'` (por defecto) o `'view'`.
- `sanitizeHtml` es **obligatorio en modo edición**; en modo presentación es opcional y se comporta como en el export.
- Métodos: `setMode`, `refresh`, `select`, `getSelection`, `subscribeSelection`, `destroy`.

### Sin VDOM propio: el HTML del export es la vista canónica

Descartamos construir en F2 un modelo de nodos virtuales y un segundo renderizador de bloques. En su lugar:

1. La "vista" pura es el HTML que genera `renderDocumentToHtml` (mismo marcado, clases, estilos inline y saneado que el export).
2. En cada cambio, el adaptador construye el HTML nuevo en un contenedor desconectado (`div.innerHTML`).
3. **Reconcilia** el árbol vivo contra el nuevo por `data-ccb-id`, nivel a nivel (documento → secciones → filas → columnas → bloques):
   - reutiliza el elemento vivo con el mismo ID;
   - actualiza atributos (clase, estilo, `data-*`) y contenido solo si cambia;
   - mueve nodos con `insertBefore` (no los recrea);
   - elimina los que ya no están y clona los nuevos.
4. El bloque que se está editando no se pisa mientras tiene el foco.

Ventajas: una sola implementación del marcado (paridad export/editor), sin dependencias nuevas, actualización incremental real por ID y foco estable. La reconciliación es específica de nuestra jerarquía conocida, no un algoritmo genérico.

### Edición inline

- En modo edición, los bloques `text` llevan `contenteditable="true"` en su wrapper y los `heading` en su `h1`–`h6`.
- Los cambios se **confirman al salir del bloque (blur)**, no en cada tecla:
  - se lee el HTML/el texto, se sanea (texto) o se normaliza (título) y se despacha `block/update`;
  - el DOM ya refleja el contenido, por lo que el adaptador se salta la reconciliación de ese autocommit (no se pierde el foco ni se duplica historial);
  - si no hubo cambios (`input` no marcó sucio), no se despacha nada.
- Los cambios de un bloque ajeno sí provocan reconciliación y respetan el bloque en edición.
- Pegado: se intercepta `paste` y se inserta **solo texto plano** mediante Selection/Range. No entra HTML del portapapeles.
- Enter en títulos: se evita el salto de línea (título de una línea).
- Enlaces y botones no navegan en modo edición; las imágenes no se arrastran.
- `text.html` y el bloque `html` se insertan con `innerHTML` **solo después** de pasar por `sanitizeHtml` (DOMPurify en la demo y en F3; un stub en tests). Sin saneador no se puede abrir el modo edición.

### Atributos y clases gestionados por el editor

La reconciliación no copia ni elimina estos atributos/clases (los pone `DomEditor`):

- `contenteditable`, `spellcheck`, `data-ccb-editable`, `data-placeholder` (placeholder vía CSS);
- clases `ccb-editable--empty`, `ccb-selected`, `ccb-editor--edit`.

Todo lo demás (clases `ccb-*`, `style`, `data-ccb-id`, `data-ccb-type`, etc.) viene del HTML canónico y se sincroniza.

### Selección

- La selección vive en el adaptador (`DomSelection = { id, kind, blockType? }`), no en el `Editor`. El estado del motor sigue siendo solo el documento + historial.
- Clic en cualquier `[data-ccb-id]` selecciona el nodo más cercano (bloque, columna, fila o sección) y pinta `.ccb-selected`.
- `subscribeSelection` permite a la UI reaccionar.
- En modo presentación no se selecciona nada y `select()` limpia la selección.
- En F4, cuando la UI necesite selección persistente/compartida, se decidirá si se mueve al estado del `Editor`.

### CSS

`packages/dom` exporta `EDITOR_CSS` = `BASE_CSS` + reglas propias del editor (hover, selección, editables, placeholders, bloqueo de enlaces/imágenes en edición). La demo inyecta ese string una vez. En F3 el paquete React distribuirá su hoja de estilos.

### Demo

`apps/demo` pasa a ser una app Vite vanilla (sin React todavía):

- carga un documento de ejemplo con los 7 bloques;
- monta `DomEditor` en modo edición con DOMPurify;
- panel lateral con JSON en vivo, estado de historial y botones Deshacer/Rehacer/Añadir párrafo/Añadir título y conmutador edición/presentación.

## Alternativas consideradas

1. **Mini VDOM propio**: más general y reutilizable en React, pero duplica el renderizador y pospone entregar valor; se revisará en F3 si los bloques custom React lo exigen.
2. **`container.innerHTML = ...` completo en cada cambio**: más simple, pero pierde foco/caret al escribir y contradice el criterio de actualización incremental. Se usa solo para el montaje inicial y como fuente del árbol nuevo.
3. **Renderizador de nodos independiente del HTML**: duplicaría estilos/estructura y podría divergir del export; además de más código. El HTML del export ya está testeado y es seguro.
4. **Hacer `core` dependiente del DOM**: rompe su pureza y sus tests en Node; descartado.
5. **Guardar selección en el `Editor` ya en F2**: obliga a ampliar el snapshot/eventos antes de F4; se pospone.

## Consecuencias

- **Positivas:** vista y export idénticos; reconciliación incremental real; foco estable al editar; XSS controlado por puerto; tests en jsdom; sin dependencias de runtime nuevas (`dompurify` solo en demo/tests; `jsdom` solo tests).
- **Negativas / límites de F2:**
  - El commit es en blur: el JSON no cambia tecla a tecla y el historial guarda un paso por edición, no por carácter.
  - Si un cambio externo (`dispatch`/`undo`) afecta al bloque que tiene el foco, su contenido no se pisa; al salir puede haber una discrepancia hasta el siguiente render. La UI normal (blur antes de pulsar un botón) lo evita.
  - Reconciliar recibe el HTML completo del documento en cada cambio (parseo desconectado); aceptable para páginas de demo, a medir en F4.
  - Solo se editan `text` y `heading`; el resto de bloques necesita panel de ajustes/toolbar (F4–F6).
  - Los bloques custom se renderizan si su renderer HTML está registrado, pero no se editan inline.
  - El modo presentación no incorpora comportamiento interactivo (F5/F7).
- **Revisión:** F3 (renderizador React, bloques custom) y F4 (selección compartida, drag & drop, rendimiento).

## Adenda F3 (29-12-2026)

F3 añade a `DomEditor` sin cambiar las decisiones de F2:

- `theme?: Record<string, string>` y `setTheme(theme?)`: variables CSS aplicadas inline a `.ccb-document`, reaplicadas tras cada reconciliación y eliminadas al quitar el tema. Claves `--*`; valores sin `;{}<>`. Usado por `ContentBuilder` para el tema por instancia.
- `opaqueBlockTypes?: ReadonlySet<string>`: tipos cuyo `innerHTML` no se sincroniza (solo atributos). Lo usa la capa React para renderizar bloques custom con portales sin que la reconciliación pise el árbol React.
- Tests de `dom` ampliados a 42; cobertura 96,7 % líneas y 83,8 % ramas.
- El renderer por defecto de bloques incorporados sigue igual; los bloques custom React usan un renderer placeholder en el paquete `react`.
