# apps/demo — demo Vite + React (F5)

Playground Vite + React que usa **`<ContentBuilder />`** del monorepo. Incluye un bloque custom React (`notice`) y ejercita la UX de edición F4 y la biblioteca de bloques F5 (19 bloques incorporados + custom, búsqueda, categorías, favoritos y editor JSON).

## Arrancar

Desde `dev/`:

```bash
pnpm demo
# por defecto http://localhost:5173 (Vite muestra también la URL Network)
```

Para parar: `Ctrl + C`.

## Qué permite probar

- Render con los 7 bloques base + bloque custom React **`notice`** («Aviso React», botón de tono con `updateProps`).
- **Toolbar flotante** al seleccionar bloque/columna/fila/sección: arrastrar (asa), mover arriba/abajo, duplicar (bloques), eliminar y ajustes (bloques).
- **Biblioteca** (`＋ Bloque`): clic para insertar en la columna destino o arrastrar un ítem a una columna.
- **Ajustes por bloque**: formularios de heading, image, button, divider, spacer y html; nota para texto/custom.
- **Drag & drop** con dnd-kit: bloques entre columnas, columnas entre filas, filas entre secciones y secciones; el bloque en edición se protege.
- **Resizer** de columnas: arrastra el separador; los spans se actualizan en un solo paso de historial.
- **Preview** Escritorio / Tableta / Móvil (con apilado forzado en móvil).
- **Atajos** (fuera de inputs): Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z/Y, Ctrl/Cmd+D, Delete, Escape.
- **Deshacer / Rehacer**, **Exportar HTML** (descarga standalone con registry y DOMPurify) y **Modo edición** en la topbar.
- **JSON en vivo** y estado de revisión/selección en el panel derecho.

## Archivos

- `index.html` — página Vite (título Demo F5).
- `src/main.tsx` — `<DemoApp />`: estado controlado, topbar, panel, `<ContentBuilder />`.
- `src/sample.ts` — documento de ejemplo (bloques base + `notice`).
- `src/customBlocks.tsx` — definición `notice`, registro de la demo y componente `NoticeBlock`.
- `src/demo.css` — carcasa, preview y bloque custom.
- `e2e/demo.spec.ts` — tests Playwright (3).
- `public/hero.svg`.

## Notas

- `vite.config.ts` usa `@vitejs/plugin-react` y `server.host: true`.
- El bloque custom se renderiza por portal React; `DomEditor` lo trata como opaco.
- Playwright: `pnpm e2e` desde `dev/` (webServer en `127.0.0.1:4173`). Si falta Chromium: `pnpm exec playwright install chromium`.

Guía paso a paso: [`docs/pruebas/03-f4-demo.md`](../../../docs/pruebas/03-f4-demo.md). Técnica: [`docs/tecnica/react.md`](../../../docs/tecnica/react.md).
