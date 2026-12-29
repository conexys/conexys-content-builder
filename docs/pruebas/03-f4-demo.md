# Pruebas de F4 — UX de edición (demo React + e2e Playwright)

_Actualizada: 29-12-2026_

Guía para comprobar a mano la UX de edición (toolbar, biblioteca, ajustes, drag & drop, resizer, preview, atajos, exportación) y ejecutar el e2e. Para la base F2/F3: [01-f2-demo.md](01-f2-demo.md), [02-f3-demo.md](02-f3-demo.md); base del motor: [00-pruebas-locales.md](00-pruebas-locales.md).

## 1. Arrancar la demo

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm install
pnpm demo
```

Abre la URL que muestre Vite (por defecto `http://localhost:5173`, y la URL **Network** si pruebas desde otro equipo). Para parar: `Ctrl + C`.

Esperado en pantalla:
- topbar con «content-builder · **demo F4 · React**», **Deshacer**, **Rehacer**, **Exportar HTML**, **Escritorio/Tableta/Móvil** y casilla **Modo edición**;
- lienzo con el documento de ejemplo, botón `＋ Bloque` arriba a la izquierda, bloque custom «Aviso React» y panel JSON;
- en `<head>`, un `<style data-ccb-styles="editor">` con `CONTENT_BUILDER_CSS`.

## 2. Checklist manual

### 2.1 Selección y toolbar contextual
- [ ] Clic en un bloque: borde azul + **toolbar flotante** (asa `⠿`, etiqueta `bloque`, ↑ ↓, ⧉, 🗑, ⚙).
- [ ] Clic en una columna/fila/sección: la toolbar cambia de etiqueta (`columna`, `fila`, `sección`) y muestra las acciones disponibles.
- [ ] `Mover arriba/abajo` mueve el nodo seleccionado dentro de su contenedor y actualiza el JSON; los botones se deshabilitan en los extremos.
- [ ] En la única fila/sección de la demo, los botones ↑/↓ aparecen deshabilitados; en columnas y bloques con hermanos funcionan.
- [ ] **Duplicar** (solo bloques) crea una copia después y la deja seleccionada.
- [ ] **Eliminar** quita el bloque/fila/sección; en una fila con una sola columna, el botón de borrar columna está deshabilitado.
- [ ] **Ajustes** (solo bloques) abre el panel lateral; se cierra con ×, con `Escape`, al seleccionar una columna/fila/sección o al desactivar Modo edición.

### 2.2 Biblioteca de bloques
- [ ] Pulsa `＋ Bloque`: se abre la biblioteca con los 7 bloques base + «Aviso React» (custom).
- [ ] Clic en **Título** (o cualquier bloque): se inserta al final de la columna destino (la columna seleccionada; si no hay, la primera) y la biblioteca se cierra.
- [ ] Selecciona otra columna (p. ej. la de la imagen) y añade un bloque: se inserta en esa columna.
- [ ] **Arrastra** un ítem de la biblioteca a una columna: aparece una zona resaltada y al soltar el bloque se inserta en el índice que marca el puntero; la biblioteca se cierra.
- [ ] Con un documento sin columnas (no se puede desde la UI actual), la biblioteca mostraría el aviso correspondiente.

### 2.3 Edición inline y texto
- [ ] Clic en el párrafo del hero y escribe: el foco no se pierde; `Escape` o clic fuera confirma y actualiza el JSON.
- [ ] Pega HTML con etiquetas: se inserta como texto literal; en JSON queda escapado.
- [ ] Edita el título: `Enter` no salta; al salir se normalizan espacios.

### 2.4 Panel de ajustes (bloques)
- [ ] Selecciona el título del hero → ⚙: cambia **Texto**, **Nivel** y **Alineación**; el lienzo y el JSON cambian al instante.
- [ ] Selecciona la imagen → ⚙: edita URL, texto alternativo, pie, enlace y alineación.
- [ ] Selecciona el botón → ⚙: cambia etiqueta, enlace, variante, alineación y «Abrir en pestaña nueva».
- [ ] Selecciona separador → ⚙: estilo y color; espaciador → altura; bloque HTML → textarea + aviso de saneado.
- [ ] Selecciona texto → ⚙: muestra la nota de que se edita en el lienzo.
- [ ] Selecciona «Aviso React» (bloque custom) → ⚙: muestra la nota genérica (sin formulario).

### 2.5 Drag & drop (dnd-kit)
- [ ] Selecciona el botón del hero; arrastra su asa `⠿` de la toolbar a la columna de la imagen (zona derecha): aparece resaltado/overlay y al soltar el bloque queda dentro de `hero-media` (con el JSON actualizado).
- [ ] Reordena dos bloques dentro de la misma columna arrastrando el asa: el orden cambia; soltar en la misma posición no crea historial.
- [ ] Selecciona una columna y arrastra su asa a la otra columna/fila: se mueve y los anchos siguen sumando 12 (si no cabe, el drop se ignora).
- [ ] Selecciona una fila y arrástrala; con más de una sección, arrastra una sección a otra posición.
- [ ] Durante el arrastre se ve la etiqueta en `DragOverlay` y el bloque/columna destino se resalta.

### 2.6 Resizer de columnas
- [ ] En la fila del hero aparece un separador vertical entre las dos columnas.
- [ ] Arrástralo a izquierda/derecha: durante el arrastre cambian las proporciones; al soltar el JSON muestra los nuevos `span` y la suma sigue siendo 12.
- [ ] Un arrastre sin cambio no añade historial.
- [ ] Deshacer revierte el ancho en un solo paso.

### 2.7 Preview
- [ ] Botón **Móvil**: el viewport se limita a 390 px y las filas apilables pasan a columna (las columnas se ven una debajo de otra).
- [ ] Botón **Tableta**: viewport 768 px.
- [ ] Botón **Escritorio**: ancho completo.
- [ ] Al cambiar de preview se conserva el documento y la selección; la toolbar/zonas se recalculan.

### 2.8 Atajos de teclado
Con foco fuera de un input/editable y un nodo seleccionado:
- [ ] `Ctrl/Cmd+Z` deshace; `Ctrl/Cmd+Shift+Z` o `Ctrl/Cmd+Y` rehace.
- [ ] `Ctrl/Cmd+D` duplica el bloque seleccionado (si es bloque) y selecciona la copia.
- [ ] `Supr` / `Backspace` elimina el nodo seleccionado (si se puede).
- [ ] `Escape`: cierra la biblioteca, si no los ajustes, si no limpia la selección.
- [ ] Con el foco dentro de un input del panel de ajustes o de un texto editable, estos atajos no actúan sobre el documento (manda el comportamiento nativo/`DomEditor`).

### 2.9 Exportación HTML y bloque custom
- [ ] Pulsa **Exportar HTML**: se descarga `demo-content-builder.html`; ábrelo y comprueba que renderiza las secciones, el bloque custom «Aviso React» (su componente no se exporta: el HTML usa el placeholder del renderer; en una integración real debes pasar un renderer HTML), el estilo embebido y sin `<script>` ajenos.
- [ ] El botón **Tono: info / warn** del bloque custom cambia su aspecto y `aside-notice.props.tone` en el JSON; editar otro bloque no remonta el componente custom.
- [ ] **Modo edición** desactivado: desaparecen toolbar, biblioteca, ajustes, handles y edición; los botones de la topbar de deshacer/rehacer siguen operando sobre el historial.

### 2.10 JSON y consola
- [ ] El panel JSON refleja cada cambio (edición al salir, añadir, mover, duplicar, eliminar, ajustes, resizer, undo/redo).
- [ ] `rev` y la selección en el estado son coherentes.
- [ ] Sin errores en la consola del navegador (salvo el aviso informativo de React DevTools).

## 3. E2E Playwright

Primera vez (si falta el navegador de esta versión de Playwright):

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm exec playwright install chromium
```

Ejecutar:

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm e2e
```

**Esperado (29-12-2026):** `Running 3 tests using 1 worker` → **3 passed**.

| Test | Qué comprueba |
| --- | --- |
| carga, edita texto, añade bloque y deshace/rehace | Carga de la demo, edición inline con commit al blur y JSON, biblioteca por clic, undo/redo de la topbar |
| toolbar, ajustes, preview y exportación HTML | Duplicar/eliminar desde toolbar, panel de ajustes (título), preview móvil con apilado real (`flex-direction: column`), descarga y contenido del HTML standalone |
| drag & drop de bloque entre columnas y resizer | Arrastre real con ratón del asa de toolbar a otra columna; arrastre del resizer y verificación de spans (suma 12) |

`webServer` arranca Vite en `http://127.0.0.1:4173` y se reutiliza si ya está levantado. Para ver el navegador: `pnpm exec playwright test --headed`. Los artefactos de fallo quedan en `dev/test-results/` (ignorado por git).

## 4. Pruebas automáticas (unitarias/integración jsdom)

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm check
```

**Esperado (29-12-2026):**

| Paso | Esperado |
| --- | --- |
| typecheck / lint | schema, core, dom, react y demo: OK |
| test | schema 21 + core 71 + dom 42 + react **57** = **191** |
| build | 4 paquetes (ESM + d.ts) + demo (`vite build`) |
| cobertura | react 92,7 % líneas / 81,1 % ramas; core 97,9 % / 94,1 %; dom 96,7 % / 83,8 %; schema 98,1 % líneas |
| código de salida | `0` |

Tests nuevos de F4 en React: `helpers.test.ts` (8), `drop.test.tsx` (9), `editor-ui.test.tsx` (14), `settings-panel.test.tsx` (3), `custom-blocks.test.tsx` (+1), más los de F3. Core: `row/set-spans` (+2) y `Editor.createId`.

## 5. Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `browserType.launch: Executable doesn't exist … chromium_headless_shell-1260` | Falta el navegador de Playwright 1.66.1 | `cd dev && pnpm exec playwright install chromium` |
| El drag no mueve nada | El puntero no llegó a una zona válida o no superó 4 px del sensor | Arrastra hasta dentro de una columna/fila/sección y suelta; verifica que la zona se resalta |
| El resizer no cambia nada | Arrastre < media celda o fila sin ≥2 columnas | Arrastra más de ~1/24 del ancho de la fila; el mínimo por columna es 1 |
| Click en biblioteca no inserta | Documento sin columnas o bloque sin tipo custom | Añade una columna desde la API; los tipos custom necesitan componente en `components` |
| Exportación falla con «Tipo de bloque desconocido» | Se exporta sin `registry` con bloques custom | Pasa `registry` a `renderDocumentToStandaloneHtml` (la demo ya lo hace) |
| Atajos no responden | Foco dentro de un input/editable | Haz clic en el lienzo fuera de un texto o cierra el foco del campo |
| `pnpm e2e` usa un servidor viejo | `reuseExistingServer: true` con Vite ya activo en 4173 | Para el proceso previo o ejecuta `pnpm exec playwright test` tras cerrarlo |

## 6. Qué no entra todavía en F4

- Biblioteca amplia de bloques, búsqueda y categorías (F5).
- Texto rico con toolbar, upload/assets y pickers (F6).
- Plantillas, RTL, i18n de UI, autosave, API global de plugins y accesibilidad completa (F7).
- Instalación desde npm (F8) y CI con e2e.
- DnD por teclado/ARIA (F7).
