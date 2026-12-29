# Guía de usuario — @conexys/content-builder

_Última actualización: 29-12-2026_

> **Estado actual (F3, 29-12-2026).** Ya hay **componente React** (`<ContentBuilder value onChange />`) y demo React local: renderiza el documento, permite seleccionar nodos, editar texto y títulos en línea, añadir bloques, deshacer/rehacer, cambiar a modo presentación y renderizar un **bloque custom React**. La biblioteca completa, el drag & drop, las toolbars y el preview por dispositivos llegarán en F4–F6. El paquete todavía **no está en npm** (se usa desde el monorepo); la publicación llega en F8. Esta guía se actualiza en cada fase.

## 1. ¿Qué es?

`@conexys/content-builder` es un editor de contenido HTML pensado para **páginas y secciones editoriales** (landings, páginas corporativas, artículos, bloques para CMS). Se usa dentro de tu aplicación (React) como un componente: tú guardas el contenido y él te devuelve el HTML.

A diferencia de un editor de texto clásico, aquí trabajas con **estructura visual**:

- Organizas el contenido en **secciones**, **filas**, **columnas** y **bloques**.
- Mueves bloques con arrastrar y soltar.
- Editas el texto directamente sobre la página.
- El resultado se puede exportar como HTML limpio y autocontenido.

Está inspirado funcionalmente en un editor comercial de referencia (identidad solo en memoria interna), pero es una implementación propia en TypeScript + React, sin jQuery y con estándares modernos.

## 2. Estado por fases

| Fase | Qué aporta | Estado |
| --- | --- | --- |
| F0 | Investigación de la referencia | ✅ |
| F1 | Modelo de documento, comandos, historial, export HTML | ✅ Disponible para desarrolladores |
| F2 | Render DOM, selección, edición inline de texto/títulos, demo Vite | ✅ Demo local |
| F3 | Componente React `<ContentBuilder />`, hooks, bloques custom React | ✅ Disponible en el monorepo |
| F4 | Drag & drop, selección, toolbar, edición inline, preview | ⏳ Siguiente |
| F5 | Biblioteca completa de bloques | ⬜ |
| F6 | Imágenes/recursos, texto rico, pickers | ⬜ |
| F7 | Plantillas, RTL, atajos, i18n, plugins, accesibilidad | ⬜ |
| F8 | Publicación en npm + demo pública | ⬜ |

**Hoy (F3)** puedes probar la demo local: `cd dev && pnpm demo` y abrir la URL que muestra Vite (por defecto `http://localhost:5173`). Ahí se renderiza un documento de ejemplo, se seleccionan nodos, se edita texto y títulos en línea, se añaden párrafos/títulos, se deshace/rehace, se cambia a modo presentación y se prueba un bloque custom React («Aviso React»). Instrucciones paso a paso en [docs/pruebas/02-f3-demo.md](../pruebas/02-f3-demo.md).

El componente `<ContentBuilder />` ya existe dentro del monorepo (`packages/react`), pero el paquete **no está en npm todavía**; para uso desde código, consulta [la guía de integración](integracion.md).

## 3. Conceptos básicos

### Documento

El documento es el contenido completo de tu página. Tiene un título, opcionalmente un idioma y metadatos, y una lista de secciones. Se guarda como **JSON** (la fuente de verdad) y se exporta a HTML cuando lo necesitas.

### Sección

Una banda horizontal del contenido. Ejemplo: un hero, una sección de características, un pie de página.

Puedes ajustar:

- **Etiqueta HTML** (`section`, `article`, `header`, `footer`, `main`, `aside` o `div`).
- **Ancho máximo** del contenido interior (en píxeles).
- **Relleno interior** (arriba, derecha, abajo, izquierda).
- **Color de fondo** y **color de texto**.
- **Clase CSS** adicional (si tu web necesita estilos propios).

### Fila

Una sección contiene una o varias filas. La fila es la que reparte el espacio horizontal entre **columnas**.

- Número de columnas: de 1 a 12.
- Separación entre columnas (`gap`) en píxeles.
- Alineación vertical y horizontal de las columnas.
- **Apilar en móvil**: por defecto sí; las columnas se ponen una debajo de otra en pantallas pequeñas.
- Relleno, fondo y clase CSS opcional.

### Columna

Cada columna ocupa una fracción del ancho de la fila en una **rejilla de 12 partes**:

- Ancho completo: `12`.
- Mitad: `6`.
- Un tercio: `4`.
- Un cuarto: `3`.
- La suma de las columnas de una fila no puede superar **12**.

Dentro de cada columna van los **bloques**, uno debajo de otro.

### Bloque

La unidad de contenido: un texto, un título, una imagen, un botón… Cada bloque tiene un **tipo** y unas **propiedades** (por ejemplo, el texto de un título o la URL de una imagen). Los bloques se pueden seleccionar, editar, mover, duplicar y eliminar.

### Rejilla y responsive

El editor usa una rejilla de 12 columnas. En la exportación, las columnas se reparten en proporción a su ancho. En pantallas de menos de 768 px, las filas marcadas para apilar pasan a una sola columna. La vista previa con anchos de escritorio, tableta y móvil llegará en F4.

## 4. Bloques disponibles

### Disponibles en el motor (F1)

Estos bloques ya existen en el modelo, se pueden crear con la API y se exportan a HTML:

| Bloque | Para qué sirve | Opciones principales |
| --- | --- | --- |
| **Texto** | Párrafos, listas, enlaces, énfasis… | Contenido HTML enriquecido |
| **Título** | Encabezados de h1 a h6 | Texto, nivel, alineación |
| **Imagen** | Foto o ilustración | URL, texto alternativo, pie, enlace, alineación |
| **Botón** | Llamada a la acción con enlace | Etiqueta, URL, estilo (primario/secundario/contorno), alineación, abrir en pestaña nueva |
| **Separador** | Línea horizontal | Estilo (sólido, discontinuo, punteado), color |
| **Espaciador** | Aire vertical | Altura (0–500 px) |
| **HTML** | Insertar HTML libre (embeds, widgets) | Fragmento HTML; requiere una política de seguridad (ver abajo) |

### Planificados (F5)

Lista, cita, texto con imagen, vídeo (YouTube/Vimeo/URL), audio, galería, icono/SVG, formulario, tabla, tarjetas, estadísticas, acordeón, tabs, grid controlado, embed.

## 5. Cómo usar el editor (F3 actual y fases siguientes)

### Disponible hoy en la demo (F3)

1. Arranca la demo: `cd /home/brauliorg/conexys-content-builder/dev && pnpm demo`.
2. Abre la URL local en el navegador (por defecto `http://localhost:5173`).
3. **Selecciona** un bloque, columna, fila o sección con un clic: verás el contorno azul y el estado en el panel derecho.
4. **Edita un texto o un título**: haz clic dentro y escribe. Mientras escribes no se pierde el foco ni el cursor. Al hacer clic fuera (o pulsar `Escape`), el cambio se **confirma**: el panel «Documento JSON» se actualiza y se crea un paso de historial.
5. **Añade** un párrafo o un título con los botones de la barra superior: se insertan en la columna seleccionada (o en la primera si no hay selección) y el bloque nuevo queda listo para escribir.
6. **Deshacer / Rehacer** con los botones de la barra superior.
7. Cambia entre **Modo edición** y **presentación** con la casilla superior derecha (en presentación no hay contornos ni edición).
8. Pega texto con `Ctrl/Cmd + V`: se inserta **solo texto plano** (no se interpreta HTML del portapapeles).
9. En la segunda sección verás el bloque custom React «Aviso React»: pulsa su botón «Tono: info / warn» para cambiarlo; el JSON refleja el cambio de props.

Límites de esta fase: solo se editan inline texto y títulos; no hay drag & drop, toolbar flotante, resizer de columnas, panel de ajustes ni preview por dispositivos. Los bloques custom se renderizan con componentes React, pero su edición depende de lo que implemente cada componente. Los botones de añadir insertan al final de la columna.

### Flujos previstos (F4–F6)

> Se detallarán con capturas cuando la UI esté completa. Lo que sigue describe la experiencia objetivo.

### Abrir un documento

- **Modo edición**: el contenido se muestra en el lienzo del editor, con contornos al pasar el ratón y herramientas al seleccionar.
- **Modo presentación** (solo lectura): se ve el contenido como en la web final, sin controles.

### Añadir contenido

1. Pulsa el botón **+** en la zona donde quieras insertar.
2. Se abre la biblioteca de bloques con búsqueda y categorías.
3. Elige un bloque: se inserta en la columna seleccionada (en la posición actual del cursor/inserción).
4. En F4 también podrás arrastrar un bloque desde la biblioteca y soltarlo en la zona indicada.

### Seleccionar un bloque

- Un clic selecciona el bloque y muestra su **toolbar** (acciones) y, si procede, su borde.
- Los bloques de texto muestran la toolbar de texto; los elementos como imagen o espaciador muestran la toolbar de elemento.
- `Esc` deselecciona (previsto F4).

### Editar texto

- Haz doble clic o entra directamente en el bloque de texto: el cursor aparece dentro y puedes escribir como en cualquier editor.
- La toolbar de texto permitirá **negrita, cursiva, subrayado, enlaces, color, alineación, listas, títulos**, tamaño de letra, interlineado y espaciado (F6 completo).
- Al salir del bloque, el cambio se guarda en el documento y entra en el historial.

### Mover bloques

- **Arrastrar y soltar**: agarra el bloque por su asa/contorno y suéltalo en otra posición o columna. Se mostrará un indicador de destino.
- También podrás usar las acciones de **subir/bajar** y **mover entre columnas** desde la toolbar o el panel de estructura.
- Reordenar secciones, filas y columnas funciona del mismo modo (F4).

### Columnas

- Cada fila muestra sus columnas en la rejilla. En F4 habrá un **resizer** para cambiar anchos, con ajuste a fracciones de 12 y un límite: la suma no puede pasar de 12.
- Puedes añadir o quitar columnas desde la toolbar de la fila; si quitas todas, la fila se elimina.

### Ajustes

- El panel de ajustes (preferencias) permite editar los valores de la sección, fila, columna o bloque seleccionado: rellenos, colores, alineación, ancho, estilos de botón, etc.
- Los colores se eligen con un selector (F6) y se validan para evitar valores inválidos.

### Duplicar, eliminar, deshacer

- **Duplicar**: crea una copia del bloque justo después (o en la columna que elijas), con un identificador nuevo.
- **Eliminar**: borra el bloque seleccionado. Si es la última columna de una fila, se elimina la fila (la UI ofrecerá la acción correcta).
- **Deshacer / rehacer**: `Ctrl/Cmd + Z` y `Ctrl/Cmd + Y` (o `Ctrl/Cmd + Shift + Z`), además de los botones de la toolbar. El historial guarda hasta 100 pasos por defecto.

### Vista previa

- Botón de previsualización con anchos de **escritorio, tableta y móvil** (F4).
- Modo presentación para ver el resultado sin controles.

### Guardar y exportar

- **Guardar**: la aplicación guarda el **JSON** del documento (autosave adapter en F7).
- **Exportar HTML**: desde el editor (F4) o desde código (disponible ya en F1):
  - fragmento HTML para incrustar en una página existente;
  - documento HTML completo con el CSS embebido.

## 6. Exportación HTML

### Dos formatos

1. **Fragmento**: un bloque `<div class="ccb-document">…</div>` con el marcado y las clases. Útil si tu web ya carga el CSS base una vez.
2. **Documento completo**: `<!doctype html>` con `<head>`, `<title>`, `<style>` y el contenido. Útil para descargar una página suelta o incrustar en un iframe.

Puedes ver un ejemplo real generado por el motor: [docs/ejemplos/export-ejemplo.html](../ejemplos/export-ejemplo.html). Ábrelo en el navegador y prueba a reducir el ancho de la ventana: las columnas se apilan en móvil.

### Qué incluye el export

- HTML semántico (`section`, `h1`–`h6`, `figure`, `figcaption`, `a`, `hr`…).
- CSS propio con prefijo `ccb-` y variables de tema (colores, fuentes, radio, ancho de contenido).
- Estilos de instancia (fondo, rellenos, anchos de columna, alineación) embebidos de forma segura.
- URLs comprobadas: se eliminan enlaces peligrosos (`javascript:`, `data:` no permitido).
- Texto escapado para evitar inyección de HTML.

### Seguridad del HTML

- El bloque **Texto** admite formato enriquecido. Al exportar desde una aplicación real, ese HTML se sanea con **DOMPurify** (F3). Si no se sanea, se muestra como texto plano (las etiquetas se escapan).
- El bloque **HTML libre** solo se emite si la aplicación configura un saneador o autoriza explícitamente HTML crudo. Por defecto se omite del export para evitar XSS.
- **Recomendación para editores**: no pegues código de sitios desconocidos; si necesitas un embed, pide a quien administre la aplicación que habilite su sanitizador/allowlist.

### Temas

El export acepta un tema con variables CSS. Ejemplo de claves: `--ccb-color-accent`, `--ccb-color-heading`, `--ccb-font-body`, `--ccb-radius`. Se pueden cambiar sin tocar el HTML. Los temas visuales editables llegarán en F3/F7.

## 7. Buenas prácticas de contenido

- **Un solo h1 por página** normalmente; usa h2–h3 para jerarquía dentro de secciones.
- **Texto alternativo** en todas las imágenes informativas; vacío en las decorativas.
- **Enlaces descriptivos** ("Ver precios" mejor que "Haz clic aquí").
- **Párrafos cortos** y listas para escanear; el editor está pensado para revistas/landings, no para ladrillos de texto.
- **Columnas con suma 12** para un layout completo; si sumas menos, las columnas se reparten el espacio restante de forma proporcional, lo que puede dar anchos inesperados.
- **Revisa en móvil**: por defecto las filas se apilan; si desactivas "apilar en móvil", comprueba que el contenido sigue siendo legible.
- **No abuses del bloque HTML**: es la vía para embeds; el resto de contenido debe ir en bloques estructurados para mantener el documento editable y portable.
- **Colores con contraste**: elige texto legible sobre el fondo; el tema por variables ayuda a mantener consistencia.

## 8. Accesibilidad (compromiso y estado)

- Objetivo: que todo el editor se pueda usar con teclado y que el HTML exportado sea semántico.
- El export ya usa etiquetas semánticas y `alt`/`aria-hidden` donde corresponde (espaciador decorativo).
- F7 incluirá: navegación completa por teclado, roles ARIA, gestión de foco, anuncios de cambios y auditoría con axe.
- El HTML exportado no incluye todavía un `lang` por bloque; se toma del documento (`meta.language`) en el standalone.

## 9. Preguntas frecuentes

**¿Cómo abro la demo para verlo?**
Desde `dev/`: `pnpm demo` y abre la URL local (normalmente `http://localhost:5173`). Más pasos en [docs/pruebas/02-f3-demo.md](../pruebas/02-f3-demo.md).

**¿Puedo usar `<ContentBuilder />` en mi app React?**
Sí dentro del monorepo con `@conexys/content-builder` (workspace); el paquete aún no está publicado en npm, se publicará en F8 con OK explícito. Ver [integración](integracion.md).

**¿Esto es una copia de otra librería comercial?**
No. Es una reimplementación propia inspirada en la experiencia de un editor comercial de referencia. No comparte código, CSS ni assets con esa librería.

**¿Necesito jQuery?**
No. Nunca.

**¿Puedo usar el HTML exportado en cualquier web?**
Sí: es HTML estándar con CSS propio. Para incrustarlo, incluye el CSS base (`BASE_CSS`) o usa la exportación standalone.

**¿Dónde se guarda mi contenido?**
En tu aplicación. El editor no tiene backend; el documento es un JSON que tú almacenas. El autosave adapter llegará en F7.

**¿Puedo añadir mis propios bloques?**
Sí: en F3 puedes definir un bloque con `defineBlock` (Zod + `defaultProps`), registrarlo en un `BlockRegistry` y pasar un componente React en `components`. La API global de plugins (`registerBlock`/`registerAction`) llegará en F7. Ver [integración](integracion.md).

**¿Puedo usar el editor en una app que no sea React?**
El motor `core` es independiente de framework y ya existe un adaptador DOM vanilla (`@conexys/content-builder-dom`) desde F2; la vía principal y empaquetada es React.

**¿Se pueden usar plantillas?**
Llegarán en F5 (bloques) y F7 (plantillas de página).

**¿Funciona en móvil la edición?**
El HTML exportado es responsive. La edición en pantallas pequeñas se contempla en F4/F7 ("small screens" de la referencia).

## 10. Glosario

- **Bloque**: unidad de contenido (texto, imagen, botón…).
- **Columna**: contenedor vertical dentro de una fila; ancho en partes de 12.
- **Documento**: JSON completo con secciones y metadatos.
- **Fila**: contenedor horizontal de columnas.
- **Rejilla**: sistema de 12 columnas para repartir anchos.
- **Sección**: banda superior del documento; puede tener fondo, ancho máximo y etiqueta HTML.
- **Snippet/plantilla**: bloque de contenido prediseñado listo para insertar (F5).
- **Tema**: conjunto de variables CSS que cambian colores/fuentes/radios del export.
- **Standalone**: export HTML completo con CSS embebido.

¿Falta algo en esta guía? Se irá ampliando con cada fase; las instrucciones exactas de la UI completa se añadirán cuando existan las pantallas (F3–F4).
