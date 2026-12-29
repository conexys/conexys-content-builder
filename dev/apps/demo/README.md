# apps/demo — demo F2 (Vite, sin React)

Playground Vite para probar el motor `core` y el renderizador DOM vanilla (`packages/dom`) en modo edición y presentación. No usa React todavía (la capa React llega en F3).

## Arrancar

Desde `dev/`:

```bash
pnpm demo
# abre la URL que muestre Vite, por defecto http://localhost:5173
```

Para parar, `Ctrl + C` en el terminal.

## Qué permite probar

- Render del documento de ejemplo con los 7 bloques base y el CSS `ccb-*`.
- **Edición inline** de bloques de texto y títulos (`contenteditable`): escribe y haz clic fuera (o pulsa `Escape`) para confirmar el cambio.
- Panel lateral con el **JSON en vivo**, `revision` del editor y selección actual.
- **Deshacer / Rehacer** (botones) sobre el historial del `Editor`.
- **Añadir párrafo / Añadir título** en la columna seleccionada (o en la primera si no hay selección).
- **Selección** por clic de bloque, columna, fila o sección (borde azul).
- Conmutador **Modo edición / presentación**.
- El bloque HTML del ejemplo pasa por **DOMPurify** al renderizar y al confirmar HTML.

## Archivos

- `index.html` — página Vite.
- `src/main.ts` — cableado de `Editor`, `DomEditor` y los controles de la demo.
- `src/sample.ts` — documento JSON de ejemplo.
- `src/demo.css` — estilos de la carcasa (topbar, panel, etc.).
- `public/hero.svg` — ilustración propia usada por el bloque de imagen.

## Notas

- La demo importa los paquetes internos por workspace (`workspace:*`); sus `exports` apuntan a `src/` hasta F8.
- En modo edición `DomEditor` exige un `sanitizeHtml`; aquí es DOMPurify.
- `EDITOR_CSS` (que incluye `BASE_CSS`) se inyecta desde `main.ts` en un `<style>`.

Para instrucciones paso a paso de pruebas, ver
[`docs/pruebas/01-f2-demo.md`](../../../docs/pruebas/01-f2-demo.md) y [`docs/tecnica/dom.md`](../../../docs/tecnica/dom.md).
