# Pruebas de F2 — demo Vite + renderizador DOM

_Actualizada: 29-12-2026_

> **Nota F3/F4:** la demo `apps/demo` ahora usa React (`<ContentBuilder />`) con UX F4 y bloque custom `notice`. El checklist visual de este documento sigue siendo válido en su mayoría, pero para el estado actual usa [03-f4-demo.md](03-f4-demo.md) (y [02-f3-demo.md](02-f3-demo.md) para la capa React). Para la base F0/F1 y las comprobaciones automáticas generales, ver [00-pruebas-locales.md](00-pruebas-locales.md).

Esta guía permite comprobar a mano el renderizador DOM (`packages/dom`), la edición inline y la demo `apps/demo`.

## 1. Arrancar la demo

Requisitos: Node ≥ 20, pnpm 10, dependencias instaladas.

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm install
pnpm demo
```

**Esperado:** Vite muestra algo como:

```text
VITE v8.x  ready in … ms

➜  Local:   http://localhost:5173/
```

Abre esa URL en el navegador. Si el puerto 5173 está ocupado, Vite elegirá otro; usa la URL que imprima. Para parar el servidor: `Ctrl + C` en el terminal.

La configuración usa `server.host: true`, así que Vite escucha en todas las interfaces y muestra también una URL **Network** (por ejemplo `http://192.168.1.245:5173/`). Desde otro equipo de la misma red se abre esa URL; si no carga, comprueba que el firewall del servidor permita el puerto (5173 o el que Vite indique).

Alternativa sin servidor de desarrollo (build ya hecho):

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm --filter @conexys/content-builder-demo build
pnpm --filter @conexys/content-builder-demo preview
```

## 2. Qué debes ver al cargar

- Barra superior con «content-builder · demo F2 · renderizador DOM», botones **Deshacer**, **Rehacer**, **Añadir párrafo**, **Añadir título** y la casilla **Modo edición** marcada.
- Lienzo central con un documento de ejemplo:
  - dos secciones: hero (fondo gris claro) y «Motor y capas»;
  - en escritorio, dos columnas por fila; en hero, texto a la izquierda e ilustración SVG a la derecha;
  - botón verde azulado, separador discontinuo, lista con tres elementos y un recuadro verde de «Bloque HTML».
- Panel derecho oscuro con «Documento JSON», estado (`rev 0 · 2 secciones · selección: ninguna`) y el JSON completo.
- En la consola del navegador no debe haber errores.

## 3. Checklist manual

### 3.1 Selección

- [ ] Clic en el párrafo del hero: aparece un borde azul alrededor del bloque de texto; el estado muestra `selección: block:text (hero-text)`.
- [ ] Clic en una zona vacía de la columna: el borde pasa a la columna; estado `column (hero-copy)` o similar.
- [ ] Clic en el fondo de una fila o sección: se selecciona `row` o `section`.
- [ ] Al hacer clic en el botón «Botón de ejemplo» no navega a `example.com`; se selecciona su bloque.
- [ ] La selección se mantiene tras pulsar «Añadir título» (si el bloque sigue existiendo) o cambia al bloque nuevo si se enfoca.

### 3.2 Edición inline

- [ ] Haz clic dentro del párrafo del hero y escribe algo. El cursor no salta ni se pierde el foco.
- [ ] Mientras escribes, el JSON todavía **no** cambia (el commit es al salir del bloque).
- [ ] Haz clic fuera del bloque (o pulsa `Escape`). En ese momento:
  - el JSON del panel cambia y aparece el HTML editado en `hero-text.props.html`;
  - el estado pasa a `rev 1`;
  - «Deshacer» se habilita.
- [ ] Edita el título del hero: al salir se normalizan espacios sobrantes (`"  Hola   mundo "` → `"Hola mundo"`), y `hero-title.props.text` cambia.
- [ ] Dentro de un título, pulsa `Enter`: no se crea una línea nueva.
- [ ] Borra todo el texto de un párrafo y sal: el bloque queda vacío y muestra el placeholder «Escribe un texto…» atenuado. El JSON guarda `html: ""`.
- [ ] Haz clic en un bloque sin escribir y sal: el estado no cambia (no se crea historial).
- [ ] Pega (Ctrl/Cmd+V) texto que contenga etiquetas, por ejemplo `<b>hola</b>`: aparece literalmente como texto, no en negrita; al salir, el JSON lo guarda escapado (`&lt;b&gt;hola&lt;/b&gt;`).

### 3.3 Añadir bloques y deshacer

- [ ] Selecciona la columna izquierda del hero y pulsa **Añadir párrafo**: aparece un bloque nuevo al final de la columna, con placeholder y foco.
- [ ] Escribe en él y sal: el JSON incluye un bloque `text` nuevo y `rev` aumenta.
- [ ] Pulsa **Añadir título**: se añade un `heading` vacío con placeholder «Escribe un título…».
- [ ] Pulsa **Deshacer** varias veces: el DOM va volviendo atrás sin recargar la página; el JSON y el estado se actualizan.
- [ ] Pulsa **Rehacer**: se reaplican los cambios.
- [ ] Después de deshacer, haz un cambio nuevo: «Rehacer» se deshabilita (el futuro se descarta).
- [ ] Selecciona otro bloque/columna: los siguientes «Añadir…» se insertan en la columna seleccionada.

### 3.4 Modo presentación

- [ ] Desmarca **Modo edición**: desaparecen los contornos de edición, los placeholders y la posibilidad de escribir; los clics no seleccionan nada; los botones de añadir se deshabilitan.
- [ ] Vuelve a marcarla: reaparecen los contornos al pasar/clicar y la edición inline; la selección anterior ya no está.
- [ ] Con una edición activa (texto modificado sin salir), cambia a modo presentación: el cambio se confirma antes de salir (el JSON lo refleja).

### 3.5 Responsive y estilos

- [ ] Con el lienzo ancho, las columnas de cada fila se ven lado a lado.
- [ ] Estrecha la ventana (o usa el modo móvil de DevTools) por debajo de ~768 px: las columnas se apilan; el panel derecho pasa debajo en pantallas estrechas.
- [ ] La hoja de estilos del editor está presente: en DevTools busca un `<style data-ccb-styles="editor">` en `<head>`.
- [ ] El bloque HTML del ejemplo (recuadro verde) se ve estilizado; si inspeccionas el DOM no aparece `<script>` ni atributos `on*`.

### 3.6 Seguridad (opcional, consola)

Con la demo abierta, en la consola del navegador puedes inspeccionar el documento (no hay API global expuesta) o probar pegando HTML en un texto: ya se cubre en 3.2. La sanitización se prueba automáticamente en `packages/dom/test/dom-editor.test.ts` con DOMPurify real (scripts, `onerror`, `onclick`).

## 4. Pruebas automáticas de F2

```bash
cd /home/brauliorg/conexys-content-builder/dev

# Solo el paquete dom (42 tests, jsdom)
pnpm --filter @conexys/content-builder-dom test

# Cobertura del paquete dom
pnpm --filter @conexys/content-builder-dom test:coverage

# Comprobación completa del monorepo (incluye dom y demo)
pnpm check
```

**Resultado esperado (29-12-2026):**

| Paso | Esperado |
| --- | --- |
| typecheck | schema, core, dom, react y demo: `Done` |
| lint | sin errores ni warnings |
| test | schema 21 + core 69 + dom 42 + react 22 = **154** |
| build | schema, core, dom, react (ESM + d.ts) y demo (`vite build`) |
| cobertura dom | 91,9 % statements · 83,8 % ramas · 98,1 % funciones · 96,7 % líneas |
| código de salida | `0` |

Tests concretos de `dom`:

```bash
pnpm --filter @conexys/content-builder-dom exec vitest run test/dom-editor.test.ts
```

**Qué cubren:** montaje de los 7 bloques, modos edición/presentación, selección por clic, edición inline de texto y título, pegado solo texto, saneado con DOMPurify, reconciliación incremental (reutiliza nodos al insertar/mover/eliminar), foco estable al editar mientras cambia otro bloque, remontaje si se vacía el contenedor, `destroy`, renderers custom y casos límite.

## 5. Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `pnpm demo` no abre el puerto 5173 | Otro proceso lo ocupa | Vite muestra el puerto real; abre esa URL |
| La página carga sin estilos `ccb-*` | No se ejecutó `main.ts` o falló la inyección | Revisa la consola; ejecuta `pnpm install` y reintenta |
| No veo el panel JSON | Ventana demasiado estrecha | En móvil el panel queda debajo del lienzo; haz scroll |
| Editar no actualiza el JSON | No has salido del bloque | Haz clic fuera o pulsa `Escape` |
| Al pegar aparece HTML en negrita | Sería un fallo: el pegado debe ser solo texto | Repórtalo con el texto pegado y navegador usado |
| `Cannot find module '@conexys/content-builder-dom'` | Falta `pnpm install` tras añadir F2 | `cd dev && pnpm install` |
| Los tests de `dom` fallan por `jsdom` | Dependencia de desarrollo no instalada | `cd dev && pnpm install` |

## 6. Qué no entra todavía en F2

- Componente React `<ContentBuilder />` y hooks (F3).
- Drag & drop, toolbar flotante, resizer de columnas, panel de ajustes, preview por dispositivo (F4).
- Biblioteca completa de bloques (F5).
- Subida de imágenes, texto rico con toolbar, pickers (F6).
- Plantillas, RTL, i18n, atajos completos, plugins, accesibilidad (F7).
- Instalación desde npm (F8); hoy se usa el monorepo local.
