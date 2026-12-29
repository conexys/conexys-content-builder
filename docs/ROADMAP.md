# Roadmap — @conexys/content-builder

_Última actualización: 29-12-2026_

Objetivo: un paquete **TypeScript + React** para crear y editar contenido HTML con drag & drop (Documento → Sección → Fila → Columna → Bloque), inspirado funcionalmente en un editor comercial de referencia (identidad solo en memoria interna) y reimplementado **clean-room**, sin jQuery.

> Seguimiento operativo en [CHECKLIST.md](CHECKLIST.md). Paridad funcional en [PARITY.md](PARITY.md).

## Estado de fases

| Fase | Estado | Entregable principal |
| --- | --- | --- |
| F0 — Investigación | ✅ Completada | [RESEARCH.md](RESEARCH.md), [PARITY.md](PARITY.md) |
| F1 — Motor (`schema` + `core`) | ✅ Completada | Modelo Zod, comandos, editor, export HTML (90 tests en F1) |
| F2 — Renderizador | ✅ Completada | DOM vanilla + reconciliación por ID + demo Vite + edición inline (40 tests; 42 tras F3) |
| F3 — React | ✅ Completada | `<ContentBuilder />`, hooks, bloques custom React, DOMPurify, demo React (22 tests) |
| F4 — UX de edición | ✅ Completada | Toolbar, biblioteca, ajustes, DnD, resizer, preview, atajos, e2e Playwright |
| F5 — Biblioteca de bloques | ✅ Completada | 19 bloques, búsqueda/categorías/favoritos; ajustes declarativos desde F6 |
| F6 — Recursos y texto rico | ✅ Completada | Assets desacoplados, toolbar rica, pickers, modal, formularios declarativos, XSS |
| F7 — Extras | ✅ Completada (grid anidado diferido y documentado) | i18n, RTL, autosave, plantillas, plugins y accesibilidad |
| F8 — Paquete npm | ✅ Completada (0.1.0 publicada; demo pública pospuesta) | Paquete único, CI/release, changesets, bundle y publicación npm |

## Decisiones de arranque (29-12-2026)

- Repo local: `/home/brauliorg/conexys-content-builder`. Remoto y push público: cuando Braulio lo autorice.
- Directorios separados: `dev/` (monorepo pnpm) y `docs/` (documentación viva).
- Licencia **MIT**.
- **React 19+** como peer dependency (capa React disponible desde F3).
- Dependencias mínimas. En F1 solo `zod` es dependencia de runtime (en `schema`).
- **Clean-room estricto**: nada de código, CSS, iconos ni assets de la referencia comercial. La carpeta `ref/` (si existe) está ignorada por git.
- Publicación como **`@conexys/content-builder`**; los paquetes internos (`-schema`, `-core`) son privados.

## Fases

### F0 — Investigación ✅

- Inventario funcional de la demo pública y de la documentación pública de la referencia → [RESEARCH.md](RESEARCH.md).
- Matriz de paridad con prioridades P0/P1/P2 → [PARITY.md](PARITY.md).
- Sin copiar código de la referencia. El script que tiene Braulio se consultará solo para resolver comportamientos concretos.

**Mejora introducida:** la matriz de paridad es un documento vivo y cada fila tiene fase y estado, para que F5–F8 no se desvíen.

### F1 — Motor (`schema` + `core`) ✅

- Modelo JSON `Document → Section → Row → Column → Block` con rejilla de 12 columnas.
- Esquemas Zod estrictos, props por tipo de bloque, IDs únicos, límites y registro extensible (`BlockRegistry`).
- Versión de documento y marco de migraciones (`migrateDocument`, `DocumentVersionError`).
- Factories (`createDocument`, `createSection`, `createRow`, `createColumn`, `createBlock`).
- Comandos puros e inmutables para secciones, filas, columnas y bloques; errores tipados (`CommandError`).
- `Editor` con historial acotado, eventos, suscripción y `getSnapshot()` estable.
- Export HTML: fragmento y documento standalone, CSS propio `ccb-*` embebible, tema por variables CSS, renderers por bloque, **puerto de saneamiento** y saneado de URLs.
- Ejemplo generado en `docs/ejemplos/`.
- Puerta de calidad: `typecheck`, `lint`, `test`, `build` en verde; cobertura > 85 % en `schema` y `core`.

**Mejoras introducidas respecto al plan inicial:**
1. **Export seguro desde el primer día**: puerto `sanitizeHtml` (DOMPurify en la capa React) y saneado de URLs; por defecto el texto se escapa y el bloque `html` se omite si no hay saneador.
2. **7 bloques base ya en F1** (texto, título, imagen, botón, separador, espaciador, HTML) para validar que el registro de bloques es extensible de verdad; el resto se añade en F5.
3. **`getSnapshot()` estable + `subscribe()`** pensados para `useSyncExternalStore`: F3 será un envoltorio fino.
4. **`core` sin DOM**: puede correr en Node, workers o tests; el renderizado se separa en F2/F3.

### F2 — Renderizador ✅

**Objetivo:** render fiel del documento y edición de texto sin depender de React, para poder reutilizarlo desde cualquier adaptador.

**Entregado:**

- Paquete `packages/dom` (`@conexys/content-builder-dom`, privado) con `DomEditor`.
- Vista canónica = HTML de `renderDocumentToHtml`; **reconciliación incremental por `data-ccb-id`** (reutiliza nodos, los mueve entre contenedores, inserta, elimina y clona solo lo nuevo). Sin VDOM propio en F2 (ver [ADR-0005](ADR/0005-renderizador-dom.md)).
- Modos `edit` y `view`; selección por clic de bloque/columna/fila/sección; hover y borde de selección con CSS propio (`EDITOR_CSS = BASE_CSS + reglas de edición`).
- Edición inline de `text` y `heading` con `contenteditable`; commit en blur vía `block/update`; pegado solo texto plano; Escape confirma; Enter no salta en títulos; placeholder de bloques vacíos; saneado obligatorio en modo edición.
- Demo Vite en `apps/demo` (sin React): documento de ejemplo, JSON en vivo, Deshacer/Rehacer, Añadir párrafo/título y conmutador edición/presentación.
- 40 tests en jsdom en F2 (42 tras añadir tema y bloques opacos en F3).
- `pnpm check` incluye ahora `dom` y el build de la demo.

**Desviación respecto al plan inicial:** en lugar de un modelo de nodos virtuales puro se reutiliza el HTML canónico del export como vista y se reconcilia por ID. Motivo: una sola implementación del marcado, paridad total con el export y menos código. Si F3 (bloques custom React) exige un VDOM, se valorará en su ADR.

**Criterio de cierre:** cumplido — la demo renderiza el documento, editar un texto actualiza el JSON y `pnpm check` está en verde.

### F3 — React ✅

**Objetivo:** `<ContentBuilder />` controlado, hooks, bloques custom React y DOMPurify por defecto sobre el renderizador DOM de F2.

**Entregado:**

- `packages/react` como **`@conexys/content-builder`** (privado hasta F8), peer `react >= 19`, `react-dom >= 19`; dependencias `core`, `dom`, `schema` y `dompurify` 3.5.2.
- `<ContentBuilder value onChange editable theme className style registry components sanitizeHtml onSelect onEditorReady injectStyles />` controlado, con handle imperativo (`editor`, `domEditor`, `getSelection`, `select`).
- `value` controlado + `defaultValue`; sincronización externa mediante `document/replace` con `onChange` suprimido; contrato de identidad del documento documentado.
- Hooks `useContentBuilder`, `useEditorState`, `useEditorSnapshot` sobre `useSyncExternalStore` y `Editor.getSnapshot/subscribe`.
- **Bloques custom React**: placeholder HTML + `opaqueBlockTypes` en `DomEditor` + portales React por `data-ccb-react-root`; props `{ block, updateProps, selected, editable }`; `BlockErrorBoundary` por bloque; estado local preservado al reconciliar.
- **DOMPurify** por defecto en navegador (`defaultSanitizeHtml`), con fallback de escape en SSR; `sanitizeHtml` sustituible.
- Tema por variables CSS aplicado inline al `.ccb-document` (`DomEditor.theme/setTheme`); `EDITOR_CSS` se inyecta una vez (`injectStyles`).
- Re-exportes de conveniencia de `core`/`schema`/`dom` desde el entry público.
- `apps/demo` convertida a Vite + React + `<ContentBuilder />`, con bloque custom `notice` y botón que usa `updateProps`.
- **22 tests React** en jsdom (componente, valor controlado, edición/undo/redo, tema, saneado, hooks, bloques custom y error boundary).
- Cobertura React: 94,6 % statements, 86,4 % ramas, 97,6 % funciones, 98,4 % líneas. Total del monorepo: **154 tests** (21 + 69 + 42 + 22).
- ADR-0006, `docs/tecnica/react.md` y `docs/pruebas/02-f3-demo.md`.

**Desviación respecto al plan:** no hay Playwright e2e todavía; la integración valor ↔ edición se prueba en jsdom (`react-dom/client` + `act`). El e2e real queda para F4/F8. Los bloques custom se registran con `components` + `registry` (no hay `registerBlock` global todavía; API de plugins en F7).

**Criterio de cierre:** cumplido — `<ContentBuilder />` renderiza y edita un documento controlado en la demo; `pnpm check` está en verde.

### F4 — UX de edición ✅

**Objetivo:** llevar la experiencia de edición a un nivel utilizable de verdad sobre la capa React.

**Entregado:**

- **Toolbar flotante contextual** al seleccionar bloque/columna/fila/sección: asa de arrastre, etiqueta, mover arriba/abajo, duplicar (bloques), eliminar y ajustes (bloques).
- **Biblioteca** (`＋ Bloque`): lista bloques incorporados + custom con componente; clic inserta en la columna destino; arrastrar un ítem lo suelta en una columna en el índice del puntero.
- **Panel de ajustes por bloque** para heading, image, button, divider, spacer y html; nota para texto/custom; cierre por botón, cambio de selección o `editable=false`.
- **Drag & drop con `@dnd-kit/core` 6.3.1**: bloques y elementos de biblioteca hacia columnas; columnas hacia filas; filas hacia secciones; secciones en la raíz. Zonas virtuales medidas del DOM + `pointerWithin` filtrado; `applyDropToEditor` extraído y testeado; no-ops y `CommandError` ignorados.
- **Resizer de columnas** con previsualización en DOM y un único comando batch `row/set-spans` al soltar (suma 12, mínimo 1 por columna).
- **Preview** `desktop | tablet | mobile` con ancho simulado (768/390 px) y apilado forzado en móvil.
- **Atajos** fuera de inputs: Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z/Y, Ctrl/Cmd+D (duplicar bloque), Delete/Backspace, Escape.
- **Core**: comando `row/set-spans` y `Editor.createId()`.
- **Demo F4**: topbar con Deshacer/Rehacer/Exportar HTML/preview/Modo edición; bloque custom `notice`; export standalone con registry y DOMPurify.
- **Tests**: core 71, react 57 (jsdom); **e2e Playwright** 3 tests en Chromium: carga/edición/biblioteca/undo-redo, toolbar/ajustes/preview/export, drag & drop real + resizer.
- ADR-0007, `tecnica/react.md` actualizado, `pruebas/03-f4-demo.md`.

**Desviaciones respecto al plan inicial:**

- El panel de ajustes cubre **bloques** (no secciones/filas/columnas); esas estructuras se manipulan con toolbar/DnD.
- La biblioteca aún ofrece los 7 bloques base + custom; la biblioteca amplia (16+) es F5.
- Drag & drop solo con puntero (`PointerSensor`); teclado/ARIA de arrastre queda para F7.
- E2E solo en Chromium; CI en F8.

**Criterio de cierre:** cumplido — flujos clave cubiertos por e2e real y `pnpm check` + `pnpm e2e` en verde.

### F5 — Biblioteca de bloques ✅

Bloques objetivo (además de los 7 de F1):

| Grupo | Bloques |
| --- | --- |
| Texto | Lista, cita, título con subtítulo, párrafo con imagen |
| Media | Vídeo (YouTube/Vimeo/URL), audio, galería, icono, SVG |
| Formulario | Formulario de contacto configurable |
| Datos | Tabla, tarjetas, estadísticas |
| Interactivo | Acordeón, tabs, grid/rejilla anidada controlada |
| Avanzado | HTML libre (snapshot ya existente), embed, botón con icono |

- Biblioteca con búsqueda, categorías y favoritos; registro abierto (`registerBlock`).
- Cada bloque: props Zod, `defaultProps`, renderer HTML y panel de ajustes (en F5 se usó editor JSON; sustituido en F6 por formularios declarativos).

**Entregado:** 19 bloques (list, quote, subtitle, video, audio, icon, form, table, cards, stats, accordion, tabs + 7 base), `ICON_NAMES`/12 SVG propios, `builtinHtmlRenderers`, `BASE_CSS`, búsqueda/categorías/favoritos persistidos, `JsonPropsEditor` (sustituido en F6 por formularios declarativos), tests de entonces (schema 23, core 82, dom 42, react 61; 4 e2e), ADR-0008 y `pruebas/04-f5-demo.md`.

**Desviaciones:** sin párrafo con imagen, galería/slider, embed, grid anidado ni botón con icono; se cubren con bloques propios/plugins en F7. Sin plantillas de snippet serializables (F7). Los bloques nuevos no tienen componente React propio (render canónico único); las props anidadas se editaron con editor JSON en F5 y se sustituyeron por formularios declarativos en F6. La API pública `registerBlock` global sigue en F7.

**Criterio de cierre:** cumplido — 19 bloques con tests unitarios, e2e de biblioteca e inserción real de bloque nuevo; `pnpm check` y `pnpm e2e` en verde.

### F6 — Recursos y edición rica ✅

- Asset manager desacoplado: `uploadAdapter` / `mediaLibrary` inyectados; placeholder si no hay adaptador.
- Toolbar de texto rico: negrita, cursiva, subrayado, enlace, color, alineación, listas, títulos, tamaño, línea y espaciado.
- Picker de iconos y colores; modal de ajustes reutilizable.
- Saneado de HTML al entrar y al salir (DOMPurify en el adaptador React; el núcleo solo confía en el puerto).
- Tests de sanitización con casos XSS.

**Entregado:** interfaces `UploadAdapter`/`MediaLibrary`/`AssetItem`; `AssetField` + `MediaPicker`; toolbar rica (`RichTextToolbar`) con `commitEditing()` en `DomEditor`; `ColorPicker`, `IconPicker` y `Modal`; `SettingsPanel` con formularios declarativos para form/table/cards/stats/accordion/tabs; props de texto (`align`, `fontSize`, `lineHeight`, `letterSpacing`); demo con adaptadores de ejemplo; 237 tests al cierre de F6 (24 schema, 84 core, 44 dom, 85 react) y 5 e2e; ADR-0009 y `pruebas/05-f6-demo.md`. Con F6.1: 243 tests y 6 e2e.

**Desviaciones:** el formato inline usa `document.execCommand` (aislado y documentado); tamaño/interlineado/espaciado son del bloque completo, no por selección; la toolbar rica solo aplica a `text`; `Modal` sin focus trap; la biblioteca filtra en cliente; los formularios declarativos añaden/quitan entradas sin reordenar; no hay recorte de imagen.

**Criterio de cierre:** cumplido — editar texto con formato en la demo produce HTML limpio y documento válido; subir imagen funciona con el adaptador de ejemplo; XSS cubierto en tests y e2e.

### F6.1 — Nueva sección con número de columnas ✅

- Petición de Braulio tras probar F6: faltaba la opción de crear una sección nueva eligiendo cuántas columnas tendrá.
- **Entregado:** botón `＋ Sección` junto a `＋ Bloque`; `Modal` «Nueva sección» con selector 1–12 columnas (por defecto 2); `equalColumnSpans()` reparte 12 columnas de forma equitativa; inserción con `section/insert` después de la sección seleccionada o al final; sección vacía y seleccionada; un paso de historial. Tests: `helpers` +2 (`equalColumnSpans`), `sections.test.tsx` 4, e2e 6.º; 243 tests totales. ADR-0010 y `pruebas/06-nueva-seccion.md`.
- **Criterio de cierre:** cumplido — crear secciones con 1–12 columnas desde la demo, anchos suman 12, selección e inserción correctas y `pnpm check`/`pnpm e2e` en verde.

### F7 — Extras ⏳ (por fases)

#### F7-A — Base de producto ✅

- i18n de la UI (`es`/`en`) con catálogo de mensajes, prop `locale`, override `messages` y placeholders de edición.
- RTL: prop `dir`, atributo `dir` en documento/viewport/export y estilos lógicos.
- Autosave adapter con debounce, estado y cancelación.
- Modal con focus trap y restauración del foco; atajos configurables y documentados; ARIA y foco visible básicos.
- Tests, demo y ADR-0011.

**Entregado:** `i18n.tsx` (es/en, `locale`, `messages`, `I18nProvider`, placeholders traducidos y etiquetas de bloques), RTL (`dir` + `meta.direction` + `dir` en export + CSS lógico), `autosave.ts` (debounce, estados, abort), `Modal` con focus trap/restauración/pila de Escape, `shortcuts.ts` con atajos configurables; demo F7-A (idioma, RTL, estado autosave) y 25 tests nuevos (25 schema, 86 core, 46 dom, 101 react; 7 e2e). ADR-0011 y `pruebas/07-f7a-demo.md`.

**Criterio de cierre F7-A:** cumplido — UI traducible es/en, documento RTL operativo, autosave funcional con adaptador de ejemplo y modal con foco gestionado; `pnpm check`, `pnpm test:coverage` y `pnpm e2e` en verde.

**Desviaciones:** sin pluralización/fechas; padding de sección físico; autosave sin reintentos; modal sin `inert`; atajos simples; DnD teclado/axe en F7-C.

#### F7-B — Plantillas y plugins ✅

- Plantillas de página incorporadas y propias (guardar/cargar), modal de plantillas con vista previa y aplicar con undo; `templateAdapter` + fallback `localStorage`.
- Snippets/bloques reutilizables y `loadSnippets`.
- API de plugins: `registerBlock`, `registerAction`, hooks `onChange`/`onSelect` y eventos públicos; guía y ejemplo.
- Tests y ADR-0012.

**Entregado:** `BUILTIN_TEMPLATES` (landing y contacto), `TemplateAdapter`/local (`ccb-user-templates-v1`), `SnippetAdapter`/local (`ccb-user-snippets-v1`), `loadSnippets` (array/JSON/URL), `TemplatesModal` con pestañas, vista previa saneada, aplicar con undo, guardar/eliminar plantillas y snippets, insertar snips con IDs nuevos; `definePlugin`/`PluginRegistry`/`registerBlock`/`registerAction`/`registerPlugin`/`resetPlugins`, `plugins` prop y acciones en toolbar; demo con `Plantillas` y `demoPlugin`; 271 tests (114 react) y 8 e2e; ADR-0012 y `pruebas/08-f7b-demo.md`.

**Criterio de cierre F7-B:** cumplido — plantillas y snippets operativos, plugins registrables y `pnpm check`/`pnpm test:coverage`/`pnpm e2e` en verde.

#### F7-C — Accesibilidad completa y extras ✅

- DnD por teclado (`KeyboardSensor`), navegación/selección con teclado, ARIA completa, anuncios, contraste y auditoría axe.
- Pegado HTML limpio, picker de SVG subido, `embed`, grid anidado controlado y búsqueda/reemplazo (si se decide).
- Modo lectura documentado (`editable={false}` ya existe desde F2).
- Guía de teclado/accesibilidad, tests y ADR-0013.

**Entregado:** `KeyboardSensor` + `keyboardCoordinateGetter`, `keyboardSelection`, viewport focusable/aria-label, anuncios `.ccb-sr-only`, `:focus-visible`; auditoría axe (`axe-core` en demo, e2e `wcag2a/aa` sin serious/critical) y correcciones de contraste/foco; pegado HTML limpio saneado en `DomEditor`; `icon.src` SVG + `AssetField` accept SVG; bloque `embed` (20 bloques); `findDocumentText`/`replaceDocumentText` + `SearchPanel`/botón Buscar; modo lectura documentado; `docs/tecnica/accesibilidad.md` y `pruebas/09-f7c-demo.md`. Decisión documentada: grid/columnas anidadas se difiere a F8+ (modelo plano por diseño).

**Criterio de cierre F7:** cumplido — auditoría axe sin errores críticos/serious, teclado y ARIA básicos, guía de plugins/accesibilidad y documentación de las tres fases; **289 tests** y **9 e2e** en verde.

### F8 — Paquete npm ✅

> Estado (29-12-2026): acceso a GitHub y token npm verificados; paquete `@conexys/content-builder@0.1.0` empaquetado en un único paquete público, `npm publish --dry-run` OK y consumidor externo probado. Pendiente `npm publish` real (OK final) y demo pública. Ver [ADR-0014](ADR/0014-paquete-npm-f8.md) y [F8-PREP.md](F8-PREP.md).

**Entregado:** `private: false`, exports a `dist`, `tsup` con `noExternal` de `core`/`dom`/`schema`, declaraciones reescritas a `dist/internal/*.d.ts`, README público, `LICENSE`/`CHANGELOG`, changesets + changeset vacío, workflows `ci.yml`/`release.yml`, `scripts/check-bundle.mjs` (322.9 KB raw / 63.3 KB gzip; límite 360/100), tarball ~218 KB verificado con consumidor externo, push de `main` a GitHub.

- `tsup` para el paquete público; **empaquetar `core` y `schema`** en `@conexys/content-builder` (o subpaths documentados) con `.d.ts`.
- Reemplazar la exportación interna a `src/` por `dist/` y validar publicación con `pnpm pack` / `npm publish --dry-run`.
- README con ejemplos, API y recipes; demo pública en Vite.
- Changesets + versionado semver; CHANGELOG.
- GitHub Actions: CI (`check`) y publish con provenance; `npm publish` solo con OK explícito de Braulio.
- Playwright e2e en CI; presupuesto de bundle.
- Revisión legal clean-room final (sin nombres de clases ni assets de la referencia).

**Criterio de cierre:** cumplido — `@conexys/content-builder@0.1.0` publicada y consumible desde un proyecto externo. La demo pública queda pospuesta (no bloquea la publicación).

## Hitos de aceptación

1. **v0.1 en npm**: render + edición de texto + drag de bloques.
2. **Paridad funcional** con la demo de referencia (checklist en `PARITY.md`).
3. **v1.0**: documentación completa, demo pública, e2e y API estable.

## Fuera de alcance en v1 (propuesta)

- IA generativa (Code Chat, generación de imágenes) de la versión comercial: no está en el roadmap del encargo; se puede añadir como plugin más adelante.
- Editor de imagen destructivo (crop/color/filtros): valorado en F7+ si Braulio lo prioriza.
- Colaboración en tiempo real: los comandos son serializables, pero no hay CRDT/OT planificado.
