# Checklist — @conexys/content-builder

_Actualizado: 29-12-2026_

Regla: una casilla se marca solo cuando hay **evidencia** (test, comando verde o documento). Al cerrar una fase se actualizan este checklist, [ROADMAP.md](ROADMAP.md), [PARITY.md](PARITY.md), `CONTEXT.md` y la guía de pruebas.

## Puerta de calidad (siempre)

- [x] `pnpm typecheck` en verde (schema, core, dom, react y demo)
- [x] `pnpm lint` en verde (ESLint 10 + typescript-eslint strict; excepción `!` en tests `.ts`/`.tsx`)
- [x] `pnpm test` en verde (**191 tests**: 21 schema + 71 core + 42 dom + 57 react)
- [x] `pnpm build` en verde (schema + core + dom + react + demo Vite)
- [x] `pnpm test:coverage` por encima del umbral (schema 98,1 % líneas; core 97,9 % / 94,1 % ramas; dom 96,7 % / 83,8 %; react 92,7 % / 81,1 %)
- [x] `pnpm ejemplo` genera `docs/ejemplos/` sin errores
- [x] `pnpm demo` arranca Vite + React (instrucciones en `pruebas/03-f4-demo.md`)
- [x] `pnpm e2e` en verde (3 tests Playwright en Chromium; requiere `pnpm exec playwright install chromium` si falta el navegador)
- [ ] CI en GitHub Actions (F8)
- [ ] e2e Playwright (F4 / F8)

---

## F0 — Investigación ✅

- [x] Revisar la demo pública de la referencia (URL solo en memoria interna)
- [x] Revisar la página de producto y la documentación pública (Getting Started, Configuration Reference, Plugin Development, Keyboard Access)
- [x] Inventariar modelo de edición, toolbar, snippets, ajustes, métodos y eventos → [RESEARCH.md](RESEARCH.md)
- [x] Crear matriz de paridad con prioridades P0/P1/P2 → [PARITY.md](PARITY.md)
- [x] Documentar alcance y no-alcance (IA, editor de imagen, colaboración)
- [x] Dejar claro el uso clean-room (sin código, CSS ni assets copiados)
- [ ] Revisar el script que tiene Braulio **solo** cuando haga falta concretar un comportamiento (pendiente, no bloquea F1)

## F1 — Motor (`schema` + `core`) ✅

### Repo y tooling

- [x] Directorios separados `dev/` (desarrollo) y `docs/` (documentación)
- [x] Git init local en `/home/brauliorg/conexys-content-builder` (sin remoto)
- [x] Licencia MIT
- [x] `pnpm-workspace.yaml` con `packages/*` y `apps/*`
- [x] TypeScript 6.0.3 strict (`noUncheckedIndexedAccess`, `verbatimModuleSyntax`, ESM)
- [x] ESLint 10 flat config; única excepción documentada: `!` permitido en tests
- [x] Vitest 5 + cobertura v8 con umbrales
- [x] tsup 9 para build ESM + `.d.ts` + sourcemaps
- [x] `.gitignore` con `node_modules`, `dist`, `coverage`, `ref/`, `.tmp`

### `packages/schema`

- [x] Modelo `Document → Section → Row → Column → Block` con Zod estricto
- [x] Ajustes tipados de sección, fila y columna
- [x] Metadata de documento (`title`, `language`, `createdAt`, `updatedAt`, `custom`)
- [x] Rejilla de 12 columnas con `span` 1..12 y suma por fila ≤ 12
- [x] IDs únicos en todo el documento y formato seguro
- [x] Límites: 1000 secciones, 200 filas/sección, 12 columnas/fila, 500 bloques/columna
- [x] Registro de bloques (`BlockRegistry`, `defineBlock`, `createBlockRegistry`)
- [x] 7 definiciones de bloque con props Zod + `defaultProps`: `text`, `heading`, `image`, `button`, `divider`, `spacer`, `html`
- [x] Validación de props de bloque con `validateDocument(input, { registry })`
- [x] `safeParseDocument` y `parseDocument` (migración + validación)
- [x] Marco de migraciones `migrateDocument` + `DocumentVersionError` (versión futura y versión sin migración)
- [x] Tests: 21 en `packages/schema/test/schema.test.ts`

### `packages/core`

- [x] Factories con `idFactory` inyectable: documento, sección, fila, columna, bloque
- [x] `createBlock` mezcla `defaultProps` + override y valida props
- [x] Comandos de sección: `insert`, `remove`, `move`, `update`
- [x] Comandos de fila: `insert`, `remove`, `move` (dentro y entre secciones), `update`
- [x] Comandos de columna: `insert`, `remove` (protege última), `move` (dentro y entre filas), `update` (span + ajustes)
- [x] Comandos de bloque: `insert`, `remove`, `move` (entre columnas), `duplicate` (nuevo ID), `update` (merge de props + meta)
- [x] `document/replace` con validación completa
- [x] Validación de capacidad de fila (`ROW_CAPACITY`), últimas columnas (`LAST_COLUMN`), límites (`LIMIT`), IDs duplicados, índices y tipos (`CommandError`)
- [x] Inmutabilidad comprobada en tests (el documento original no cambia)
- [x] Movimientos con semántica de índice final documentada
- [x] `Editor`: dispatch, undo, redo, historial acotado (100 por defecto), no-op sin historial
- [x] `Editor`: eventos con `source` (`dispatch`/`undo`/`redo`), `command`, `previousDocument`
- [x] `Editor`: `subscribe()` con desuscripción y múltiples listeners
- [x] `Editor`: `getSnapshot()` estable (listo para `useSyncExternalStore`)
- [x] `Editor`: `replaceDocument`, `createBlock`, `insertBlock`
- [x] Helpers de árbol: `findRow`, `findColumn`, `findBlock`, `collectDocumentIds`, `collectNodeIds`, `listBlocks`
- [x] `createId` con `crypto.randomUUID` + fallback
- [x] Tests: 69 en 5 archivos (`commands`, `editor`, `factories`, `escape`, `html-export`)

### Export HTML (`core/src/html`)

- [x] `renderDocumentToHtml` (fragmento) y `renderDocumentToStandaloneHtml` (documento completo)
- [x] Validación del documento antes de exportar
- [x] CSS propio `BASE_CSS` con clases `ccb-*` y variables CSS de tema
- [x] Renderers para los 7 bloques incorporados
- [x] Estilos de instancia: sección (`tag`, `maxWidth`, `padding`, `background`, `textColor`, `className`), fila (`gap`, alineación, `stackOnMobile`, `padding`, `background`, `className`), columna (`flex` según `span`, `verticalAlign`, `padding`, `className`)
- [x] Responsive: `ccb-row--stack` apila columnas en móvil
- [x] Escape HTML de texto y atributos
- [x] Saneado de URLs (`sanitizeUrl`) con detección de entidades, mayúsculas y controles
- [x] `sanitizeHtml` como puerto; sin él, texto escapado y bloque `html` omitido
- [x] `allowRawHtml` como escotilla explícita (documentada como insegura)
- [x] Renderers personalizados/override vía `options.renderers`
- [x] Tema y `lang`/`title` en standalone
- [x] 11 tests de export + 5 de escape/URLs

### Documentación y ejemplos

- [x] `README.md` raíz
- [x] `docs/README.md` (índice)
- [x] `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/CHECKLIST.md`
- [x] `docs/RESEARCH.md`, `docs/PARITY.md`
- [x] ADR-0001 estructura y stack
- [x] ADR-0002 modelo del documento
- [x] ADR-0003 comandos e historial
- [x] ADR-0004 export HTML y sanitización
- [x] `docs/tecnica/schema.md`, `docs/tecnica/core.md`, `docs/tecnica/calidad.md`
- [x] `docs/usuario/guia-usuario.md`, `docs/usuario/integracion.md`
- [x] `docs/pruebas/00-pruebas-locales.md`
- [x] Ejemplo generado: `docs/ejemplos/documento-ejemplo.json` y `export-ejemplo.html`
- [x] Script reproducible `dev/scripts/generate-example.ts` (`pnpm ejemplo`)

---

## F2 — Renderizador ✅

- [x] Decisión y ADR del renderizador ([ADR-0005](ADR/0005-renderizador-dom.md)): HTML canónico + reconciliación por `data-ccb-id` (sin VDOM propio)
- [x] Paquete `packages/dom` (`@conexys/content-builder-dom`, privado) con `DomEditor`
- [x] Render del documento con el HTML canónico de `core` (mismos estilos/clases que el export)
- [x] Reconciliación incremental: reutiliza nodos, mueve entre contenedores, inserta/elimina/clona y conserva el bloque en edición
- [x] Modos `edit` y `view`; cambio de modo confirma edición activa
- [x] Selección por clic (bloque/columna/fila/sección), `select`, `subscribeSelection` y `.ccb-selected`
- [x] Edición inline de `text` y `heading` con `contenteditable`
- [x] Commit en blur vía `block/update`; sin dispatch si no hay cambios; `#committingBlockId` evita reconciliación propia
- [x] Pegado solo texto plano; Escape confirma; Enter no salta en títulos
- [x] Placeholder de bloques vacíos (`data-placeholder` + `ccb-editable--empty`)
- [x] Estilos del editor (`EDITOR_CSS = BASE_CSS + EDITOR_ONLY_CSS`) con variables CSS
- [x] Saneado obligatorio en modo edición (`sanitizeHtml`); DOMPurify en demo y tests; bloque `html` seguro
- [x] Renderers personalizados pasados al render de core
- [x] `apps/demo` Vite (sin React): documento de ejemplo, JSON en vivo, Deshacer/Rehacer, Añadir párrafo/título, conmutador edición/presentación
- [x] 40 tests en jsdom en F2 (42 tras añadir tema/bloques opacos en F3): montaje, modos, selección, edición inline, seguridad, reconciliación, casos límite
- [x] Cobertura dom actual: 91,9 % statements, 83,8 % ramas, 98,1 % funciones, 96,7 % líneas
- [x] `pnpm check` incluye typecheck/lint/test/build de dom y build de la demo
- [x] Documentación: `tecnica/dom.md`, ampliación de `usuario/guia-usuario.md` e `usuario/integracion.md`, `pruebas/01-f2-demo.md`
- [ ] Smoke visual en navegador por Braulio (instrucciones en `pruebas/01-f2-demo.md`)
- [ ] e2e Playwright (F4/F8)

## F3 — React ✅

- [x] ADR-0006: capa React sobre `DomEditor`, valor controlado, portales custom y saneado
- [x] `packages/react` como `@conexys/content-builder` (privado hasta F8), peer `react`/`react-dom` ≥ 19; React 19.3.1 en dev
- [x] `DomEditor` ampliado: `theme`, `setTheme`, `opaqueBlockTypes` + 2 tests nuevos
- [x] `<ContentBuilder value onChange editable theme className style registry components sanitizeHtml onSelect onEditorReady injectStyles />`
- [x] `defaultValue` y documento vacío por defecto; handle `ref` con `editor`, `domEditor`, `getSelection`, `select`
- [x] Sincronización de `value` externo con `document/replace` y `onChange` suprimido; contrato de identidad documentado
- [x] Hooks `useContentBuilder`, `useEditorState`, `useEditorSnapshot` con `useSyncExternalStore`
- [x] Bloques custom React: placeholder HTML, `opaqueBlockTypes`, portales por `data-ccb-react-root`, `updateProps`, `selected`, `editable` y `BlockErrorBoundary`
- [x] Estado local del componente custom preservado al reconciliar otros bloques
- [x] DOMPurify por defecto en navegador (`defaultSanitizeHtml`) con fallback SSR y `sanitizeHtml` sustituible
- [x] Tema por variables CSS inline en `.ccb-document`; `EDITOR_CSS` inyectado una vez (`injectStyles`)
- [x] Re-exportes de conveniencia de `core`/`schema`/`dom` desde el entry
- [x] `apps/demo` convertida a Vite + React con `<ContentBuilder />` y bloque custom `notice`
- [x] 22 tests React en jsdom (componente, controlado, undo/redo, tema, saneado, hooks, custom, error boundary)
- [x] Cobertura react: 94,6 % statements, 86,4 % ramas, 97,6 % funciones, 98,4 % líneas
- [x] `pnpm check` incluye typecheck/lint/test/build de react y build de la demo
- [x] Documentación: ADR-0006, `tecnica/react.md`, `pruebas/02-f3-demo.md` y actualización de guías/checklist/parity
- [ ] Playwright/e2e de navegador real (F4/F8)
- [ ] API de plugins global (`registerBlock`/`registerAction`) (F7)

## F4 — UX de edición ✅

- [x] ADR-0007 y diseño de la UI como overlay sobre el viewport de `DomEditor`
- [x] Dependencia `@dnd-kit/core` 6.3.1 añadida al paquete React
- [x] Core: comando `row/set-spans` (batch atómico) + `Editor.createId()` + tests
- [x] Toolbar flotante contextual (bloque/columna/fila/sección): asa de arrastre, etiqueta, mover arriba/abajo, duplicar (bloques), eliminar, ajustes (bloques)
- [x] `measureOverlay`: zonas virtuales, toolbar y resizers relativos al viewport; re-medición con doc/selección/`editable`/`preview`/resize + `ResizeObserver`
- [x] Biblioteca de bloques (`＋ Bloque`): definiciones incorporadas + custom con componente; clic inserta; arrastre inserta en índice del puntero; aviso sin columnas
- [x] Panel de ajustes por bloque (heading, image, button, divider, spacer, html) con `block/update`; nota para texto/custom; cierre por botón/selección/`editable`; aviso de saneado en HTML
- [x] Drag & drop dnd-kit: `PointerSensor` (distancia 4), `DragOverlay`, `DropZone` virtuales, `pointerWithin` filtrado, `applyDropToEditor` en `drop.ts`; bloques/biblioteca/columnas/filas/secciones, no-ops y `CommandError`
- [x] Resizer de columnas: preview `flex` en DOM, dispatch único `row/set-spans` al soltar, mínimo 1 por columna
- [x] Preview `desktop | tablet | mobile`: viewport 768/390 px y apilado forzado en móvil; controles en la demo
- [x] Atajos: Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z/Y, Ctrl/Cmd+D, Delete/Backspace, Escape; ignorados en inputs/textarea/select/contenteditable
- [x] `REACT_UI_CSS` + `CONTENT_BUILDER_CSS` inyectados con `injectStyles`
- [x] Helpers puros: `getSelectionInfo`, `targetColumnId`, move/delete/duplicate, `computeDropIndex`, `pixelsToGridDelta`, `resizeAdjacentSpans`, `getClientPoint`
- [x] Demo F4: topbar Deshacer/Rehacer/Exportar HTML/preview/Modo edición; bloque custom `notice`; export standalone con registry y DOMPurify
- [x] Tests: core 71, react 57 (÷ helpers/drop/editor-ui/settings-panel), total **191**
- [x] Cobertura react 92,7 % líneas / 81,1 % ramas; core 97,9 % / 94,1 %
- [x] E2E Playwright 1.66.1 (Chromium 1260): 3 tests (edición+biblioteca+undo/redo; toolbar+ajustes+preview+export; drag&drop real + resizer)
- [x] `pnpm check` y `pnpm e2e` en verde; `playwright.config.ts` con webServer Vite en 4173
- [x] Documentación: ADR-0007, `tecnica/react.md` actualizada, `pruebas/03-f4-demo.md`, README/ROADMAP/PARITY/ARCHITECTURE/calidad/guías actualizados
- [x] Biblioteca amplia de bloques y búsqueda/categorías (F5, cerrada)
- [ ] DnD por teclado/ARIA y accesibilidad (F7)
- [ ] CI con e2e (F8)

## F5 — Biblioteca de bloques ✅

- [x] 12 bloques nuevos (19 en total): list, quote, subtitle, video (YouTube/youtu.be/Vimeo/URL), audio, icon, form, table, cards, stats, accordion, tabs
- [x] HTML libre ya existente; embed, galería/slider, texto con imagen y botón con icono se difieren a F7 o bloques custom
- [x] Formulario configurable (campos, requeridos, action opcional; HTML estándar sin envío JS)
- [x] Tabla (superRefine de filas), tarjetas (2–4 columnas), estadísticas
- [x] Acordeón (`<details>` nativo) y tabs (radio+CSS hasta 8, sin JS); grid anidado no admitido aún
- [x] Biblioteca con búsqueda, filtro/agrupación por categoría y favoritos en `localStorage` (`ccb-library-favorites-v1`); snippets serializables pendientes F7
- [x] Registro abierto documentado (`defineBlock`, `createBlockRegistry`, `ICON_NAMES`)
- [x] 19 bloques con props Zod, defaults y renderer HTML propio (`builtinHtmlRenderers`); sin componente React por bloque (render único desde core)
- [x] Tests: schema 23, core 82, dom 42, react 61; total **208**; e2e F5 de búsqueda/categorías/favoritos e inserción
- [x] Panel de ajustes: formularios para list/quote/subtitle/video/audio/icon; editor JSON para form/table/cards/stats/accordion/tabs (sustituido en F6 por formularios declarativos)
- [x] `pnpm check` y `pnpm e2e` en verde (4 tests Chromium); cobertura schema 98,6 % líneas · core 98,3 %/90,1 % ramas · react 90,8 %/81,7 %
- [x] Documentación: ADR-0008, `tecnica/schema.md`/`core.md`/`react.md`/`calidad.md`, guías, `pruebas/04-f5-demo.md`, README/ROADMAP/PARITY/ARCHITECTURE/CHECKLIST
- [x] Commit de cierre F5

## F6 — Recursos y texto rico ✅

- [x] Interfaz `UploadAdapter` / `MediaLibrary` (desacoplada) + `AssetItem`, `UploadContext`, `AssetKind`; props `uploadAdapter`/`mediaLibrary` en `ContentBuilder` y en `BlockComponentProps`
- [x] Integración de assets en imagen/vídeo/audio y tarjetas: `AssetField` (URL manual, subir con `accept`/`maxSizeBytes`/estados, `MediaPicker` con búsqueda); aviso si no hay adaptador
- [x] Toolbar de texto rico (`RichTextToolbar`): negrita, cursiva, subrayado, enlace validado, color, alineación, listas, formato de bloque y props `fontSize`/`lineHeight`/`letterSpacing`; `DomEditor.commitEditing()`
- [x] Picker de iconos (`IconPicker`: select + rejilla) y de colores (`ColorPicker`: input + paleta)
- [x] `Modal` reutilizable para `SettingsPanel` y `MediaPicker` (Escape, botón y fondo)
- [x] Formularios declarativos para form/table/cards/stats/accordion/tabs (sustituyen el editor JSON)
- [x] Saneado con DOMPurify por defecto + enlaces con `sanitizeUrl`; tests XSS (DOM, saneador, enlace `javascript:`)
- [x] Tests al cierre de F6: schema 24, core 84, dom 44, react 85; total **237**; 5 e2e (nuevo de texto rico + biblioteca + subida). Tras F6.1: **243** tests y **6** e2e
- [x] `pnpm check`, `pnpm test:coverage` y `pnpm e2e` en verde; cobertura schema 98,6 % líneas · core 98,3 % · dom 96,8 % · react 93,3 %/81,7 % ramas
- [x] Documentación: ADR-0009, `tecnica/{schema,core,dom,react,calidad}`, guías, `pruebas/05-f6-demo.md`, README/ROADMAP/PARITY/ARCHITECTURE/CHECKLIST
- [x] Commit de cierre F6

## F6.1 — Nueva sección con columnas ✅

- [x] Botón `＋ Sección` junto a `＋ Bloque` en modo edición
- [x] `Modal` «Nueva sección» con selector de 1–12 columnas (por defecto 2), Cancelar y Escape
- [x] `equalColumnSpans(count)` con reparto igualitario (suma 12; resto a las primeras)
- [x] Inserción con `section/insert` después de la sección seleccionada o al final; sección vacía y seleccionada; un paso de historial
- [x] Errores de `CommandError` visibles en el diálogo; límite de 1000 secciones
- [x] Tests: helpers +2 (`equalColumnSpans`), `sections.test.tsx` 4, e2e 6.º; total **243** tests
- [x] `pnpm check`, `pnpm test:coverage` y `pnpm e2e` (6 tests) en verde
- [x] Documentación: ADR-0010, `pruebas/06-nueva-seccion.md`, README/ROADMAP/PARITY/ARCHITECTURE/tecnica/guias

## F7 — Extras ⏳ (en curso por fases)

### F7-A — Base de producto ✅

- [x] i18n de UI es/en: prop `locale`, catálogo `esMessages`/`enMessages`, override `messages`, placeholders de edición y etiquetas de bloques
- [x] RTL: prop `dir` + `meta.direction`, `dir` en wrapper/documento/export y CSS lógico
- [x] Autosave adapter con debounce (`autosaveAdapter.save`), estados `pending/saving/saved/error`, `AbortSignal` y sin adaptador = no-op
- [x] Modal con focus trap, restauración del foco y pila para Escape del modal superior
- [x] Atajos configurables y documentados (`ShortcutsConfig`, `Mod`, `null` desactiva)
- [x] Anuncios/aria básicos y foco visible en componentes y controles nuevos
- [x] Tests: schema 25, core 86, dom 46, react 101; total **258**; e2e 7.º (idioma, RTL, autosave)
- [x] Demo F7-A: selector Idioma, checkbox RTL, estado autosave y adaptador de ejemplo
- [x] `pnpm check`, `pnpm test:coverage` y `pnpm e2e` (7 tests) en verde
- [x] Documentación: ADR-0011, `pruebas/07-f7a-demo.md`, README/ROADMAP/PARITY/ARCHITECTURE/técnica/guías

### F7-B — Plantillas y plugins ✅

- [x] Plantillas de página incorporadas (`Landing básica`, `Página de contacto`) y propias (`TemplateDefinition`/`TemplateAdapter`)
- [x] `TemplatesModal` con pestañas Plantillas/Snippets, vista previa saneada, aplicar con `document/replace` y undo, guardar/eliminar
- [x] Adaptador local de plantillas (`localStorage` `ccb-user-templates-v1`) y de snippets (`ccb-user-snippets-v1`) + memoria
- [x] Snippets de bloque: guardar bloque seleccionado, insertar con `editor.insertBlock` (IDs nuevos), eliminar; `loadSnippets` (array/JSON/URL/`{snippets}`)
- [x] API de plugins: `definePlugin`, `PluginRegistry`, `registerBlock`, `registerAction`, `registerPlugin`, `resetPlugins`, `plugins` prop, acciones en toolbar con contexto
- [x] Hooks `onChange`/`onSelect` y `editor.subscribe` documentados; guía de plugins y `demoPlugin` («Insertar aviso plugin») en la demo
- [x] Tests: schema 25, core 86, dom 46, react 114; total **271**; e2e 8.º (plantilla, undo, snippet y plugin)
- [x] `pnpm check`, `pnpm test:coverage` y `pnpm e2e` (8 tests) en verde; cobertura react 88,45 % / 80,22 % ramas
- [x] Documentación: ADR-0012, `pruebas/08-f7b-demo.md`, README/ROADMAP/PARITY/ARCHITECTURE/técnica/guías

### F7-C — Accesibilidad completa y extras ✅ (grid anidado diferido y documentado)

- [x] Drag & drop por teclado (`KeyboardSensor` + `keyboardCoordinateGetter`), navegación con flechas (`keyboardSelection`) y foco visible
- [x] ARIA básica/completa: viewport `tabIndex`/`aria-label`, `aria-live` de selección, roles y `aria-*` en controles
- [x] Auditoría axe (`axe-core` en demo, e2e `wcag2a/aa`, 0 serious/critical) y correcciones de contraste/foco
- [x] Pegado de HTML limpio: `text/html` saneado con DOMPurify/`sanitizeHtml`, títulos solo texto; tests XSS
- [x] Icono SVG subido (`icon.src` + `AssetField` accept SVG); bloque `embed` (20.º bloque incorporado)
- [x] Grid/columnas anidadas: decisión documentada de modelo plano (sin anidar; rejillas con secciones/filas/columnas/cards); diferido a F8+
- [x] Búsqueda y reemplazo (`findDocumentText`/`replaceDocumentText`, modal `Buscar`, un paso de undo)
- [x] Modo lectura documentado (`editable={false}` desde F2)
- [x] `docs/tecnica/accesibilidad.md` y referencias de teclado/accesibilidad
- [x] Tests: schema 26, core 88, dom 48, react 127; total **289**; e2e 9.º (axe + teclado + búsqueda)
- [x] `pnpm check`, `pnpm test:coverage` y `pnpm e2e` (9 tests) en verde; cobertura react 88,69 % / 80,89 % ramas
- [x] Documentación: ADR-0013, `pruebas/09-f7c-demo.md`, README/ROADMAP/PARITY/ARCHITECTURE/técnica/guías

## F8 — Paquete npm ✅ (0.1.0 publicada; demo pública pospuesta)

- [x] `tsup` final del paquete público; `dist/` en `exports` (`types`/`import`/`default`)
- [x] Empaquetado de `core`/`dom`/`schema` dentro de `@conexys/content-builder` y `.d.ts` internos reescritos (`dist/internal/*.d.ts`)
- [x] `pnpm pack` / `npm publish --dry-run` revisado (tarball ~218 KB; consumidor externo runtime + `tsc` OK)
- [x] README público con ejemplos e instalación + `CHANGELOG.md` + `LICENSE`
- [ ] Demo Vite publicada — **pospuesta por decisión de Braulio** (build local listo; no bloquea 0.1.0)
- [x] Changesets + CHANGELOG + semver (`dev/.changeset`, changeset vacío, scripts)
- [x] GitHub Actions CI (`check` + bundle + e2e) y release manual con provenance (`ci.yml`/`release.yml`)
- [x] Playwright e2e en CI (workflow listo; corregido alias de demo para checkout limpio)
- [x] Presupuesto de bundle (`scripts/check-bundle.mjs`, 322.9 KB raw / 63.3 KB gzip; límite 360/100)
- [x] Revisión clean-room final (sin referencias comerciales)
- [x] OK explícito de Braulio antes de `npm publish`; **publicado `@conexys/content-builder@0.1.0`** (`latest`) tras staged release
- [x] Push a `main` en `https://github.com/conexys/conexys-content-builder`
- [x] Instalación y consumo externo desde npm verificados (tarball del registro, runtime Node + `tsc --strict`; 20 bloques)

## Hitos de aceptación

- [ ] v0.1 en npm: render + edición de texto + drag de bloques
- [ ] Paridad funcional con la demo (checklist `PARITY.md`)
- [ ] v1.0 con docs, demo y e2e
