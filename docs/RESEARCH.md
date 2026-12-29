# F0 — Investigación funcional de la referencia

_Fecha: 29-12-2026. Autor: Ditto._

> **Clean-room.** Este documento describe **comportamiento y funcionalidad** observados en la referencia pública. No se ha copiado código, CSS, iconos ni assets al repositorio. Cualquier lectura de código de la referencia se limita a entender comportamiento (y se documenta aquí sin reproducirlo).

## 1. Fuentes consultadas

| Fuente | Qué se obtuvo |
| --- | --- |
| Demo pública de la referencia | Demo interactiva (línea 1.5.x de la demo), runtime propio y addons de comandos de barra y edición silenciosa. |
| Página de producto | Propuesta de valor, tipografía, edición de imagen, plugins, 200+ bloques, integración con frameworks CSS, ejemplos de uso y licencias (v6.0.17). |
| Documentación pública en GitHub | `README.md`, `reference.md`, `plugin-development.md`, `keyboard-access.md`. |
| Índice de documentación oficial | Menú de temas de la documentación. |

> Las URLs exactas y la identidad de la referencia se mantienen en **memoria interna del agente**, fuera de este repositorio.

Nota: la demo pública usa la línea **1.5.240** y la página de producto anuncia **v6.0.17**. La documentación de GitHub es la más reciente. Son fuentes útiles para **funcionalidad**, sin asumir que todos los detalles coinciden entre versiones. El script que tiene Braulio es antiguo; se consultará solo para resolver dudas concretas.

## 2. Resumen del producto de referencia

- Editor de contenido HTML **drag & drop** con enfoque **layout-centric**: el usuario trabaja con filas, columnas y elementos; no es un WYSIWYG de texto clásico.
- Su propuesta es "claridad sobre el caos": evita anidamientos arbitrarios; estructura con filas y columnas y ajustes claros.
- Incluye:
  - Biblioteca de **200+ bloques** (snippets) en archivos `content.js` + carpeta de imágenes.
  - Toolbars contextuales: texto, elemento no textual e icono; dos filas (`buttons` / `buttonsMore`).
  - Edición inline con controles de tipografía (tamaño, interlineado, espaciado entre letras, formatos).
  - Edición de imagen en el navegador (recorte, color, luz, grano, comparar…).
  - Modales de ajustes, picker de color, editor de HTML, diálogo de snippets.
  - Preview de página, zoom, modo canvas, temas, múltiples áreas editables.
  - Accesibilidad de teclado en filas, columnas, elementos y texto.
  - i18n mediante archivos de idioma.
  - API de plugins y configuración extensa.
  - Addons/plugins opcionales (sliders, galerías, loops de logos, animaciones…) y carga perezosa de assets.
  - En versiones recientes: AI Code Chat y generación de imágenes (fuera de nuestro alcance v1).

## 3. Arquitectura funcional observada (según documentación)

Flujo típico documentado:

1. Se define un contenedor (`container`).
2. Se instancia el editor con una configuración (contenedor y opciones).
3. Se cargan snippets: `loadSnippets('assets/minimalist-blocks/content.js')`.
4. Se carga contenido inicial: `loadHtml(html)`.
5. Se obtiene HTML: `html()`.
6. En la página pública se inicializa un **runtime** separado que activa interacciones de los bloques/plugins en modo presentación.

Otros aspectos:

- Los snippets son datos declarativos que referencian imágenes relativas; se pueden reubicar con `snippetUrl`, `snippetPath`, `snippetPathReplace`.
- El editor puede trabajar con frameworks CSS (Bootstrap, Tailwind, Foundation…), es decir, no impone su propio CSS de layout.
- Existe soporte de **modo canvas** y de **múltiples áreas editables**.
- Los eventos públicos documentados son `onRender`, `onChange`, `onContentClick`.
- Métodos documentados (lista no exhaustiva): `loadHtml`, pegar HTML, insertar snippet, abrir preferencias, abrir snippets, editor de código HTML, editor de imagen, deshabilitar editor HTML de columnas/filas, cambiar comportamiento de selección, undo/redo, construir diálogos propios, preview de página, destruir instancia.
- Opciones destacadas: idioma, tema, color picker, tags personalizados para CMS, comportamiento al pegar, limpieza de markup de extensiones, borrar preferencias, cabeceras HTTP para peticiones al servidor.

## 4. Modelo de contenido

- El contenido se organiza en **filas** y **columnas** con "elementos" dentro. Hay herramientas específicas de fila/columna y toolbars según el tipo de selección.
- En la demo actual se observan módulos/etiquetas de elementos como: `text`, `heading`, `image`, `button`, `list`, `form`, `grid`, `table`, `spacer`, `audio`, `video`, `icon`, `html`, `tabs`. Son nombres de módulos de la demo, no clases internas que vayamos a replicar.
- El producto habla de más de 200 bloques prediseñados; los snippets se definen en un archivo editable y se agrupan por categorías.
- La edición del texto es inline por elemento (`contenteditable`), con una toolbar principal de dos filas.
- Las **columnas** tienen controles propios (resizer, ajustes); el HTML de fila/columna se puede editar en un diálogo de código si está habilitado.

## 5. Toolbar y controles (nombres públicos de acciones)

La documentación pública lista botones configurables. Ejemplos:

- **Toolbar principal (texto)**: `bold`, `italic`, `underline`, `formatting`, `color`, `align`, `textsettings`, `createLink`, `tags`, `|`, `undo`, `redo`, `zoom`, `preview`, `aiassistant`, `snippets`, `more`.
- **Segunda fila**: `icon`, `svg`, `image`, `|`, `list`, `font`, `formatPara`, `|`, `html`, `preferences`.
- **Botones integrados adicionales**: `preview`, `searchreplace`, `symbols` (este último no está por defecto).
- **Toolbar de elemento**: `left`, `center`, `right`, `full`, `|`, `undo`, `redo`, `zoom`, `preview`, `aiassistant`, `snippets`, `more`; segunda fila: `html`, `preferences`.
- **Toolbar de icono**: `icon`, `color`, `textsettings`, `createLink`, `|`, `undo`, `redo`, `zoom`, `preview`, `aiassistant`, `snippets`, `more`; segunda fila: `html`, `preferences`.
- Botones personalizados vía `addButton`.

Menús y diálogos: preferencias del elemento, snippets (con búsqueda/categorías), editor de HTML, editor de imagen, búsqueda/reemplazo, selector de color, picker de iconos/SVG.

## 6. Biblioteca de bloques

- Los bloques son **snippets** agrupados en categorías; el botón `+` abre el selector y "MORE" abre el diálogo de snippets.
- Archivo por defecto: `assets/minimalist-blocks/content.js` + imágenes en `assets/minimalist-blocks/images/`.
- Se pueden crear snippets propios, controlar categorías y **comportamiento de elementos** dentro de snippets.
- En la demo se cargan addons de comandos de barra (`slash-commands`) y edición silenciosa (`quiet-editing`).
- Producto: plugins listos (sliders, galerías, logo loops, hero animations) con carga perezosa.

## 7. Experiencia de uso (según producto y docs)

- **Añadir contenido**: botón `+` → biblioteca de bloques/snippets → insertar. También se puede arrastrar y soltar.
- **Selección**: al hacer clic en un elemento se muestra su toolbar; en texto aparece la toolbar principal; en imagen/vídeo/spacer la toolbar de elemento.
- **Columnas**: resizer y ajustes de fila/columna; el usuario estructura el layout con filas/columnas.
- **Tipografía**: controles de tamaño, interlineado y espaciado entre letras; tamaños de "letra pequeña" a titulares grandes.
- **Imagen**: edición integrada (recorte, alineado, color, luz, grano, transparencia, comparar original).
- **Preview**: botón de preview, zoom, preview de página; probable preview por dispositivo (la demo lo anuncia en la UI; el detalle exacto se confirmará con la demo/script cuando toque F4).
- **Teclado**: la documentación afirma que todo (fila, columna, elemento, texto) se puede manejar sin ratón; incluye atajos al escribir, en la toolbar, al añadir snippets, en selectores, en modo canvas y en pantallas pequeñas.
- **Múltiples áreas**: soporte de varias áreas editables y de añadirlas programáticamente.
- **Modo canvas**: opción de presentar el contenido como un lienzo/página completa (veremos si entra en nuestro roadmap o queda para F7+).

## 8. Configuración y extensibilidad

- **Snippets**: rutas, carga, categorías, comportamiento de elementos.
- **Idiomas**: archivos de idioma; activación por opción.
- **CSS**: compatibilidad con frameworks externos.
- **Temas**: temas visuales; aplicación programática.
- **Integración CMS**: "custom tags" para mapear elementos a etiquetas propias.
- **Pegado y limpieza**: opciones para controlar el resultado al pegar y limpiar markup de extensiones del navegador.
- **Red**: cabeceras personalizadas para peticiones al servidor (subidas, IA).
- **Plugins**: guía de desarrollo con ajustes simples (UI auto-generada) y editores personalizados (UI avanzada).
- **Eventos**: `onRender`, `onChange`, `onContentClick`.
- **Runtime separado** para la vista pública.
- **IA (Code Chat / imágenes)**: requiere API keys y proxy servidor; no es imprescindible para el editor base.

## 9. Decisiones que tomamos a partir de esta investigación

| Comportamiento de la referencia | Nuestra decisión |
| --- | --- |
| Edición centrada en layout con filas/columnas y bloques | Adoptado: `Document → Section → Row → Column → Block` con rejilla de 12 columnas |
| Snippets como biblioteca de bloques | Adoptado como **biblioteca de bloques** con registro (`BlockRegistry`) y plantillas (F5/F7) |
| Snippets definidos en `content.js` | No copiamos su formato; nuestro formato canónico es **JSON validado con Zod**; las plantillas se añadirán como datos propios (F5/F7) |
| HTML como entrada/salida principal | Rechazado como fuente de verdad: el **JSON** es canónico; el HTML es export. Se ofrece `parseDocument` para cargar JSON y F2+ para importar HTML básico si se decide |
| Toolbars contextuales (texto/elemento/icono) | Adoptado como modelo de toolbar por tipo (F4/F6), con botones configurables |
| Edición inline | Adoptada (F2/F4) mediante `contenteditable` con commit a comandos |
| Undo/redo | Adoptado como historial del motor (F1); UI en F4 |
| Temas y variables | Adoptado: CSS variables + clases propias `ccb-*`; sin dependencia de frameworks CSS |
| i18n | Adoptado en F7 con mensajes consultables; etiquetas de bloques en registro |
| Preview/zoom | Preview por dispositivo en F4; zoom/otras opciones a evaluar |
| Accesibilidad por teclado | Adoptada como requisito P0 en F7 (y base de atajos en F4) |
| Plugins | Adoptado como API de plugins en F7 + `BlockRegistry` desde F1 |
| Runtime separado para la vista pública | No imprescindible en v1: el export HTML es estático; los bloques interactivos (tabs, acordeón, vídeo) podrán llevar su propio comportamiento en F5/F7 |
| Modo canvas y múltiples áreas | Fuera del alcance v1; evaluar tras F7 |
| IA Code Chat / generación de imágenes | Fuera de alcance v1 |
| Editor de imagen destructivo | Fuera de alcance v1; reevaluar con prioridad de Braulio |
| Integración con frameworks CSS externos | Nuestra exportación usa CSS propio; el consumidor puede sobreescribir con sus clases (sin acoplar a Bootstrap/Tailwind) |

## 10. Qué nos falta aclarar (cuando toque)

Preguntas que solo merece la pena resolver con la demo o el script de Braulio si un comportamiento concreto se vuelve ambiguo:

1. Comportamiento exacto del resizer de columnas (incrementos, límites, filas con muchas columnas).
2. Reglas de arrastre y drop: zonas permitidas, indicadores, auto-scroll.
3. Estructura y opciones de los snippets originales (solo para paridad de experiencias, no para copiar su formato).
4. Detalle de atajos de teclado por contexto.
5. Cómo gestiona la selección múltiple y el foco al editar texto.
6. Cómo inserta HTML pegado y qué limpia.
7. Comportamiento de "quiet editing" (addon de la demo).
8. Cómo trata columnas en móvil y breakpoints.

## 11. Conclusión

La referencia confirma que el núcleo del producto es un **editor de layout estructurado** con una biblioteca de bloques y una UX de selección/toolbar muy cuidada. Nuestro diseño de F1 cubre el modelo y el motor necesarios para replicar esa experiencia sin arrastrar la arquitectura de la referencia (jQuery, HTML como fuente de verdad, snippets acoplados a archivos).

Las ideas que más impacto tienen en nuestro roadmap:

- Mantener la estructura **rígida pero flexible** (filas/columnas, sin anidamiento arbitrario) como decisión de producto.
- Invertir en **UX de toolbar/selección** y en la **biblioteca de bloques** (F4/F5): es donde se percibe la paridad.
- Cuidar el **export HTML** como producto de primera clase (ya en F1).
- Diseñar la **API de plugins/bloques** desde el principio (registro ya en F1; API pública en F7).

Fuentes de este documento: demo pública, página de producto y documentación pública de la referencia (identidad y URLs solo en memoria interna), consultadas el 29-12-2026. Sin copia de código en el repositorio.
