# apps/demo — demo Vite + React (F6)

Playground Vite + React que usa **`<ContentBuilder />`** del monorepo. Incluye un bloque custom React (`notice`) y ejercita la UX de edición F4, la biblioteca de bloques F5 (19 bloques + custom) y las novedades F6: texto rico, gestor de recursos de ejemplo, pickers, modal y formularios declarativos.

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
- **Nueva sección** (`＋ Sección`): modal para elegir 1–12 columnas; se inserta tras la sección seleccionada o al final, con anchos que suman 12.
- **Ajustes por bloque**: formularios declarativos para todos los bloques incorporados (incluidos form/table/cards/stats/accordion/tabs); nota para texto/custom.
- **Texto rico**: al seleccionar el texto del hero aparece la toolbar de formato (negrita, cursiva, subrayado, listas, formato de bloque, color, enlace, alineación, tamaño, interlineado y espaciado).
- **Recursos F6**: `uploadAdapter` y `mediaLibrary` de ejemplo en `src/main.tsx`; en imagen, vídeo y audio se puede subir o elegir de la biblioteca.
- **Drag & drop** con dnd-kit: bloques entre columnas, columnas entre filas, filas entre secciones y secciones; el bloque en edición se protege.
- **Resizer** de columnas: arrastra el separador; los spans se actualizan en un solo paso de historial.
- **Preview** Escritorio / Tableta / Móvil (con apilado forzado en móvil).
- **Atajos** (fuera de inputs): Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z/Y, Ctrl/Cmd+D, Delete, Escape.
- **Deshacer / Rehacer**, **Exportar HTML** (descarga standalone con registry y DOMPurify) y **Modo edición** en la topbar.
- **JSON en vivo** y estado de revisión/selección en el panel derecho.

## Archivos

- `index.html` — página Vite (título Demo F6).
- `src/main.tsx` — `<DemoApp />`: estado controlado, topbar, panel, `<ContentBuilder />`.
- `src/sample.ts` — documento de ejemplo (bloques base + `notice`).
- `src/customBlocks.tsx` — definición `notice`, registro de la demo y componente `NoticeBlock`.
- `src/demo.css` — carcasa, preview y bloque custom.
- `e2e/demo.spec.ts` — tests Playwright (6).
- `public/hero.svg`.

## Notas

- `vite.config.ts` usa `@vitejs/plugin-react` y `server.host: true`.
- El bloque custom se renderiza por portal React; `DomEditor` lo trata como opaco.
- Playwright: `pnpm e2e` desde `dev/` (webServer en `127.0.0.1:4173`). Si falta Chromium: `pnpm exec playwright install chromium`.

Guía paso a paso: [`docs/pruebas/05-f6-demo.md`](../../../docs/pruebas/05-f6-demo.md) y [06-nueva-seccion.md](../../../docs/pruebas/06-nueva-seccion.md) (F4 en [03-f4-demo.md](../../../docs/pruebas/03-f4-demo.md)). Técnica: [`docs/tecnica/react.md`](../../../docs/tecnica/react.md).
