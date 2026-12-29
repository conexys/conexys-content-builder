# Matriz de paridad funcional

_Actualizada: 29-12-2026 (tras F1)_

Referencia: editor comercial de terceros (identidad solo en memoria interna). Esta matriz mide **paridad de experiencia y capacidades**, no igualdad de implementación. Todo lo demás se reimplementa clean-room.

Leyenda de estado:

- ✅ **Hecho** — implementado y con test o evidencia.
- 🟡 **Parcial** — motor/datos listos, falta UI o integración.
- ⬜ **Pendiente** — planificado.
- ❌ **Fuera de v1** — no entra en el alcance actual (se puede replantear).

Prioridades: **P0** imprescindible para v0.1/paridad básica; **P1** paridad relevante; **P2** extra.

## 1. Documento y motor

| Funcionalidad | Referencia | Prio | Fase | Estado | Notas |
| --- | --- | --- | --- | --- | --- |
| Modelo Sección → Fila → Columna → Bloque | Filas/columnas/elementos | P0 | F1 | ✅ | JSON validado con Zod |
| Rejilla de columnas y anchuras | Columnas redimensionables | P0 | F1 / F4 | 🟡 | `span` 1..12, suma ≤ 12; resizer en F4 |
| Filas apiladas en móvil | Responsive | P0 | F1 / F4 | 🟡 | Clase `ccb-row--stack` por defecto; control en ajustes |
| Documento versionado y migraciones | `loadHtml`/`html` sin versión | P0 | F1 | ✅ | `version` + marco de migraciones; aún sin migraciones reales |
| Validación de esquema y límites | — | P0 | F1 | ✅ | `validateDocument`, `parseDocument` |
| IDs únicos y estables | — | P0 | F1 | ✅ | `[A-Za-z0-9_-]` únicos |
| Comandos insertar / eliminar / mover / duplicar / actualizar | Acciones de UI | P0 | F1 | ✅ | Secciones, filas, columnas, bloques |
| Undo / Redo | Botones `undo`/`redo` | P0 | F1 / F4 | 🟡 | Motor ✅ con historial acotado; botones F4 |
| Eventos y suscripción | `onRender`, `onChange`, `onContentClick` | P0 | F1 / F3 | 🟡 | `subscribe` + eventos de cambio ✅; hooks/click F3/F4 |
| Inmutabilidad y estructura compartida | — | P0 | F1 | ✅ | Tests explícitos |
| Selección de nodo en el estado | Selección visual | P0 | F4 | ⬜ | No incluida en F1 |
| Serialización a JSON | `html()` (HTML) | P0 | F1 | ✅ | Nuestro canónico es JSON; HTML es export |
| Importación desde HTML | `loadHtml` | P1 | F2+ | ⬜ | Solo si producto lo pide; no bloquea v0.1 |
| Límites de tamaño | — | P1 | F1 | ✅ | 1000 secciones / 200 filas / 500 bloques |
| Presupuesto de rendimiento en documentos grandes | — | P1 | F4/F8 | ⬜ | Medir historial por snapshots |

## 2. Export HTML y seguridad

| Funcionalidad | Referencia | Prio | Fase | Estado | Notas |
| --- | --- | --- | --- | --- | --- |
| Export HTML de fragmento | `html()` | P0 | F1 | ✅ | `renderDocumentToHtml` |
| Export HTML standalone con CSS embebido | Runtime + CSS externo | P0 | F1 | ✅ | `renderDocumentToStandaloneHtml` |
| Clases y CSS propios | CSS de la librería | P0 | F1 | ✅ | Prefijo `ccb-`, CSS propio |
| Tema por variables CSS | Temas | P0 | F1 / F3 | 🟡 | Variables y `theme` en export ✅; provider React F3 |
| Saneado de HTML con DOMPurify | Limpieza de pegado | P0 | F1 / F3 / F6 | ✅ | Puerto `sanitizeHtml`, DOMPurify por defecto en React, enlaces validados con `sanitizeUrl`; tests XSS |
| Política por defecto segura | — | P0 | F1 | ✅ | Texto escapado; bloque `html` omitido sin saneador |
| Escotilla HTML crudo explícita | Editor HTML | P1 | F1 | ✅ | `allowRawHtml` (documentada como insegura) |
| Saneado de URLs (javascript:, data:, entidades) | — | P0 | F1 | ✅ | `sanitizeUrl` con tests |
| Renderers personalizados de bloque | Plugins | P1 | F1 | ✅ | `options.renderers` |
| Runtime de presentación (interactividad) | Runtime separado | P1 | F5/F7 | 🟡 | Tabs sin JS (radio+CSS) y acordeón nativo `<details>`; resto de runtime en F7 |
| Export a plantilla / JSON portable | Snippets | P1 | F7-B | ✅ | Plantillas de página + propias (JSON) con vista previa y apply/undo |

## 3. Render y React

| Funcionalidad | Referencia | Prio | Fase | Estado | Notas |
| --- | --- | --- | --- | --- | --- |
| Renderer DOM sin framework | JS vanilla + jQuery/ES6 | P0 | F2 | ✅ | `packages/dom` (`DomEditor`), HTML canónico + reconciliación por ID |
| Modo edición y modo presentación | Editing / viewing | P0 | F2 | ✅ | `edit`/`view`; cambiar a `view` confirma edición activa |
| `<ContentBuilder value onChange />` controlado | Clase JS + React examples | P0 | F3 | ✅ | React 19+; `defaultValue`, handle por ref, sincronización externa |
| Hooks `useContentBuilder`, `useEditorState`, `useEditorSnapshot` | — | P0 | F3 | ✅ | `useSyncExternalStore` sobre `getSnapshot`/`subscribe` |
| Bloques custom con componentes React | Plugins | P1 | F3/F5 | 🟡 | `components` + `registry` con portales y error boundary; API global de plugins F7 |
| Estilos del editor por CSS variables | CSS propio + temas | P0 | F3 | ✅ | `EDITOR_CSS` inyectado + `theme` por instancia |
| SSR / Next.js seguro | Ejemplos Next.js | P2 | F8 | 🟡 | Renderiza wrapper vacío en servidor y monta en cliente; validar hidratación en F8 |

## 4. UX de edición

| Funcionalidad | Referencia | Prio | Fase | Estado | Notas |
| --- | --- | --- | --- | --- | --- |
| Añadir bloque desde biblioteca (`+`) | Botón `+` / snippets | P0 | F5 | ✅ | 19 bloques + custom; búsqueda, categorías y favoritos; clic y arrastre |
| Drag & drop de bloques | Drag & drop | P0 | F4 | ✅ | `@dnd-kit/core` (PointerSensor); bloque entre columnas y desde biblioteca |
| Reordenar secciones / filas / columnas / bloques | Sí | P0 | F4 | ✅ | Asa de arrastre en toolbar + drop zones; botones arriba/abajo; teclado F7 |
| Mover bloques entre columnas | Sí | P0 | F4 | ✅ | `applyDropToEditor` + `block/move`; no-ops y capacidad controlados |
| Selección con borde | Sí | P0 | F2/F4 | ✅ | Borde por clic + toolbar contextual por tipo de nodo |
| Toolbar flotante contextual | Toolbar principal/elemento/icono | P0 | F4/F6 | 🟡 | Toolbar contextual básica + toolbar rica de texto F6; dos filas configurables y accesibilidad F7 |
| Edición inline de texto | `contenteditable` | P0 | F2/F4 | ✅ | Texto y títulos editables con commit en blur; formato rico en F6 |
| Placeholders de bloques vacíos | Sí | P1 | F2 | ✅ | `data-placeholder` + `ccb-editable--empty` |
| Reconciliación incremental por `data-ccb-id` | — | P0 | F2 | ✅ | Reutiliza/mueve nodos; no pisa el bloque en edición |
| Toolbar de texto rico | Negrita, enlace, color, alineación, listas… | P0 | F6 | ✅ | `RichTextToolbar` en bloque `text`: negrita, cursiva, subrayado, listas, formato de bloque, color y enlace validado |
| Controles tipográficos avanzados (tamaño, interlineado, letter-spacing) | Sí | P1 | F6 | 🟡 | Props de bloque `fontSize`/`lineHeight`/`letterSpacing` + toolbar; no por selección parcial |
| Resizer de columnas | Sí | P0 | F4 | ✅ | Arrastre con preview flex + comando batch `row/set-spans` |
| Panel de ajustes por sección/fila/columna/bloque | "Preferencias" | P0 | F4/F5/F6 | 🟡 | Formularios declarativos para todos los bloques (incluidos form/table/cards/stats/accordion/tabs); estructuras vía toolbar/DnD; custom con nota |
| Preview desktop/tablet/mobile | Preview / zoom | P0 | F4 | ✅ | Anchos simulados 768/390 px y apilado forzado en móvil |
| Preview de página / zoom | Sí | P1 | F4/F7 | ⬜ | — |
| Atajos de teclado | Documentados | P1 | F4/F7-C | ✅ | Configurables F7-A + navegación/DnD por teclado F7-C |
| Crear sección nueva con N columnas | Sí | P0 | F6.1 | ✅ | Botón `＋ Sección`, modal 1–12 columnas, reparto igualitario (suma 12); se inserta tras la sección seleccionada o al final |
| Búsqueda y reemplazo | `searchreplace` | P2 | F7-C | ✅ | `findDocumentText`/`replaceDocumentText` + modal Buscar; literal sensible a mayúsculas |
| Modo canvas | Sí | P2 | F7+ | ⬜ | Evaluar más adelante |
| Múltiples áreas editables | Sí | P2 | F7 | ⬜ | Evaluar más adelante |
| Selector de color | Sí | P1 | F6 | ✅ | `ColorPicker` (input color + paleta) en divider e icono |
| Selector de iconos / SVG | Sí | P1 | F7-C | ✅ | `IconPicker` (12 SVG propios) + `icon.src` con AssetField SVG subido/elegido |
| Pegar HTML limpiando markup | Opciones de pegado | P1 | F7-C | ✅ | HTML saneado con DOMPurify e insertado con Range; títulos solo texto |

## 5. Biblioteca de bloques

| Bloque | Referencia | Prio | Fase | Estado | Notas |
| --- | --- | --- | --- | --- | --- |
| Texto | Sí | P0 | F1/F2 | 🟡 | Motor + export + edición inline ✅; toolbar rica F6 |
| Título (h1–h6) | Sí | P0 | F1/F2 | 🟡 | Motor + export + edición inline ✅; toolbar/panel F4/F6 |
| Imagen | Sí | P0 | F1 | 🟡 | Motor + export HTML ✅ (alt, pie, enlace, alineación) |
| Botón | Sí | P0 | F1 | 🟡 | Motor + export HTML ✅ (variantes, enlace, newTab) |
| Separador | Sí | P0 | F1 | ✅ | Motor + export HTML |
| Espaciador | Sí | P0 | F1 | ✅ | Motor + export HTML |
| HTML libre | Sí | P0 | F1 | ✅ | Motor + export HTML con política de saneado |
| Lista | Sí | P0 | F5 | ✅ | `list` (ordenada/no, items, alineación) |
| Cita | Sí | P1 | F5 | ✅ | `quote` con cita y atribución |
| Título + subtítulo / texto con imagen | Sí | P1 | F5 | 🟡 | `subtitle` ✅; texto con imagen no (componer columnas) |
| Vídeo (YouTube/Vimeo/URL) | Sí | P0 | F5 | ✅ | `video`: iframe (youtube-nocookie/Vimeo) o `<video>` |
| Audio | Sí | P1 | F5 | ✅ | `audio` (controls, título/pie) |
| Galería / slider | Plugins | P2 | F5/F7 | ⬜ | Puede ser plugin |
| Icono / SVG | Sí | P1 | F5 | ✅ | `icon` con 12 SVG propios (`ICON_NAMES`); SVG subido en F6/F7 |
| Formulario | Sí | P1 | F5 | ✅ | `form` (campos, requeridos, action); HTML estándar sin envío JS |
| Tabla | Sí | P1 | F5 | ✅ | `table` con cabeceras/rows/caption y validación de filas |
| Tarjetas / estadísticas | Sí | P1 | F5 | ✅ | `cards` (2–4 cols) y `stats` |
| Acordeón | Sí | P1 | F5 | ✅ | `accordion` con `<details>` nativo |
| Tabs | Sí | P1 | F5 | ✅ | `tabs` radio+CSS, máx. 8, sin JS |
| Grid / columnas anidadas controladas | Sí | P1 | F7-C | 🟡 | Modelo plano por diseño: no se anidan contenedores; rejillas con secciones/filas/columnas/cards; diferido a F8+ |
| Embed | Plugins | P2 | F7-C | ✅ | Bloque incorporado `embed` con URL saneada, título y proporción |
| Registro abierto de bloques | Plugins | P1 | F1 | ✅ | `BlockRegistry` + `defaultProps` + renderer HTML |
| Biblioteca con búsqueda y categorías | Snippets modal | P1 | F5 | ✅ | Búsqueda label/tipo/categoría, filtro/agrupación y favoritos `localStorage` |

## 6. Recursos, texto rico y datos

| Funcionalidad | Referencia | Prio | Fase | Estado | Notas |
| --- | --- | --- | --- | --- | --- |
| Asset manager desacoplado (`uploadAdapter`, `mediaLibrary`) | Upload + file picker | P0 | F6 | ✅ | `UploadAdapter`/`MediaLibrary`/`AssetItem`; `AssetField` + `MediaPicker`; props en `ContentBuilder` y bloques custom |
| Subida de imágenes | Sí | P0 | F6 | ✅ | `AssetField` con `uploadAdapter` (límite, estados, errores); demo con adaptador simulado |
| Tag personalizado / metadata CMS | "Custom tags" | P2 | F7 | 🟡 | `meta.custom` ya existe; UI/mapeo pendiente |
| Limpieza de markup de extensiones | Sí | P2 | F6 | 🟡 | DOMPurify por defecto; allowlist específica/extensiones en F7 |
| Editor de imagen (recorte, color, filtros) | Sí | P2 | F7+ | ❌ | Fuera de v1; reevaluar |
| Cabeceras personalizadas para peticiones | Sí | P2 | F6/F7 | ⬜ | Según adaptadores |

## 7. Extras y ecosistema

| Funcionalidad | Referencia | Prio | Fase | Estado | Notas |
| --- | --- | --- | --- | --- | --- |
| Plantillas de página | Templates | P1 | F7-B | ✅ | 2 incorporadas + propias, modal con pestañas, vista previa y undo |
| Biblioteca de bloques descargable/archivo | `loadSnippets` | P1 | F7-B | ✅ | Snippets locales (`ccb-user-snippets-v1`) y `loadSnippets` desde array/JSON/URL |
| i18n de UI (es/en) | Language files | P1 | F7-A | ✅ | Catálogos es/en, `locale`, `messages`, placeholders y etiquetas de bloques |
| RTL | Sí | P1 | F7-A | ✅ | `dir`/`meta.direction`, export con `dir`, CSS lógico |
| Autosave adapter | — | P2 | F7-A | ✅ | `autosaveAdapter.save` con debounce, estados y `AbortSignal` |
| API de plugins (`registerBlock`, `registerAction`, hooks) | Plugin guide | P1 | F7-B | ✅ | Registro global/declarativo, acciones en toolbar, `onChange`/`onSelect` + `editor.subscribe` |
| Accesibilidad (teclado, ARIA, foco) | Documentada | P0 | F7-C | ✅ | Navegación/DnD teclado, aria-live, focus trap, foco visible y axe sin serious/critical en demo |
| Modo solo lectura | Viewing mode | P1 | F2/F7 | ✅ | `editable={false}` desde F2; documentado en F7-A/F7-C |
| AI Code Chat / generación de imágenes | Sí (v6) | — | — | ❌ | Fuera de v1 |
| Compatibilidad con Bootstrap/Tailwind/Foundation | Sí | — | — | ❌ | CSS propio; el consumidor puede sobrescribir |
| Runtime separado | Sí | — | — | ❌ | Los bloques interactivos resolverán su comportamiento |

## 8. Calidad, empaquetado y publicación

| Funcionalidad | Referencia | Prio | Fase | Estado | Notas |
| --- | --- | --- | --- | --- | --- |
| Tests unitarios/de integración | — | P0 | F1–F7-C | ✅ | 289 tests (26 schema + 88 core + 48 dom + 127 react); cobertura schema 98,6 % / core 98,3 % / dom 94,9 % / react 92,9 % líneas |
| Lint + typecheck estrictos | — | P0 | F1–F4 | ✅ | `pnpm check` |
| Build ESM + `.d.ts` (paquetes internos) | — | P0 | F1–F4 | ✅ | `schema` + `core` + `dom` + `react`; build de la demo Vite |
| Build del paquete público único | Paquete npm | P0 | F8 | ⬜ | Pendiente empaquetar core/schema |
| README + docs de usuario | Docs | P0 | F1/F8 | 🟡 | Docs internas y guías ✅; README público final F8 |
| Demo Vite | Demo pública | P0 | F2+ | ✅ | `apps/demo` React (F4): toolbar, biblioteca, ajustes, resizer, preview, export HTML, bloque custom `notice` y JSON en vivo |
| e2e Playwright | — | P0 | F4/F6/F7/F8 | 🟡 | 9 tests en Chromium (F4–F7-C) ✅, incluida auditoría axe; en CI y más flujos en F8 |
| Changesets + semver | — | P0 | F8 | ⬜ | — |
| CI + publish con provenance | — | P0 | F8 | ⬜ | — |
| Presupuesto de bundle en CI | — | P1 | F8 | ⬜ | — |
| Licencia MIT | — | P0 | F1 | ✅ | Ver `LICENSE` |
| Clean-room verificable | — | P0 | Todas | ✅ | `ref/` ignorado; sin assets de la referencia |

## Resumen

- **F1 (motor + export):** base P0 de documento, comandos, historial, validación y export seguro. Los bloques base existen a nivel de datos/HTML.
- **F2 (render DOM):** `DomEditor` con modos edición/presentación, selección básica, edición inline de texto/títulos, placeholders, reconciliación incremental y demo Vite.
- **F3 (React):** `@conexys/content-builder` con `<ContentBuilder />` controlado, hooks, bloques custom por componentes React, DOMPurify por defecto, tema por CSS variables y demo React.
- **F4 (UX):** toolbar contextual, biblioteca (clic + arrastre), panel de ajustes por bloque, drag & drop (bloques, columnas, filas y secciones), resizer con comando batch, preview desktop/tablet/mobile, atajos base y e2e Playwright en Chromium.
- **Pendiente crítico para v0.1:** F5 (biblioteca completa y búsqueda/categorías), F6 (texto rico/assets), F8 (npm/CI).
- **Paridad visual con la demo:** la base visual y la UX principal ya se pueden comparar en `apps/demo`; la paridad fina de toolbars/atajos/accesibilidad se irá marcando en F5–F7 sin copiar estilos de la referencia.
