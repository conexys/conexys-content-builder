# Roadmap — @conexys/content-builder

_Última actualización: 29-12-2026_

Objetivo: un paquete **TypeScript + React** para crear y editar contenido HTML con drag & drop (Documento → Sección → Fila → Columna → Bloque), inspirado funcionalmente en un editor comercial de referencia (identidad solo en memoria interna) y reimplementado **clean-room**, sin jQuery.

> Seguimiento operativo en [CHECKLIST.md](CHECKLIST.md). Paridad funcional en [PARITY.md](PARITY.md).

## Estado de fases

| Fase | Estado | Entregable principal |
| --- | --- | --- |
| F0 — Investigación | ✅ Completada | [RESEARCH.md](RESEARCH.md), [PARITY.md](PARITY.md) |
| F1 — Motor (`schema` + `core`) | ✅ Completada | Modelo Zod, comandos, editor, export HTML, 90 tests |
| F2 — Renderizador | ⏳ Siguiente | Modelo de vista puro + adaptador DOM vanilla |
| F3 — React | ⬜ Pendiente | `<ContentBuilder />`, hooks, bloques React, estilo empaquetado |
| F4 — UX de edición | ⬜ Pendiente | Drag & drop, selección, toolbar flotante, resizer, preview |
| F5 — Biblioteca de bloques | ⬜ Pendiente | 16+ bloques y registro abierto |
| F6 — Recursos y texto rico | ⬜ Pendiente | Asset manager desacoplado, toolbar rica, pickers |
| F7 — Extras | ⬜ Pendiente | Plantillas, RTL, atajos, i18n, autosave, plugins, accesibilidad |
| F8 — Paquete npm | ⬜ Pendiente | Build final, README, demo, changesets, CI + publish |

## Decisiones de arranque (29-12-2026)

- Repo local: `/home/brauliorg/conexys-content-builder`. Remoto y push público: cuando Braulio lo autorice.
- Directorios separados: `dev/` (monorepo pnpm) y `docs/` (documentación viva).
- Licencia **MIT**.
- **React 19+** como peer dependency (la capa React llegará en F3).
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

### F2 — Renderizador ⏳

**Objetivo:** render fiel del documento y edición de texto sin depender de React, para poder reutilizarlo desde cualquier adaptador.

- Modelo de vista puro (nodos de vista derivados del documento) en `core` o paquete propio, sin tocar el DOM desde el motor.
- Adaptador DOM vanilla: montaje, actualización incremental por `data-ccb-id`, modo edición y modo presentación.
- Edición inline (`contenteditable`) por bloque de texto, con commit al motor mediante comandos.
- Placeholder de bloque vacío, estados hover/seleccionados básicos.
- Estilos base de editor (no solo de export) con CSS variables.
- Tests de render (sincronización documento → DOM) y smoke manual en `apps/demo`.

**Criterio de cierre:** un documento de ejemplo se renderiza en `apps/demo` y editar un texto actualiza el JSON; `pnpm check` en verde.

### F3 — React ⬜

- Paquete `packages/react` como **`@conexys/content-builder`** (público), peer `react >= 19`, `react-dom >= 19`.
- `<ContentBuilder value onChange editable theme locale ... />` controlado; el documento es la fuente de verdad.
- Hooks: `useContentBuilder`, `useEditorState`, `useEditorSnapshot`; integración con `useSyncExternalStore`.
- Bloques personalizados como componentes React (`registerBlock` o prop `blocks`), con contexto y errores aislados.
- Estilos por CSS variables; soporte de `className` / `style` y `theme`.
- Integración de **DOMPurify** como saneador por defecto en navegador.
- Tests de componentes y primer e2e del flujo valor ↔ edición.

**Criterio de cierre:** `<ContentBuilder />` renderiza y edita un documento controlado en `apps/demo`; cambios de `value` externos se reflejan sin perder historial cuando corresponda.

### F4 — UX de edición ⬜

- Drag & drop con `dnd-kit`: desde biblioteca, y reordenar secciones, filas, columnas y bloques (incluido mover entre columnas).
- Selección con borde y toolbar contextual; diferenciar bloque de texto, elemento y columna.
- Toolbar flotante con acciones P0 (duplicar, eliminar, mover arriba/abajo, ajustes) y toolbar de texto.
- Resizer de columnas con snap a fracciones de la rejilla y control de `span` (suma ≤ 12).
- Panel de ajustes por sección, fila, columna y bloque.
- Preview desktop/tablet/mobile con contenedor de ancho simulado.
- Atajos: Esc, Supr, Ctrl/Cmd+Z/Y, duplicar, etc. (base para F7).
- Playwright e2e: añadir bloque, editar texto, mover bloque, deshacer, exportar.

**Criterio de cierre:** flujos clave de la demo cubiertos por e2e y sin errores de consola.

### F5 — Biblioteca de bloques ⬜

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
- Plantillas de bloque (snippets) precargadas y serializables.
- Cada bloque: props Zod, `defaultProps`, renderer HTML, componente React (F3), panel de ajustes declarativo.

**Criterio de cierre:** biblioteca con al menos 16 bloques, todos con test unitario y uno e2e de inserción.

### F6 — Recursos y edición rica ⬜

- Asset manager desacoplado: `uploadAdapter` / `mediaLibrary` inyectados; placeholder si no hay adaptador.
- Toolbar de texto rico: negrita, cursiva, subrayado, enlace, color, alineación, listas, títulos, tamaño, línea y espaciado.
- Picker de iconos y colores; modal de ajustes reutilizable.
- Saneado de HTML al entrar y al salir (DOMPurify en el adaptador React; el núcleo solo confía en el puerto).
- Tests de sanitización con casos XSS.

**Criterio de cierre:** editar texto con formato en la demo produce HTML limpio y un documento válido; subir imagen funciona con un adaptador de ejemplo.

### F7 — Extras ⬜

- Plantillas de página y guardado/carga de plantillas del usuario.
- RTL (atributo `dir` + estilos lógicos).
- Atajos de teclado completos y accesibilidad: navegación, foco, roles ARIA, anuncios, contraste.
- i18n de la UI (`es`/`en`) con archivos de mensajes; fechas/números no aplican.
- Autosave adapter con debounce.
- API de plugins (`registerBlock`, `registerAction`, hooks `onChange` / `onSelect`) y eventos públicos.
- Múltiples áreas editables (si aporta valor) y modo solo lectura.

**Criterio de cierre:** auditoría básica de accesibilidad (teclado + axe sin errores críticos) y guía de plugins.

### F8 — Paquete npm ⬜

- `tsup` para el paquete público; **empaquetar `core` y `schema`** en `@conexys/content-builder` (o subpaths documentados) con `.d.ts`.
- Reemplazar la exportación interna a `src/` por `dist/` y validar publicación con `pnpm pack` / `npm publish --dry-run`.
- README con ejemplos, API y recipes; demo pública en Vite.
- Changesets + versionado semver; CHANGELOG.
- GitHub Actions: CI (`check`) y publish con provenance; `npm publish` solo con OK explícito de Braulio.
- Playwright e2e en CI; presupuesto de bundle.
- Revisión legal clean-room final (sin nombres de clases ni assets de la referencia).

**Criterio de cierre:** `@conexys/content-builder@0.1.0` (o versión pactada) publicada y consumible desde un proyecto externo.

## Hitos de aceptación

1. **v0.1 en npm**: render + edición de texto + drag de bloques.
2. **Paridad funcional** con la demo de referencia (checklist en `PARITY.md`).
3. **v1.0**: documentación completa, demo pública, e2e y API estable.

## Fuera de alcance en v1 (propuesta)

- IA generativa (Code Chat, generación de imágenes) de la versión comercial: no está en el roadmap del encargo; se puede añadir como plugin más adelante.
- Editor de imagen destructivo (crop/color/filtros): valorado en F7+ si Braulio lo prioriza.
- Colaboración en tiempo real: los comandos son serializables, pero no hay CRDT/OT planificado.
