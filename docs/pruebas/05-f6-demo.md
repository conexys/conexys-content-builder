# Pruebas de F6 — Recursos y texto rico (demo React + e2e Playwright)

_Actualizada: 29-12-2026_

Guía para comprobar a mano el texto rico, el gestor de recursos desacoplado, los pickers, el modal reutilizable, los formularios declarativos y el saneado XSS. Para F5: [04-f5-demo.md](04-f5-demo.md); base del motor: [00-pruebas-locales.md](00-pruebas-locales.md).

## 1. Arrancar la demo

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm install
pnpm demo
```

Abre la URL que muestre Vite (por defecto `http://localhost:5173`, y la **Network** si pruebas desde otro equipo). Para parar: `Ctrl + C`.

Esperado en pantalla:
- topbar con «content-builder · **demo F6 · React**», **Deshacer**, **Rehacer**, **Exportar HTML**, **Escritorio/Tableta/Móvil** y casilla **Modo edición**;
- documento de ejemplo con el texto del hero, la imagen, bloques nuevos y el bloque custom «Aviso React»;
- en `<head>`, un `<style data-ccb-styles="editor">` con `CONTENT_BUILDER_CSS`.

## 2. Checklist manual

### 2.1 Texto rico (bloque `text`)
- [ ] Haz clic en el texto del hero: aparece la barra **Formato de texto** bajo la toolbar contextual.
- [ ] Selecciona una palabra (o todo el párrafo) y pulsa **Negrita** (`N`): el HTML del bloque contiene `<b>`, `<strong>` o `font-weight: bold` y el JSON se actualiza.
- [ ] Repite con **Cursiva**, **Subrayado**, **Lista con viñetas** y **Lista numerada**: se insertan `em/i`, `u`, `ul`/`ol`+`li`.
- [ ] Cambia **Formato de bloque** a «Título H2» o «Título H3»: el fragmento seleccionado pasa a encabezado.
- [ ] Cambia **Color de texto**: el texto seleccionado cambia de color y el HTML conserva un `span`/`font` con color.
- [ ] Pulsa **Enlace**, escribe `https://example.com`, pulsa **Aplicar**: el texto seleccionado se enlaza. Vuelve a abrir el panel y pulsa **Quitar** para deshacerlo.
- [ ] Escribe `javascript:alert(1)` en el enlace y pulsa **Aplicar**: aparece «URL no válida» y no se inserta ningún enlace.
- [ ] Cambia **Alinear** izquierda/centro/derecha: el JSON del bloque muestra `align` y el bloque se alinea.
- [ ] Cambia **Tamaño de letra** (p. ej. 24), **Interlineado** (1.8) y **Espaciado entre letras** (1): el JSON refleja `fontSize`, `lineHeight` y `letterSpacing`; el bloque cambia su estilo.
- [ ] Selecciona un **título** (`heading`): la barra de formato rico **no** aparece (solo la toolbar contextual).
- [ ] Deshaz y rehaz: los cambios de formato se revierten/aplican en un paso.

### 2.2 Gestor de recursos (demo con adaptadores de ejemplo)
- [ ] Selecciona la **imagen** del hero y pulsa ⚙: el panel es un **modal** con `role="dialog"` y botón «Cerrar ajustes».
- [ ] El campo «URL de imagen» sigue permitiendo pegar una URL manual.
- [ ] Pulsa **Biblioteca**: se abre el modal «Biblioteca de medios» con «Ilustración hero» y «Ilustración alternativa».
- [ ] Escribe en «Buscar en la biblioteca»: la lista se filtra por nombre o URL.
- [ ] Elige «Ilustración alternativa»: el modal se cierra y la imagen del lienzo/JSON pasa a `/hero.svg?variant=2`.
- [ ] Abre de nuevo la biblioteca y pulsa **Subir**/selecciona un archivo pequeño de imagen: tras «Subiendo…», la URL de la imagen cambia a `/hero.svg` (adaptador simulado de la demo).
- [ ] Repite Biblioteca/Subir en un bloque **vídeo** y **audio** (el adaptador devuelve recursos de ejemplo para esos tipos).
- [ ] En **Tarjetas** → ⚙, cada tarjeta tiene campo de imagen con las mismas acciones.
- [ ] **Sin adaptadores**: si integras `<ContentBuilder />` sin `uploadAdapter`/`mediaLibrary`, el panel solo muestra el campo de URL y el aviso «Sin gestor de recursos».
- [ ] Si el adaptador lanza un error o un archivo supera `maxSizeBytes`, el panel muestra un mensaje de error y no cambia la URL.

### 2.3 Pickers reutilizables
- [ ] En **Icono** → ⚙: cambia el **desplegable** de icono y pulsa un botón de la **rejilla**: el icono SVG y el JSON cambian.
- [ ] En **Icono** → **Color**: pulsa un color de la paleta y usa el input de color: el color del SVG y `props.color` cambian.
- [ ] En **Separador** → **Color**: la paleta y el input actualizan `props.color`.
- [ ] En **Icono** cambia **Tamaño (px)** y **Alineación**.

### 2.4 Ajustes declarativos (sustituyen al editor JSON)
- [ ] **Formulario** → ⚙: título, etiqueta/tipo/obligatorio por campo, añadir/quitar campos (mín. 1, máx. 12), texto del botón y acción.
- [ ] **Tabla** → ⚙: pie, cabeceras, filas y celdas; añadir/quitar columna (mín. 1, máx. 10) y fila; el lienzo y el JSON reflejan los cambios.
- [ ] **Tarjetas** → ⚙: columnas 2/3/4, título/texto/imagen/enlace por tarjeta, añadir/quitar (mín. 1, máx. 12).
- [ ] **Cifras**, **Acordeón** y **Pestañas** → ⚙: edición por elementos y añadir/quitar respetando los límites (8 cifras, 12 elementos de acordeón, 8 pestañas).
- [ ] En todos los paneles, `Escape` o clic en el fondo cierra el modal; el foco no se queda atrapado (límite conocido).

### 2.5 Saneado XSS
- [ ] En el bloque HTML o en el texto, pega algo como `<img src=x onerror=alert(1)>` o `<script>alert(1)</script>`: no se ejecuta ningún alert y el HTML renderizado no contiene `script` ni `onerror`.
- [ ] En el enlace de la barra rica, `javascript:alert(1)` se rechaza con error (ver 2.1).
- [ ] Exporta HTML (`Exportar HTML`): el archivo descargado no contiene scripts/manejadores peligrosos y conserva el formato rico permitido (`b`, `strong`, `ul`, `li`, `a`…).

### 2.6 Regresión F4/F5
- [ ] Biblioteca (`＋ Bloque`): 19 bloques + custom, búsqueda, categorías y favoritos siguen funcionando.
- [ ] Drag & drop de bloque, resizer de columnas, preview y atajos siguen funcionando.
- [ ] El bloque custom «Aviso React» sigue mostrando su componente y su botón de tono.

## 3. E2E automático

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm e2e
```

**Esperado:** **8 tests** en verde (Chromium; 7.º F7-A en [07-f7a-demo.md](07-f7a-demo.md) y 8.º F7-B en [08-f7b-demo.md](08-f7b-demo.md)). El de F6 cubre negrita y alineación en el texto del hero, selección de recurso desde la biblioteca de medios y subida con el adaptador de ejemplo; el 6.º es la nueva sección (`＋ Sección`, ver [06-nueva-seccion.md](06-nueva-seccion.md)). Si falta el navegador: `pnpm exec playwright install chromium`.

## 4. Comprobación completa

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm check
```

**Esperado (29-12-2026):** `typecheck` Ok, `lint` sin salida, tests **271** (schema 25, core 86, dom 46, react 114), build de los 4 paquetes y la demo, salida `0`. Cobertura (`pnpm test:coverage`): schema 98,58 % líneas · core 98,32 % · dom 96,93 % · react 92,86 % / 80,22 % ramas.

## 5. Si algo falla

- **La barra de formato no aplica negrita/cursiva**: `execCommand` depende del navegador; prueba en Chromium/Firefox/Safari recientes. Los controles de alineación/tamaño/interlineado/espaciado (props de bloque) funcionan sin él.
- **No aparece «Biblioteca» o «Subir»**: en la demo actual hay adaptadores de ejemplo; en tu integración debes pasar `uploadAdapter` y/o `mediaLibrary` a `<ContentBuilder />`.
- **La subida no cambia la URL**: revisa que tu `uploadAdapter.upload` devuelva una URL (string o `{ url }`) y que la promesa se resuelva; el panel muestra el mensaje de error si falla.
- **Un modal no se cierra con Escape**: comprueba que el foco/teclado no esté dentro de un input que lo capture; el botón × y el clic en el fondo siempre cierran.
- **El e2e falla al arrancar el servidor**: comprueba que el puerto 4173 esté libre; Playwright levanta su propio Vite.
