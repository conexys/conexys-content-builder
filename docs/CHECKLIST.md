# Checklist — @conexys/content-builder

_Actualizado: 29-12-2026_

Regla: una casilla se marca solo cuando hay **evidencia** (test, comando verde o documento). Al cerrar una fase se actualizan este checklist, [ROADMAP.md](ROADMAP.md), [PARITY.md](PARITY.md), `CONTEXT.md` y la guía de pruebas.

## Puerta de calidad (siempre)

- [x] `pnpm typecheck` en verde (schema, core, dom, react y demo)
- [x] `pnpm lint` en verde (ESLint 10 + typescript-eslint strict; excepción `!` en tests `.ts`/`.tsx`)
- [x] `pnpm test` en verde (**154 tests**: 21 schema + 69 core + 42 dom + 22 react)
- [x] `pnpm build` en verde (schema + core + dom + react + demo Vite)
- [x] `pnpm test:coverage` por encima del umbral (schema 98,1 % líneas; core 97,9 %; dom 96,7 % líneas / 83,8 % ramas; react 98,4 % líneas / 86,4 % ramas)
- [x] `pnpm ejemplo` genera `docs/ejemplos/` sin errores
- [x] `pnpm demo` arranca Vite + React (build de la demo verificado; instrucciones en `pruebas/02-f3-demo.md`)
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

## F4 — UX de edición ⏳

- [ ] Dependencia `@dnd-kit/*` aprobada y añadida
- [ ] Drag & drop desde biblioteca
- [ ] Reordenar secciones, filas, columnas y bloques; mover entre columnas
- [ ] Selección con borde y estado
- [ ] Toolbar flotante contextual (texto / elemento / columna)
- [ ] Edición inline de texto en el DOM
- [ ] Resizer de columnas con snap y límite de suma 12
- [ ] Panel de ajustes por sección/fila/columna/bloque
- [ ] Preview desktop / tablet / mobile
- [ ] Atajos básicos (Esc, Supr, Ctrl/Cmd+Z/Y, duplicar)
- [ ] e2e Playwright: añadir bloque, editar texto, mover bloque, deshacer, exportar
- [ ] `docs/usuario/guia-usuario.md` actualizada con la UI real

## F5 — Biblioteca de bloques ⬜

- [ ] Lista, cita, título con subtítulo, texto con imagen
- [ ] Vídeo, audio, galería, icono, SVG
- [ ] Formulario configurable
- [ ] Tabla, tarjetas, estadísticas
- [ ] Acordeón, tabs, grid controlado
- [ ] Embed / HTML avanzado
- [ ] Biblioteca con búsqueda, categorías y snippets
- [ ] Registro abierto (`registerBlock`) documentado
- [ ] ≥ 16 bloques con props Zod, defaults, renderer HTML y componente React
- [ ] Tests unitarios por bloque; e2e de inserción

## F6 — Recursos y texto rico ⬜

- [ ] Interfaz `UploadAdapter` / `MediaLibrary` (desacoplada)
- [ ] Integración de assets en bloques de imagen/vídeo/audio
- [ ] Toolbar de texto rico (negrita, cursiva, subrayado, enlace, color, alineación, listas, títulos, tamaño, interlineado)
- [ ] Picker de iconos y de colores
- [ ] Modal de ajustes reutilizable
- [ ] Saneado de HTML al entrar y al salir (DOMPurify en React)
- [ ] Tests XSS y de round-trip de formato

## F7 — Extras ⬜

- [ ] Plantillas de página y de usuario
- [ ] RTL
- [ ] Atajos completos
- [ ] i18n es/en de la UI
- [ ] Autosave adapter
- [ ] API de plugins (`registerBlock`, `registerAction`, hooks)
- [ ] Accesibilidad: teclado, ARIA, foco, auditoría axe
- [ ] Modo lectura / múltiples áreas (si se decide)
- [ ] Documentar referencias de teclado y accesibilidad

## F8 — Paquete npm ⬜

- [ ] `tsup` final del paquete público; `dist/` en `exports`
- [ ] Empaquetado de `core`/`schema` (o subpaths) y `.d.ts` correctos
- [ ] `pnpm pack` / `npm publish --dry-run` revisado
- [ ] README público con ejemplos e instalación
- [ ] Demo Vite publicada
- [ ] Changesets + CHANGELOG + semver
- [ ] GitHub Actions CI (`check`) y publish con provenance
- [ ] Playwright e2e en CI
- [ ] Presupuesto de bundle
- [ ] Revisión clean-room final
- [ ] OK explícito de Braulio antes de `npm publish`

## Hitos de aceptación

- [ ] v0.1 en npm: render + edición de texto + drag de bloques
- [ ] Paridad funcional con la demo (checklist `PARITY.md`)
- [ ] v1.0 con docs, demo y e2e
