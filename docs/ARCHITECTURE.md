# Arquitectura — @conexys/content-builder

_Última actualización: 29-12-2026 (tras F1)_

## Principios

1. **Clean-room.** La referencia es un editor comercial de terceros (identidad solo en memoria interna); es referencia funcional, nunca fuente. La carpeta `ref/` está ignorada por git; nada de su código, CSS, iconos o assets entra en el repo.
2. **El documento JSON es la fuente de verdad.** El DOM es una representación; los comandos producen documentos nuevos.
3. **`core` puro.** `schema` y `core` no dependen del DOM ni de React. Se pueden usar en Node, tests, workers o en el navegador.
4. **Inmutable por defecto.** Los comandos no mutan el documento de entrada; comparten estructura cuando no hay cambios y recrean solo las ramas afectadas.
5. **Validación en las fronteras.** Zod valida el documento completo en `document/replace`, la carga (`parseDocument`) y el export; los comandos validan los nodos que insertan y las invariantes que pueden romper.
6. **Seguro por defecto.** El HTML de texto se escapa si no hay saneador; el HTML libre se omite si no hay `sanitizeHtml` o `allowRawHtml`; las URLs pasan un filtro de esquemas.
7. **Dependencias mínimas.** Solo `zod` como dependencia de runtime en `schema`. React será `peerDependency` en F3.

## Capas y paquetes

```mermaid
flowchart TD
  schema["packages/schema<br/>Zod · tipos · registro de bloques · migraciones"]
  core["packages/core<br/>factories · comandos · Editor · export HTML"]
  dom["packages/dom (F2)<br/>DomEditor · reconciliación · edición inline"]
  react["packages/react (F3)<br/>&lt;ContentBuilder /&gt; · hooks · DOMPurify"]
  demo["apps/demo<br/>Vite + React (F3) · Playwright (F4/F8)"]
  schema --> core
  core --> dom --> demo
  dom --> react --> demo
  core --> react
  schema -. "tipos y validación" .-> react
```

| Paquete | Nombre npm | Visibilidad | Responsabilidad |
| --- | --- | --- | --- |
| `dev/packages/schema` | `@conexys/content-builder-schema` | privado | Modelo de documento, esquemas Zod, registro de bloques, migraciones |
| `dev/packages/core` | `@conexys/content-builder-core` | privado | Factories, comandos, `Editor`, historial, export HTML |
| `dev/packages/dom` | `@conexys/content-builder-dom` | privado | `DomEditor`: render DOM vanilla, reconciliación por ID, selección y edición inline |
| `dev/packages/react` | `@conexys/content-builder` | público (F8) | `ContentBuilder` controlado, hooks, portales de bloques custom React, DOMPurify y estilos |
| `dev/apps/demo` | — | privado | Demo Vite + React (F3) + e2e Playwright (F4/F8) |

> **Nota F3/F8:** los paquetes privados exponen `exports` hacia `src/index.ts` para que typecheck, tests y bundlers funcionen sin build previo. En F8 se cambiará a `dist/` y el paquete público empaquetará `core`, `dom` y `schema`. Ver [ADR-0001](ADR/0001-estructura-monorepo-y-stack.md).

## Flujo de datos

```mermaid
flowchart LR
  JSON["Documento JSON<br/>(validado)"] --> Editor
  Cmd["Comando"] --> Editor
  Editor -->|applyCommand puro| Next["Documento nuevo<br/>(inmutable)"]
  Next --> Hist["Historial<br/>snapshot anterior/siguiente"]
  Next --> Snap["getSnapshot()<br/>document · canUndo · canRedo · revision"]
  Next --> Export["renderDocumentToHtml / Standalone<br/>(HTML canónico)"]
  Snap --> Dom["DomEditor (F2)<br/>reconciliación por data-ccb-id<br/>+ edición inline"]
  Snap --> ReactUI["ContentBuilder (F3)<br/>valor controlado · hooks · ref"]
  ReactUI --> Dom
  ReactUI --> Custom["Bloques custom React<br/>(portales + error boundary)"]
  Export --> Dom
  Export --> Sanit["Puerto sanitizeHtml<br/>(DOMPurify por defecto en React; demo/tests)"]
  Dom --> Sanit
  Sanit --> HTML["HTML renderizado / exportado"]
```

1. El consumidor crea o carga un documento (`parseDocument` migra y valida).
2. `Editor` lo mantiene en memoria con historial acotado.
3. Cada `dispatch(command)` ejecuta un comando puro: valida lo necesario, devuelve un documento nuevo o lanza `CommandError`.
4. Los suscriptores reciben un evento con el snapshot nuevo; `getSnapshot()` mantiene la misma referencia entre cambios.
5. Al exportar, se valida el documento y se recorren secciones/filas/columnas/bloques generando HTML con clases `ccb-*` y CSS propio.
6. En F2, `DomEditor` usa ese mismo HTML canónico como vista: lo parsea en un contenedor desconectado y **reconcilia por `data-ccb-id`** con el DOM vivo (reutiliza, mueve, inserta y elimina). La edición inline confirma con `block/update` al salir del bloque.
7. En F3, `ContentBuilder` monta `DomEditor` en un `useLayoutEffect`, traduce `value`/`onChange` al `Editor`, aplica `editable`/`theme` y renderiza bloques custom con portales React (marcando esos tipos como opacos en `DomEditor`).

## Modelo del documento

```text
Document (version, id, sections[], meta?)
└── Section (id, rows[], settings?)            tag, maxWidth, padding, background, textColor, className
    └── Row (id, columns[], settings?)         gap, alignItems, justifyContent, stackOnMobile, padding, background, className
        └── Column (id, span 1..12, blocks[], settings?)   padding, verticalAlign, className
            └── Block (id, type, props, meta?)  props validados por el registro
```

Detalle completo en [docs/tecnica/schema.md](tecnica/schema.md) y [ADR-0002](ADR/0002-modelo-del-documento.md). Invariantes destacadas:

- IDs únicos en todo el documento y con formato seguro (`[A-Za-z0-9_-]{1,128}`).
- Como máximo 12 columnas por fila y suma de `span` ≤ 12.
- Toda fila tiene al menos una columna; no se puede borrar la última columna con `column/remove` (se borra la fila).
- Límites: 1000 secciones, 200 filas por sección, 500 bloques por columna.

## Motor de edición

- **Comandos puros** (`applyCommand(document, command, { registry })`) para todo el árbol; ver [docs/tecnica/core.md](tecnica/core.md) y [ADR-0003](ADR/0003-comandos-e-historial.md).
- **`Editor`** aporta estado, historial (límite 100 por defecto), eventos y atajos (`insertBlock`, `createBlock`, `replaceDocument`). No incluye selección ni UI: la UI vive en los adaptadores.
- **Historial por snapshots**: sencillo y fiable. Si el rendimiento en documentos grandes lo exige, se valorará parche inverso o parches estructurales.
- **Comandos serializables** (objetos planos): base para plugins, teletipo/telemetría o colaboración futura.

## Renderizador DOM (F2)

`packages/dom` aporta `DomEditor`, un adaptador **sin React** pensado para navegador. Ver [docs/tecnica/dom.md](tecnica/dom.md) y [ADR-0005](ADR/0005-renderizador-dom.md).

- La vista canónica es el HTML de `renderDocumentToHtml`; no hay un segundo renderizador de bloques ni un VDOM propio en F2.
- La reconciliación es incremental por `data-ccb-id` (secciones → filas → columnas → bloques): reutiliza nodos vivos, los mueve entre contenedores y solo clona lo nuevo.
- Modos `edit` y `view`; en `edit` se marca la raíz con `ccb-editor--edit`. La selección (`ccb-selected`) y la edición activa son estado del adaptador, no del `Editor`.
- Edición inline de `text` y `heading` con `contenteditable`; commit en blur con `block/update`; pegado solo texto; **sanitizeHtml obligatorio en modo edición**.
- `EDITOR_CSS` = `BASE_CSS` + reglas propias de edición (hover, selección, placeholders, bloqueo de enlaces/imágenes).
- La demo `apps/demo` cablea `Editor` + `DomEditor` + DOMPurify y muestra el JSON en vivo.

## Export HTML y seguridad

- `renderDocumentToHtml(document, options)` → fragmento `<div class="ccb-document">…</div>`.
- `renderDocumentToStandaloneHtml(document, options)` → documento completo con `BASE_CSS` y tema.
- Clases propias `ccb-*`; estilos de instancia en atributos `style`; tema mediante variables CSS (`--ccb-color-accent`, etc.).
- **Puerto de saneamiento**: el núcleo no implementa un sanitizador de HTML. Si el consumidor pasa `sanitizeHtml`, se usa para el HTML de bloques de texto y de bloques `html`. Sin saneador:
  - el texto se escapa (`escapeHtml`);
  - el bloque `html` se omite con un comentario.
  - `allowRawHtml: true` es la escotilla explícita e insegura.
- **URLs**: `sanitizeUrl` admite http(s), `mailto:`, `tel:` y rutas relativas; `data:image/(png|jpeg|gif|webp);base64` solo para `src` de imagen. Detecta esquemas ofuscados con mayúsculas, controles o entidades HTML.
- En F3, el paquete React conectará **DOMPurify** como `sanitizeHtml` por defecto. Ver [ADR-0004](ADR/0004-export-html-y-sanitizacion.md).

## Empaquetado y publicación (previsto F8)

- `tsup` con ESM, `.d.ts` y sourcemaps.
- Un único paquete público **`@conexys/content-builder`** con `react >= 19` y `react-dom >= 19` como peers. `core`/`schema` se empaquetarán dentro o se expondrán como subpaths estables.
- Demo Vite + Playwright en `apps/demo`; CI en GitHub Actions con `pnpm check`; changesets; publish con provenance y **OK explícito de Braulio**.
- Presupuesto de bundle pendiente de definir en F8; punto de partida: el paquete no debe arrastrar jQuery ni librerías de UI pesadas.

## Capa React (F3) y UX de edición (F4)

`packages/react` publica `@conexys/content-builder` (privado hasta F8). Ver [docs/tecnica/react.md](tecnica/react.md), [ADR-0006](ADR/0006-capa-react.md), [ADR-0007](ADR/0007-ux-edicion-f4.md), [ADR-0008](ADR/0008-biblioteca-bloques-f5.md) y [ADR-0009](ADR/0009-recursos-texto-rico-f6.md).

- `ContentBuilder` es un envoltorio de `DomEditor`: no existe un segundo renderizador de bloques.
- Valor controlado (`value`/`defaultValue`/`onChange`) con contrato de identidad de documento; cambios externos usan `document/replace` con `onChange` suprimido.
- Hooks `useContentBuilder`, `useEditorState`, `useEditorSnapshot` con `useSyncExternalStore`.
- Bloques custom: renderer placeholder + `opaqueBlockTypes` + portales React por `data-ccb-react-root` + `BlockErrorBoundary`; el componente recibe `{ block, updateProps, selected, editable }`.
- `defaultSanitizeHtml` con DOMPurify en navegador (fallback de escape en SSR); `sanitizeHtml` sustituible.
- Tema por variables CSS inline en `.ccb-document`; `CONTENT_BUILDER_CSS` (`EDITOR_CSS` + `REACT_UI_CSS`) inyectado una vez (`injectStyles`).
- **UI F4**: overlay absoluto sobre el viewport con toolbar contextual, biblioteca (`＋ Bloque`, clic/arrastre), panel de ajustes por bloque, resizer de columnas y drag & drop con `@dnd-kit/core` (`PointerSensor`, `DragOverlay`, zonas virtuales `DropZone` y `pointerWithin` filtrado).
- `applyDropToEditor` (`drop.ts`) es lógica pura sin React; los helpers de selección/geometría/resizer viven en `helpers.ts`.
- `preview` cambia el ancho del viewport (768/390 px) y fuerza el apilado en móvil.
- Atajos globales fuera de inputs: undo/redo, duplicar bloque, borrar, Escape.
- `apps/demo` es una app Vite + React (F4) que ejercita todo lo anterior y un bloque custom `notice`; incluye tests Playwright en `apps/demo/e2e/`.

## Biblioteca de bloques (F5)

- 19 bloques F5 en `builtinBlocks` (7 base + 12 de biblioteca) + `embed` en F7-C = 20 bloques.
- Todos renderizan desde `core` (`builtinHtmlRenderers` + `BASE_CSS`); React no duplica markup. `tabs` usa radio+CSS (sin JS) y `accordion` usa `<details>` nativo.
- La biblioteca (`＋ Bloque`) añade búsqueda, filtro/agrupación por categoría y favoritos en `localStorage` (`ccb-library-favorites-v1`).
- Ajustes: formularios para los bloques simples y editor JSON de props (`JsonPropsEditor`) para form/table/cards/stats/accordion/tabs.

## Recursos y texto rico (F6)

- **Assets desacoplados**: `ContentBuilder` acepta `uploadAdapter` y `mediaLibrary`; `AssetField` ofrece URL manual, subida (con `accept`, `maxSizeBytes` y estados) y `MediaPicker` (biblioteca en modal con búsqueda). También se pasan a bloques custom.
- **Texto rico**: `text` admite `align`, `fontSize`, `lineHeight` y `letterSpacing` opcionales; `renderText` los aplica con validación. `RichTextToolbar` actúa sobre el bloque `text` seleccionado (inline con `execCommand`: negrita/cursiva/subrayado/listas/formato/color/enlace; props de bloque para alineación/tamaño/interlineado/espaciado) y confirma con `DomEditor.commitEditing()`.
- **Pickers y modal**: `ColorPicker`, `IconPicker` y `Modal` reutilizable (lo usan `SettingsPanel` y `MediaPicker`).
- **Ajustes declarativos**: form/table/cards/stats/accordion/tabs se editan con formularios (sin editor JSON); las tarjetas usan `AssetField` para su imagen.
- **Saneado**: DOMPurify sigue siendo el saneador por defecto en React; enlaces de la toolbar pasan por `sanitizeUrl`; tests XSS en DOM, saneador y enlaces.

- **Crear secciones (F6.1)**: botón `＋ Sección` junto a la biblioteca; `Modal` «Nueva sección» con selector 1–12 columnas; `equalColumnSpans(count)` reparte la rejilla de 12 (resto a las primeras); se inserta con `section/insert` después de la sección seleccionada o al final, queda vacía y seleccionada; un solo paso de historial. Ver [ADR-0010](ADR/0010-nueva-seccion-columnas.md).

## F7-A — i18n, RTL, autosave y foco

- **i18n**: `i18n.tsx` con catálogos es/en, `createTranslator(locale, messages?)`, `I18nProvider`/`useT`, props `locale` y `messages`; se traducen componentes, aria-labels, placeholders (`DomEditor` `placeholders`/`setPlaceholders`) y etiquetas de bloques incorporados.
- **RTL**: `dir` en `ContentBuilderProps` (override) y `meta.direction` en el documento; `DomEditor` aplica `dir` a `.ccb-document`; core emite `dir` en fragmento/standalone; CSS base usa propiedades lógicas.
- **Autosave**: `autosaveAdapter.save(document, { revision, source, command, signal })` con debounce, estados `pending/saving/saved/error`, `AbortSignal` al desmontar; sin backend propio.
- **Modal y foco**: `Modal` atrapa Tab, restaura foco y usa pila (`hasOpenModal`) para que Escape cierre solo el modal superior.
- **Atajos**: `ShortcutsConfig` + `matchesShortcut`/`resolveShortcuts`; props `shortcuts`; `null` desactiva; atajos ignorados en inputs.
- Ver [ADR-0011](ADR/0011-base-f7-a-i18n-rtl-autosave.md).

## F7-B — Plantillas, snippets y plugins

- **Plantillas**: `BUILTIN_TEMPLATES` (landing y contacto), `TemplateAdapter`, `createLocalTemplateAdapter` (`localStorage` `ccb-user-templates-v1` + memoria), `cloneDocument`; modal con vista previa saneada, aplicar con `document/replace` (un paso de undo), guardar/eliminar plantillas propias.
- **Snippets**: `SnippetDefinition` (bloque único), `SnippetAdapter`, `createLocalSnippetAdapter` (`ccb-user-snippets-v1`), `loadSnippets` (array/JSON/URL/`{snippets}`); guardar bloque seleccionado e insertar con `editor.insertBlock` (IDs nuevos).
- **Plugins**: `definePlugin`, `PluginRegistry`/`defaultPluginRegistry`, `registerBlock`, `registerAction`, `registerPlugin`, `resetPlugins`; `ContentBuilderProps.plugins` combina bloques/componentes/acciones con el registro base; acciones en la toolbar con `PluginActionContext` (`editor`, `document`, `selection`). `onChange`/`onSelect` y `editor.subscribe` siguen siendo los hooks/eventos públicos.
- **UI**: botón `Plantillas`, `TemplatesModal` (pestañas Plantillas/Snippets), preview HTML saneada; demo con `demoPlugin` (acción «Insertar aviso plugin»).
- Ver [ADR-0012](ADR/0012-plantillas-snippets-plugins-f7-b.md).

## F7-C — Accesibilidad y extras

- **Teclado/ARIA**: `KeyboardSensor` + `keyboardCoordinateGetter` (DnD por teclado), `keyboardSelection` (flechas entre nodos), viewport focusable con `aria-label`, región `aria-live="polite"` de anuncios y `:focus-visible` en controles; se mantiene el focus trap de F7-A.
- **Auditoría axe**: `axe-core` en la demo + e2e que ejecuta `wcag2a`/`wcag2aa` y exige 0 violaciones serious/critical; corregidos contraste de `.demo-status` y foco de `#json`.
- **Pegado HTML limpio**: `DomEditor.#onPaste` sanea `text/html` con el puerto configurado e inserta con `Range`; títulos solo texto; fallback a `text/plain`.
- **SVG y embed**: `icon.src` opcional (URL segura → `<img>`), `AssetField` con accept SVG; bloque incorporado `embed` (iframe con URL saneada, título y proporción) — 20 bloques de serie.
- **Búsqueda/reemplazo**: `findDocumentText`/`replaceDocumentText` (props de texto, sin URLs/estilos, un paso de historial) + `SearchPanel` y botón `Buscar`.
- **Grid anidado**: se mantiene el modelo plano; no se anidan contenedores (decisión documentada y diferida a F8+).
- Ver [ADR-0013](ADR/0013-f7-c-accesibilidad-extras.md) y [docs/tecnica/accesibilidad.md](tecnica/accesibilidad.md).

## Límites conocidos (tras F7-C)

- La edición inline sigue siendo de `text` y `heading`; el texto rico de F6 añade una toolbar flotante para `text` (formato inline + estilos de bloque).
- El panel de ajustes cubre bloques incorporados; secciones/filas/columnas se manipulan con toolbar/DnD. Bloques custom solo muestran nota (cada componente gestiona sus props).
- Drag & drop y resizer solo con puntero; sin teclado/ARIA de arrastre (F7).
- La selección es estado del adaptador DOM; no está en el snapshot del `Editor` ni se comparte entre adaptadores.
- El commit de texto es en blur: no cambia tecla a tecla y cada edición confirmada es un paso de historial.
- El historial guarda snapshots completos; aceptable para tamaños de página normales, a revisar con medición.
- La reconciliación DOM regenera el HTML completo en memoria en cada cambio.
- Los bloques complejos se ajustan con formularios declarativos; los formularios emiten HTML estándar sin envío/validación JS. El formato inline depende de `execCommand` (aislado en `RichTextToolbar`); tamaño/interlineado/espaciado son del bloque completo.
- En React, `registry` y las claves de `components` se fijan al montar; cambiarlos requiere remontar.
- Los cambios externos de `value` añaden historial y no disparan `onChange`; no hay reset sin historial.
- La API global de plugins (`registerBlock`/`registerAction`/`registerPlugin`) está disponible desde F7-B; los plugins se fijan al montar.
- F7-C: grid/columnas anidadas no se implementan (modelo plano por diseño); `embed` solo con URL segura; búsqueda literal sensible a mayúsculas; `KeyboardSensor` salta entre zonas; axe se ejecuta en la demo. Sin miniaturas/versionado de plantillas; snippets de un solo bloque; plugins fijados al montar.
- E2E Playwright solo en Chromium y sin CI todavía (F8).
- Los paquetes internos (`schema`, `core`, `dom`, `react`) exportan `src/` mientras son privados; no consumir desde npm todavía.

## Decisiones registradas

- [ADR-0001 — Estructura del monorepo y stack](ADR/0001-estructura-monorepo-y-stack.md)
- [ADR-0002 — Modelo del documento](ADR/0002-modelo-del-documento.md)
- [ADR-0003 — Comandos e historial](ADR/0003-comandos-e-historial.md)
- [ADR-0004 — Export HTML y sanitización](ADR/0004-export-html-y-sanitizacion.md)
- [ADR-0005 — Renderizador DOM vanilla](ADR/0005-renderizador-dom.md)
- [ADR-0006 — Capa React](ADR/0006-capa-react.md)
- [ADR-0007 — UX de edición F4](ADR/0007-ux-edicion-f4.md)
- [ADR-0008 — Biblioteca de bloques F5](ADR/0008-biblioteca-bloques-f5.md)
- [ADR-0009 — Recursos, texto rico y pickers F6](ADR/0009-recursos-texto-rico-f6.md)
- [ADR-0010 — Nueva sección con número de columnas](ADR/0010-nueva-seccion-columnas.md)
- [ADR-0011 — F7-A: i18n, RTL, autosave, foco y atajos](ADR/0011-base-f7-a-i18n-rtl-autosave.md)
- [ADR-0012 — F7-B: plantillas, snippets y API de plugins](ADR/0012-plantillas-snippets-plugins-f7-b.md)
- [ADR-0013 — F7-C: accesibilidad y extras](ADR/0013-f7-c-accesibilidad-extras.md)
