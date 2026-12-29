# Pruebas de F5 — Biblioteca de bloques (demo React + e2e Playwright)

_Actualizada: 29-12-2026_

> **Nota (F6):** este checklist documenta F5 tal como se cerró. La demo actual es F6 ([05-f6-demo.md](05-f6-demo.md)); el editor JSON de props complejas se sustituyó por formularios declarativos y la topbar muestra «demo F6». Los pasos de biblioteca/búsqueda/favoritos siguen siendo válidos.

Guía para comprobar a mano la biblioteca F5 (19 bloques, búsqueda, categorías, favoritos, panel de ajustes con formularios y editor JSON) y ejecutar el e2e. Para F4: [03-f4-demo.md](03-f4-demo.md); base del motor: [00-pruebas-locales.md](00-pruebas-locales.md).

## 1. Arrancar la demo

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm install
pnpm demo
```

Abre la URL que muestre Vite (por defecto `http://localhost:5173`, y la URL **Network** si pruebas desde otro equipo). Para parar: `Ctrl + C`.

Esperado en pantalla:
- topbar con «content-builder · **demo F5 · React**», **Deshacer**, **Rehacer**, **Exportar HTML**, **Escritorio/Tableta/Móvil** y casilla **Modo edición**;
- lienzo con el documento de ejemplo, botón `＋ Bloque` arriba a la izquierda, bloque custom «Aviso React» y panel JSON;
- en `<head>`, un `<style data-ccb-styles="editor">` con `CONTENT_BUILDER_CSS`.

## 2. Checklist manual

### 2.1 Biblioteca: 19 bloques + custom
- [ ] Pulsa `＋ Bloque`: se abre la biblioteca con **20 ítems** (19 incorporados + «Aviso React» custom de la demo).
- [ ] La lista se agrupa por categoría: **Básico** (texto, título, botón, lista, cita, título con subtítulo), **Medios** (imagen, vídeo, audio, icono), **Diseño** (separador, espaciador, tabla, tarjetas, cifras) y **Avanzado** (HTML, formulario, acordeón, pestañas, y el custom «Aviso React»).
- [ ] Cada ítem muestra su etiqueta y una descripción breve; los ítems con componente custom indican que son custom.

### 2.2 Búsqueda y categorías
- [ ] Escribe `acordeón` en «Buscar bloques»: queda solo **Acordeón**.
- [ ] Escribe `video` (sin tilde): aparece **Vídeo** igualmente (busca por tipo además de por etiqueta).
- [ ] Borra la búsqueda y elige **Avanzado** en «Categoría de bloques»: aparecen **Formulario**, **HTML**, **Acordeón**, **Pestañas** y el custom «Aviso React» (**5 ítems**).
- [ ] Elige **Básico**: aparecen los bloques de texto (6 ítems).
- [ ] Vuelve a **Todas** y escribe una búsqueda imposible (`zzz`): se muestra «Sin resultados».

### 2.3 Favoritos
- [ ] Marca la estrella de **Acordeón** y de **Tarjetas**: la estrella se rellena.
- [ ] Activa **★ Favoritos**: solo se ven los bloques marcados.
- [ ] Desmarca uno con la lista filtrada: desaparece del filtro.
- [ ] Recarga la página (`F5`) y vuelve a abrir la biblioteca: los favoritos siguen guardados (`localStorage`, clave `ccb-library-favorites-v1`).

### 2.4 Inserción de bloques nuevos
- [ ] Selecciona la columna del hero y añade **Acordeón** con clic: se inserta al final, se cierra la biblioteca y el JSON muestra `type: "accordion"`.
- [ ] Arrastra **Tarjetas** desde la biblioteca a una columna: se inserta en el índice que marca el puntero.
- [ ] Añade **Pestañas**, **Cifras**, **Tabla**, **Formulario**, **Vídeo**, **Audio**, **Icono**, **Lista**, **Cita** y **Título con subtítulo**: todos se renderizan con su estilo en el lienzo.
- [ ] Con el documento exportado (botón **Exportar HTML**), abre el archivo descargado y comprueba que los bloques nuevos se ven con CSS propio y sin errores de consola.

### 2.5 Panel de ajustes: formularios
- [ ] Selecciona **Lista** → ⚙: añade/quita elementos y alterna «Ordenada»; el lienzo cambia al instante.
- [ ] **Cita**: texto y autor; **Título con subtítulo**: título/subtítulo; alineación.
- [ ] **Vídeo**: pega una URL de YouTube (`https://www.youtube.com/watch?v=…`), Vimeo o una URL `.mp4`; cambia proporción y comprueba el iframe/`<video>` resultante en el lienzo y en el export.
- [ ] **Audio**: URL `.mp3` y pie; **Icono**: cambia nombre, tamaño y color; el SVG cambia.
- [ ] Una URL `javascript:alert(1)` en vídeo/audio/imagen no se renderiza como enlace activo (se omite o queda vacía).

### 2.6 Panel de ajustes: editor JSON
- [ ] Selecciona **Acordeón** → ⚙: muestra un textarea JSON. Cambia un `title`, pulsa **Aplicar JSON** y verifica el cambio en el lienzo y en el JSON del documento.
- [ ] Escribe un JSON inválido (`{` o un array): aparece un mensaje de error y **no** se aplica.
- [ ] Las mismas pruebas para **Tabla** (debe fallar si una fila no tiene el mismo número de celdas que cabeceras), **Formulario**, **Tarjetas**, **Cifras** y **Pestañas** (más de 8 pestañas debe rechazarse).

### 2.7 Pestañas y acordeón sin JS
- [ ] En **Pestañas**, haz clic en las distintas cabeceras: el contenido cambia sin JavaScript de runtime (radio+CSS).
- [ ] En **Acordeón**, abre y cierra elementos: usa `<details>` nativo.
- [ ] En el HTML exportado, esas interacciones siguen funcionando sin scripts.

### 2.8 Edición existente (regresión F4)
- [ ] Edita un texto y un título inline, deshaz/rehaz y comprueba que la toolbar, el resizer y el drag & drop siguen funcionando.
- [ ] El bloque custom «Aviso React» sigue mostrando su componente y su botón de tono actualiza el JSON.

## 3. E2E automático

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm e2e
```

**Esperado:** 4 tests en verde (Chromium): el nuevo cubre la búsqueda de «acordeón», el filtro avanzado (4 incorporados + `notice` custom), favoritos e inserción real de un bloque nuevo. Si falta el navegador: `pnpm exec playwright install chromium`.

## 4. Comprobación completa

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm check
```

**Esperado (29-12-2026):** `typecheck` Ok, `lint` sin salida, tests **208** (schema 23, core 82, dom 42, react 61), build de los 4 paquetes y la demo, salida `0`.

## 5. Si algo falla

- **No aparecen los bloques nuevos en la biblioteca**: confirma que estás en la rama/commit de F5 y que la consola no muestra un error de importación; ejecuta `pnpm install` en `dev/`.
- **Los favoritos no persisten**: revisa que el navegador no bloquee `localStorage` para el origen de la demo.
- **Un bloque complejo no se aplica**: el editor JSON valida con el esquema del bloque; lee el mensaje de error (p. ej. filas de tabla desiguales, más de 8 pestañas).
- **El e2e falla al arrancar el servidor**: comprueba que el puerto 4173 esté libre; Playwright levanta su propio Vite.
