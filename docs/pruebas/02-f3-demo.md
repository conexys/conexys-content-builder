# Pruebas de F3 — demo React y `<ContentBuilder />`

_Actualizada: 29-12-2026_

> **Nota F4:** la demo actual es F4 (toolbar, biblioteca, ajustes, DnD, resizer, preview, export). Usa [03-f4-demo.md](03-f4-demo.md) para el checklist vigente; este documento conserva el de F3 para la capa React y el bloque custom.

Esta guía comprueba a mano la capa React: componente controlado `<ContentBuilder value onChange />`, edición inline, handle imperativo, tema y bloque custom React. Para la base del renderizador DOM (F2), ver [01-f2-demo.md](01-f2-demo.md); para el motor/export, [00-pruebas-locales.md](00-pruebas-locales.md).

## 1. Arrancar la demo

Requisitos: Node ≥ 20, pnpm 10, dependencias instaladas.

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm install
pnpm demo
```

**Esperado:**

```text
VITE v8.x  ready in … ms

➜  Local:   http://localhost:5173/
➜  Network: http://192.168.1.245:5173/
```

Abre la URL local (o la **Network** desde otro equipo de la misma red; Vite escucha en `server.host: true`). Si el puerto 5173 está ocupado, Vite mostrará otro; usa el que indique. Para parar: `Ctrl + C`.

## 2. Qué debes ver al cargar

- Barra superior con «content-builder · **demo F3 · React**», botones **Deshacer**, **Rehacer**, **Añadir párrafo**, **Añadir título** y casilla **Modo edición** marcada.
- Lienzo con el documento de ejemplo:
  - hero con título, párrafo, botón verde azulado e ilustración SVG propia;
  - segunda sección «Motor y capas» con lista, separador, bloque HTML (recuadro verde) y un **bloque custom React** «Bloque custom React» con un botón `Tono: info` (recuadro verde azulado).
- Panel derecho oscuro con «Documento JSON», estado (`rev 0 · 2 secciones · selección: ninguna`) y el JSON completo. En el JSON debe existir `aside-notice` con `"type": "notice"`.
- La consola del navegador no debe mostrar errores (el `StrictMode` de React puede ejecutar efectos dos veces en desarrollo; no debe afectar al resultado).
- En `<head>` hay un `<style data-ccb-styles="editor">` inyectado por `ContentBuilder`.

## 3. Checklist manual

### 3.1 Render y estado controlado

- [ ] El documento se renderiza completo con los 7 bloques base y el bloque custom `notice`.
- [ ] Haz clic dentro del párrafo del hero y escribe. El foco/cursor no se pierde.
- [ ] Haz clic fuera (o `Escape`): el JSON del panel se actualiza, `hero-text.props.html` cambia y `rev` pasa a 1.
- [ ] Edita el título del hero: al salir se normalizan espacios (`"  Hola   mundo "` → `"Hola mundo"`).
- [ ] Vacía un párrafo y sal: queda vacío con placeholder «Escribe un texto…» y `html: ""` en JSON.
- [ ] Pega texto con etiquetas (por ejemplo `<b>hola</b>`): se inserta como texto literal y en JSON queda escapado.
- [ ] Si el navegador muestra el mensaje de React DevTools, puedes ignorarlo; no es un error de la app.

### 3.2 Bloque custom React

- [ ] En la segunda sección se ve el recuadro «Bloque custom React» y el botón **Tono: info**.
- [ ] Haz clic en el botón: el bloque pasa al tono **warn** (fondo ámbar), el botón muestra **Tono: warn**, el JSON cambia `aside-notice.props.tone` a `"warn"` y `rev` aumenta.
- [ ] Vuelve a pulsarlo: vuelve a **info** y el JSON lo refleja.
- [ ] Haz clic en el bloque (no en el botón): se selecciona (borde azul y estilo `demo-notice--selected`), el estado muestra `block:notice (aside-notice)`.
- [ ] Desmarca **Modo edición**: el botón del bloque custom se deshabilita y no se puede seleccionar ni editar; vuelve a marcarlo y se rehabilita.
- [ ] Con el bloque custom visible, edita el párrafo de la primera sección y sal: el bloque custom sigue mostrando su tono y no se remonta (no pierde su estado local).

### 3.3 Añadir, deshacer y rehacer (handle del componente)

- [ ] Selecciona la columna izquierda del hero y pulsa **Añadir párrafo**: aparece al final de la columna, con placeholder y foco; escribe y sal: el JSON lo incluye y `rev` aumenta.
- [ ] Pulsa **Añadir título**: se añade un `heading` vacío con placeholder.
- [ ] Pulsa **Deshacer** varias veces: el DOM, el JSON, el estado y los botones se actualizan (se llama a `onChange` también en undo/redo).
- [ ] Pulsa **Rehacer**: se reaplican los cambios; tras un cambio nuevo, **Rehacer** se deshabilita.
- [ ] Selecciona un bloque/columna y añade: el nuevo bloque va a esa columna (o a la primera si no hay selección).

### 3.4 Selección, tema y presentación

- [ ] Clic en bloque, columna, fila o sección: borde azul y estado de selección correcto.
- [ ] Los enlaces/botones no navegan en modo edición.
- [ ] El botón primario del hero es verde azulado (tema aplicado por la prop `theme` en `.ccb-document`).
- [ ] Desmarca **Modo edición**: desaparecen contornos, editables y selección; los botones de añadir se deshabilitan.
- [ ] Vuelve a marcar **Modo edición**: reaparecen contornos y edición; la selección anterior no se conserva.
- [ ] Estrecha la ventana por debajo de ~768 px: las columnas se apilan; el panel derecho pasa debajo.

### 3.5 Saneado y seguridad

- [ ] El bloque HTML del ejemplo (recuadro verde) se muestra sin `<script>` ni atributos `on*`.
- [ ] Pegar HTML en un texto no crea elementos HTML (solo texto).
- [ ] Los tests automáticos cubren además XSS con DOMPurify (`<script>`, `onerror`, `onclick`) y un bloque custom que lanza un error (fallback `.ccb-react-block-error`).

### 3.6 Acceso desde otro equipo (red local)

- [ ] Desde otro equipo de la misma red, abre la URL **Network** que imprime Vite (p. ej. `http://192.168.1.245:5173/`).
- [ ] Si no carga, revisa que el firewall del servidor permita el puerto 5173 (o el que muestre Vite).

## 4. Pruebas automáticas

```bash
cd /home/brauliorg/conexys-content-builder/dev

# Solo React (22 tests, jsdom)
pnpm --filter @conexys/content-builder test

# Cobertura de React
pnpm --filter @conexys/content-builder test:coverage

# Comprobación completa del monorepo
pnpm check
```

**Resultado esperado (29-12-2026):**

| Paso | Esperado |
| --- | --- |
| typecheck | schema, core, dom, react y demo: `Done` |
| lint | sin errores ni warnings |
| test | schema 21 + core 69 + dom 42 + react **22** = **154** |
| build | schema, core, dom y react (ESM + d.ts) + demo (`vite build`) |
| cobertura react | 94,6 % statements · 86,4 % ramas · 97,6 % funciones · 98,4 % líneas |
| código de salida | `0` |

**Qué cubren los tests React (jsdom, `react-dom/client` + `act`):**

- `content-builder.test.tsx` (12): render/props/tema/estilos, `defaultValue`/documento vacío, `editable`, DOMPurify por defecto y `sanitizeHtml` propio, tema dinámico, `onEditorReady`, edición controlada + `onChange`, undo/redo por handle, sincronización de `value` externo, selección/handle.
- `custom-blocks.test.tsx` (7): render por portal, selección, `updateProps`, estado local preservado al reconciliar, `editable=false`, error boundary aislado, tipo custom no presente.
- `hooks.test.tsx` (3): `useEditorSnapshot`/`useEditorState`, `useContentBuilder` con acciones y snapshot, documento por defecto.

**No hay Playwright/e2e de navegador todavía**; queda para F4/F8.

## 5. Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| No carga desde otro equipo | Firewall o URL `localhost` | Usa la URL **Network** de Vite; abre el puerto en el firewall del servidor |
| Error `Cannot find module '@conexys/content-builder'` | Falta instalación tras F3 | `cd dev && pnpm install` |
| El bloque custom no aparece | Un `components`/`registry` desactualizado | Debe estar el tipo en `registry` y en `components`; reinicia Vite si cambiaste el registro |
| El bloque custom muestra «No se pudo renderizar…» | El componente lanzó un error | Revisa la consola; es el error boundary aislado |
| Cambios de texto no se reflejan en JSON | No has salido del bloque | Haz clic fuera o `Escape` |
| El botón Deshacer no se habilita | No hubo cambios confirmados | Edita y sal de un bloque o añade un bloque |
| Estilos raros o sin `.ccb-*` | `injectStyles={false}` o CSS no cargado | En la demo está activo por defecto; revisa `<style data-ccb-styles="editor">` |

## 6. Qué no entra todavía en F3

- Drag & drop, toolbar flotante, resizer, panel de ajustes y preview por dispositivo (F4).
- Biblioteca completa de bloques (F5).
- Subida de imágenes, texto rico con toolbar y pickers (F6).
- Plantillas, RTL, i18n, atajos completos, API global de plugins y accesibilidad (F7).
- Instalación desde npm (F8): hoy el componente se usa desde el monorepo.
- E2E en navegador real (F4/F8).
