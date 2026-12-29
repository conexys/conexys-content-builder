# Pruebas de F7-C — Accesibilidad, pegado limpio, SVG, embed y búsqueda

_Actualizada: 29-12-2026_

Guía para probar las capacidades de F7-C en la demo y ejecutar la auditoría axe.

## 1. Arrancar la demo

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm demo
```

Abre `http://localhost:5173` (o la URL Network). Topbar esperada: «content-builder · **demo F7-C · React**». En el lienzo están `＋ Bloque`, `＋ Sección`, `Plantillas` y **Buscar**.

## 2. Checklist manual

### 2.1 Navegación por teclado y ARIA
- [ ] Haz foco en el lienzo (`.ccb-react-viewport` con `Tab` o clic en una zona vacía) y pulsa `↓`: se selecciona la primera sección; `↑/↓` cambian de sección si hay varias.
- [ ] Con una sección seleccionada, `→` baja a fila → columna → bloque; `←` sube al padre.
- [ ] Con un bloque seleccionado, `↓`/`↑` cambian al bloque hermano anterior/siguiente (sin entrar en edición de texto).
- [ ] La región `.ccb-sr-only` anuncia la selección: «Seleccionado: bloque text», «Seleccionado: sección», etc.; con `Escape` y sin selección anuncia «Selección limpia».
- [ ] Los controles muestran foco visible (`Tab` por la toolbar, biblioteca y modal).
- [ ] En un modal, `Tab` no sale del diálogo; al cerrar vuelve el foco al botón que lo abrió.
- [ ] **Modo lectura**: desactiva «Modo edición»; no hay overlay, toolbar, biblioteca, botones de añadir ni edición inline; las flechas no cambian selección.

### 2.2 Drag & drop por teclado
- [ ] Selecciona un bloque y enfoca el asa `⠿` (botón «Arrastrar bloque»).
- [ ] Pulsa `Espacio`/`Enter`: aparece el overlay de arrastre; `↓/↑/←/→` salta a la zona de drop más cercana en esa dirección; `Espacio`/`Enter` suelta; `Escape` cancela.
- [ ] El movimiento actualiza el JSON y **Deshacer** lo revierte en un paso.

### 2.3 Pegado de HTML limpio
- [ ] Copia HTML desde una web (p. ej. un párrafo con `<strong>` y un `<script>` o `onerror`) y pégalo en un bloque de texto editándolo inline.
- [ ] El formato permitido (`strong`, listas, enlaces…) se conserva; `script`, `onerror`, `onclick` y estilos peligrosos desaparecen; al salir se confirma en el JSON.
- [ ] Pega el mismo HTML en un **título**: solo se inserta texto plano, sin etiquetas.
- [ ] Pega texto plano normal: se inserta como texto, sin cambios.

### 2.4 Bloque Embed y SVG subido
- [ ] Abre `＋ Bloque` → **Embed** (Avanzado) e insértalo. En ⚙ escribe una URL `https://…` (p. ej. una URL de embed de vídeo), un título y una proporción: se renderiza un `<iframe>` con `title` y proporción elegida.
- [ ] Escribe `javascript:alert(1)` como URL: el bloque queda vacío / no se renderiza iframe.
- [ ] Inserta un **Icono** → ⚙: además del selector/rejilla hay **SVG personalizado** con URL manual, **Subir** y **Biblioteca** (accept `.svg,image/svg+xml`). Sube/elege un SVG y comprueba que sustituye al icono integrado; si la URL no es segura, se ve el icono integrado.
- [ ] La biblioteca muestra **20 bloques** incorporados (19 de F5 + Embed) + custom; la búsqueda/categoría avanzado incluye Embed.

### 2.5 Buscar y reemplazar
- [ ] Pulsa **Buscar**: se abre el modal «Buscar y reemplazar».
- [ ] Escribe un texto del documento (p. ej. «Haz clic»): muestra «N coincidencias en M bloques».
- [ ] **Seleccionar bloque** selecciona el primer bloque con coincidencia y cierra el modal.
- [ ] Vuelve a abrir, escribe un reemplazo y pulsa **Reemplazar todo**: se sustituye el texto en todas las props de contenido (no en URLs/colores/clases) y aparece «N reemplazos realizados».
- [ ] Pulsa **Deshacer**: todos los reemplazos se revierten en un solo paso.
- [ ] Sin coincidencias o sin texto de búsqueda, los botones están deshabilitados.
- [ ] En modo English el modal aparece traducido («Find and replace»).

### 2.6 Auditoría axe
- [ ] Ejecuta `pnpm e2e`: el test `F7-C: navegación por teclado, buscar/reemplazar y auditoría axe` inyecta `axe-core` y exige **0 violaciones critical/serious** en la demo.
- [ ] (Opcional) En DevTools ejecuta `axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa'] } })` tras cargar la demo: no debe haber violaciones `critical`/`serious`.

### 2.7 Regresión F4–F7-B
- [ ] Biblioteca, nueva sección, plantillas/snippets, plugins, texto rico, recursos, pickers, DnD con puntero, resizer, preview, export, i18n, RTL, autosave y atajos siguen funcionando.

> **Nota:** el grid/columnas anidadas no se implementa como contenedor nuevo: el modelo sigue siendo plano (ver ADR-0013). Para rejillas se usan secciones/filas/columnas y el bloque `cards`.

## 3. E2E y comprobación

```bash
pnpm e2e        # 9 tests; incluye axe
pnpm check      # typecheck + lint + test + build
pnpm test:coverage
```

**Esperado (29-12-2026):** 9 e2e verdes; **289 tests** (26 schema + 88 core + 48 dom + 127 react); build correcto. Cobertura: schema 98,6 % líneas · core 98,34 % · dom 94,88 % · react 92,89 % / 80,89 % ramas.
