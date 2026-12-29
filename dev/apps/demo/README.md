# apps/demo — demo Vite + React (F3)

Playground Vite + React que usa el componente público **`<ContentBuilder />`** del monorepo. Incluye un bloque custom React (`notice`) para probar el registro y los portales.

## Arrancar

Desde `dev/`:

```bash
pnpm demo
# por defecto http://localhost:5173 (Vite muestra también la URL Network)
```

Para parar: `Ctrl + C`.

## Qué permite probar

- Render del documento con los 7 bloques base y un **bloque custom React** (`notice`, «Aviso React») que cambia de tono con `updateProps`.
- **Edición inline** de texto y títulos; commit al salir del bloque; JSON en vivo y `revision` en el panel.
- **Selección** por clic de bloque/columna/fila/sección y borde azul.
- **Deshacer / Rehacer** vía el handle del componente (`ref.current.editor`).
- **Añadir párrafo / título** en la columna seleccionada.
- Conmutador **Modo edición / presentación** ligado a la prop `editable`.
- Saneado por defecto con **DOMPurify** dentro de `ContentBuilder` (la demo ya no lo cablea a mano).

## Archivos

- `index.html` — página Vite.
- `src/main.tsx` — `<DemoApp />`: estado controlado (`value`/`onChange`), toolbar, panel y `<ContentBuilder />`.
- `src/sample.ts` — documento de ejemplo (incluye el bloque custom `notice`).
- `src/customBlocks.tsx` — definición del bloque `notice` (`defineBlock`), registro de la demo y componente `NoticeBlock`.
- `src/demo.css` — estilos de la carcasa y del bloque custom.
- `public/hero.svg` — ilustración propia usada por el bloque de imagen.

## Notas

- La demo importa `@conexys/content-builder` por workspace (`workspace:*`); sus `exports` apuntan a `src/` hasta F8.
- `vite.config.ts` usa `@vitejs/plugin-react` y `server.host: true` (accesible desde la red local).
- El bloque custom se renderiza con un portal de React dentro del wrapper del bloque; `DomEditor` lo trata como opaco y no pisa su DOM.

Guía paso a paso: [`docs/pruebas/02-f3-demo.md`](../../../docs/pruebas/02-f3-demo.md). Documentación técnica: [`docs/tecnica/react.md`](../../../docs/tecnica/react.md).
