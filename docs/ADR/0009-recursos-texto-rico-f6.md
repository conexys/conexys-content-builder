# ADR-0009 — Recursos, texto rico y pickers F6

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Ditto (técnica), Braulio (aprobación de F6)

## Contexto

F6 debía cubrir tres huecos de producto: (1) gestión de recursos desacoplada del backend, (2) formato de texto rico real en el bloque de texto, y (3) pickers/modal reutilizables para dejar atrás las limitaciones de F5 (ajustes complejos como JSON bruto, sin selector de iconos/colores ni subida de archivos).

## Decisión

### 1. Gestor de recursos desacoplado

Nuevas interfaces públicas en `packages/react/src/assets.ts` (exportadas por el paquete):

- **`UploadAdapter`**: `{ upload(file, context?) => Promise<string | AssetItem>; accept?: string; maxSizeBytes?: number }`.
- **`MediaLibrary`**: `{ list(query?) => Promise<AssetItem[]> }`.
- **`AssetItem`**: `{ id?, url, name?, alt?, mime?, width?, height?, size? }`.
- **`AssetKind`**: `'image' | 'video' | 'audio' | 'file'`; `UploadContext` incluye `kind` y `signal` opcional.

`ContentBuilder` acepta `uploadAdapter` y `mediaLibrary` como props; se pasan a `SettingsPanel` y también a los bloques custom (`BlockComponentProps.uploadAdapter`/`mediaLibrary`). El editor **no conoce ningún backend**.

`AssetField` (imagen, vídeo, audio e imagen de tarjetas):

- input de URL manual siempre disponible;
- **Subir** solo si hay `uploadAdapter`: `accept` del adaptador o `image/*|video/*|audio/*` por tipo, límite opcional `maxSizeBytes`, estados «Subiendo…»/errores, y normalización de la URL devuelta;
- **Biblioteca** solo si hay `mediaLibrary`: abre `MediaPicker` (modal) con carga asíncrona, búsqueda por nombre/URL/alt y selección;
- sin adaptadores muestra el aviso «Sin gestor de recursos: pega una URL manualmente».

No hay almacenamiento propio ni subida por defecto. La demo inyecta un adaptador de ejemplo (simulado) y una biblioteca con recursos locales.

### 2. Texto rico y estilos base

`textPropsSchema` gana cuatro props **opcionales y aditivas** (sin cambio de versión del documento):

| Prop | Rango | Aplicación |
| --- | --- | --- |
| `align` | `left \| center \| right` | `text-align` del bloque |
| `fontSize` | entero 10–96 | `font-size` en px |
| `lineHeight` | 0.8–4 | `line-height` |
| `letterSpacing` | -2–20 | `letter-spacing` en px |

Core (`renderText`) aplica solo valores válidos en el `style` del wrapper `.ccb-block--text`; los inválidos se omiten aunque se construya el HTML sin validación.

**Toolbar rica** (`RichTextToolbar`): aparece al seleccionar un bloque `text` en modo edición y ofrece:

- **inline** (DOM + `document.execCommand` con `styleWithCSS`): negrita, cursiva, subrayado, listas con viñetas/numeradas, formato de bloque (`p`/`h2`/`h3`), color de texto;
- **enlace**: panel inline con URL, «Aplicar» y «Quitar»; la URL se valida con `sanitizeUrl` (rechaza `javascript:` y similares);
- **bloque** (props): alineación, tamaño de letra, interlineado y espaciado entre letras.

Tras cada comando, la toolbar pide a `DomEditor` confirmar la edición con el nuevo método público **`commitEditing()`**, que lee el DOM editable y despacha `block/update` si cambió (sin esperar a blur). La barra conserva la selección del rango mediante una `Range` guardada.

Límites deliberados: el formato inline depende de `execCommand` (ampliamente soportado pero obsoleto; aislado en un solo componente); los controles de tamaño/interlineado/espaciado son del bloque completo (no por selección); la toolbar no se muestra en `heading`.

### 3. Pickers reutilizables y modal

- **`Modal`**: diálogo reutilizable con `role="dialog"`, `aria-modal`, cierre por `Escape`, botón y clic en el fondo. Variantes `panel` (derecha) y `dialog` (centrada). `SettingsPanel` lo usa en modo `panel` conservando `.ccb-settings-panel`; `MediaPicker` en modo `dialog`.
- **`ColorPicker`**: `<input type="color">` + paleta de atajos (11 colores) con `aria-pressed`.
- **`IconPicker`**: desplegable accesible + rejilla de los 12 iconos de `ICON_NAMES`.
- **`SettingsPanel`**: los bloques complejos (`form`, `table`, `cards`, `stats`, `accordion`, `tabs`) dejan de usar el editor JSON de F5 y pasan a **formularios declarativos** con añadir/quitar entradas, validando las actualizaciones contra el esquema en el comando (los límites se reflejan en los botones: 12 campos, 10 columnas, 8 pestañas, etc.). `cards` incorpora `AssetField` para la imagen de cada tarjeta; `table` gestiona cabeceras, filas y celdas; ya no existe `JsonPropsEditor`.

### 4. Saneado

- El DOM y el export siguen usando el puerto `sanitizeHtml`; el paquete React inyecta **DOMPurify** por defecto (`USE_PROFILES: { html: true }`), que conserva el formato rico (`b`, `strong`, `i`, `em`, `u`, `a`, `ul`, `ol`, `li`, `h2`, `h3`, `span style`, `font`) y elimina `script`, `onerror`, `onclick`, etc.
- Los enlaces de la toolbar pasan por `sanitizeUrl` antes de insertarse; las URLs de recursos se sanean al render/export (core).
- Las pruebas XSS cubren DOM renderizado, `defaultSanitizeHtml` y rechazo de enlaces `javascript:`. El núcleo sigue sin depender de DOMPurify.

### 5. Pruebas

- **Schema**: 24 tests (+1: estilos de texto válidos/rango).
- **Core**: 84 tests (+2: `renderText` con estilos y valores inválidos).
- **DOM**: 44 tests (+2: `commitEditing` en edición y no-op en presentación/sin edición).
- **React**: 85 tests (+24): toolbar rica, enlaces seguros, assets (subida, tamaño máximo, error, biblioteca, modal, adaptadores en bloques custom), pickers, modal, editores declarativos y XSS.
- **E2E**: 5 tests Playwright; el nuevo cubre formato en negrita, alineación, biblioteca de medios y subida en la demo.
- **Cobertura**: schema 97,94 % statements / 98,58 % líneas; core 96,62 % / 98,31 %; dom 92,07 % / 96,82 %; react 89,22 % statements / 81,71 % ramas / 93,31 % líneas. Umbrales en verde.

### 6. Demo y documentación

- La demo inyecta `demoUploadAdapter` (simulado) y `demoMediaLibrary` (recursos locales) y muestra la barra de formato al seleccionar el texto del hero.
- Se actualizan `tecnica/{schema,core,dom,react,calidad}.md`, guías de usuario/integración, `PRUEBAS/05-f6-demo.md`, README/ROADMAP/CHECKLIST/PARITY/ARCHITECTURE y el README de la demo.

## Alternativas consideradas

1. **Proveedor de assets concreto (S3, Cloudinary, uploads a disco)**: viola el desacoplamiento; el consumidor inyecta su backend.
2. **Editor WYSIWYG completo con modelos de bloques anidados**: fuera de alcance; el bloque `text` conserva HTML saneado y la toolbar actúa sobre selección/bloque.
3. **Sustituir `execCommand` por un motor de rangos propio**: coste alto y riesgo de regresiones; se aísla en `RichTextToolbar` y se documenta como límite/deuda.
4. **Mantener el editor JSON para bloques complejos**: peor experiencia; ya existía el compromiso de reemplazarlo en F6.
5. **Estilos por selección para tamaño/interlineado/espaciado**: requeriría rangos persistentes; se optó por props de bloque validadas y `renderText` con estilos.
6. **Portal del modal a `document.body`**: complica pruebas y estilos del consumidor; se renderiza dentro del árbol con `position: fixed`.

## Consecuencias

- **Positivas:** subida/biblioteca desacopladas y testeables; texto rico funcional con HTML limpio; sin JSON crudo en los ajustes; pickers reutilizables; modal común; assets disponibles también en bloques custom; 237 tests y 5 e2e en verde.
- **Negativas / límites:**
  - El formato inline depende de `document.execCommand`; en navegadores antiguos o sin soporte puede no aplicarse (los controles de bloque sí funcionan). Los tests unitarios simulan `execCommand`; el e2e lo comprueba en Chromium.
  - Tamaño, interlineado y espaciado afectan al bloque completo, no a una selección parcial.
  - La toolbar rica solo existe para `text`; los títulos `heading` siguen siendo texto plano.
  - `Modal` no atrapa el foco (focus trap) ni restaura el foco al cerrar; accesibilidad completa en F7.
  - `MediaPicker` carga la lista y filtra en cliente; no hay paginación ni subida desde el propio modal.
  - No hay progreso real de subida ni cancelación (`AbortSignal` se expone pero no se usa en `AssetField`).
  - Los formularios declarativos añaden/quitan entradas al final, sin reordenarlas; los límites viven en el esquema.
  - No hay recorte/edición de imágenes ni picker de SVG subido (F7+).
- **Revisión:** F7 (plantillas, RTL, atajos, i18n, autosave, plugins, accesibilidad) y F8 (npm/CI).
