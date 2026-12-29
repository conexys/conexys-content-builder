# ADR-0008 — Biblioteca de bloques F5

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Ditto (técnica), Braulio (aprobación de F5)

## Contexto

F5 debía ampliar la biblioteca más allá de los 7 bloques base, ofrecer búsqueda/categorías/favoritos y mantener la misma calidad de datos, export y edición. El modelo de documentos es extensible por registro; los bloques nuevos son **aditivos** (no cambia la versión del esquema ni ninguna forma existente).

## Decisión

### 1. 12 bloques nuevos (19 incorporados en total)

| Tipo | Categoría | Props principales | Render |
| --- | --- | --- | --- |
| `list` | basic | `items: string[]`, `ordered?`, `align?` | `<ul>/<ol>` escapado |
| `quote` | basic | `text`, `cite?`, `align?` | `<blockquote>` + `<footer>` |
| `subtitle` | basic | `title`, `subtitle`, `align?` | h2 + p con tipografía propia |
| `video` | media | `src`, `title?`, `caption?`, `aspectRatio?` | iframe YouTube/Vimeo o `<video controls>` |
| `audio` | media | `src`, `title?`, `caption?` | `<audio controls>` |
| `icon` | media | `name` (12 iconos), `size`, `color?`, `align?` | SVG inline propio (`viewBox 0 0 24 24`) |
| `form` | advanced | `title?`, `fields[]`, `submitLabel`, `action?` | `<form method="post">` con inputs/textarea |
| `table` | layout | `headers[]`, `rows[][]`, `caption?` | `<table>` con caption y cabecera |
| `cards` | layout | `columns` 2/3/4, `items[]` (title, text, image?, href?) | grid CSS de tarjetas |
| `stats` | layout | `items[]` (value, label) | grid de cifras |
| `accordion` | advanced | `items[]` (title, content) | `<details>/<summary>` nativo |
| `tabs` | advanced | `tabs[]` (title, content) | radios + labels + paneles con CSS puro |

- Cada bloque tiene `propsSchema` Zod estricto, `defaultProps`, definición en `BlockRegistry` y label/categoría/descripción para la biblioteca.
- Los textos de items (tablas, tarjetas, acordeón, pestañas…) se escapan; URLs pasan `sanitizeUrl` (vídeo/audio/form action/tarjetas).
- **Iconos propios**: 12 trazos SVG escritos desde cero; no se usan assets de la referencia.
- **Vídeo**: se detectan `youtu.be`, `youtube.com`/`m.youtube.com`/`youtube-nocookie.com` y `vimeo.com`/`player.vimeo.com`; YouTube usa `youtube-nocookie.com/embed/…`; el resto es `<video controls>`.
- **Pestañas sin JS**: inputs radio ocultos + labels + paneles; CSS en `BASE_CSS` con reglas para hasta 8 pestañas (límite del esquema). Funcionan en export y en el DOM del editor.
- **Formulario**: HTML estándar; no hay backend ni JS de envío. `action` opcional saneada; sin `action` se envía a la página actual. Los campos generan `name="field-N"` e `id="<blockId>-field-N"`.
- **Tabla**: `superRefine` exige que cada fila tenga el mismo número de celdas que cabeceras.

### 2. Sin componentes React por bloque

Los bloques incorporados siguen renderizándose con el **HTML canónico** de `core` a través de `DomEditor` (reconciliación/edición/export idénticos). No se duplica markup en React. Los bloques custom siguen usando `components` React de F3.

### 3. Panel de ajustes

- Formularios estructurados para `list`, `quote`, `subtitle`, `video`, `audio` e `icon`.
- Para `form`, `table`, `cards`, `stats`, `accordion` y `tabs` se añade un **editor de props JSON** en el panel (`JsonPropsEditor`): textarea, botón «Aplicar JSON», validación de objeto y mensajes de error. Es una solución funcional de F5; en F6 se sustituirá por editores declarativos por campo.
- Texto y bloques custom mantienen sus notas correspondientes.

### 4. Biblioteca: búsqueda, categorías y favoritos

- La biblioteca (`＋ Bloque`) incluye ahora los 19 bloques incorporados + custom con componente.
- **Búsqueda** por label, tipo o categoría (case-insensitive).
- **Filtro de categoría** (`Todas`, `Básico`, `Medios`, `Diseño`, `Avanzado`) y agrupación visual por categoría.
- **Favoritos**: estrella por ítem; se persisten en `localStorage` con clave `ccb-library-favorites-v1`; checkbox «★ Favoritos» filtra la lista. Si el almacenamiento no está disponible, quedan en memoria.
- Sin resultados muestra «Sin resultados»; el aviso de «sin columnas» se mantiene.
- El registro sigue abierto: `createBlockRegistry(...builtinBlocks, custom)` y `components` para React.

### 5. Estilos

- `BASE_CSS` incorpora estilos propios para list, quote, subtitle, video, audio, icon, form, table, cards, stats, accordion y tabs (incluidas reglas `:checked` de pestañas).
- Las tarjetas usan `--ccb-cards-columns`; se apilan a una columna en móvil mediante la regla responsive existente del documento (las cards se adaptan con `grid`).
- No se añaden dependencias de runtime nuevas.

### 6. Pruebas

- **Schema**: 23 tests (nuevos: 19 bloques y validación de props F5).
- **Core**: 82 tests (nuevo `blocks-extra.test.ts` con 11 tests: list, quote, subtitle, video en sus proveedores, audio, icon, form, table, cards, stats, accordion, tabs y casos de URL insegura/omitido).
- **React**: 61 tests (biblioteca con 19 ítems, búsqueda/categoría/favoritos, panel de ajustes estructurado/JSON y defaults).
- **E2E**: 4 tests Playwright; el nuevo cubre búsqueda de «acordeón», filtro avanzado (5 ítems: 4 incorporados + `notice` custom de la demo), favoritos e inserción real de un bloque nuevo.
- Cobertura: schema 98,6 % líneas; core 98,3 % líneas / 90,1 % ramas; react 90,8 % líneas / 81,7 % ramas; dom 96,7 % / 83,8 %.

### 7. Documentación y demo

- La demo no cambia de estructura: la biblioteca ya muestra los bloques nuevos; el e2e inserta un acordeón.
- Se actualizan `schema.md`, `core.md`, `react.md`, `calidad.md`, guía de usuario/integración, `PRUEBAS/04-f5-demo.md` y README/ROADMAP/CHECKLIST/PARITY/ARCHITECTURE.

## Alternativas consideradas

1. **Componente React por bloque**: duplicaría markup/estilos y rompería la regla de render único; el DOM del editor y el export ya salen de `core`.
2. **Librerías de UI/iconos**: añaden dependencias y assets; se escriben 12 SVG propios y CSS propio.
3. **Pestañas con JavaScript**: el export standalone debe funcionar sin JS; el patrón radio+CSS cubre la interacción y el límite de 8 pestañas se refleja en el esquema.
4. **Formularios con lógica de envío o almacenamiento**: fuera de alcance; el bloque emite HTML estándar y el consumidor decide el backend.
5. **Formularios/paneles editables con UI compleja desde F5**: se usa el editor JSON para props anidadas y se pospone el editor declarativo a F6.
6. **Plantillas/snippets**: se posponen a F7 (la biblioteca de bloques y `defaultProps` ya son la base).

## Consecuencias

- **Positivas:** 19 bloques disponibles en editor, export y temas; búsqueda/categorías/favoritos; todos los bloques con validación Zod y render seguro; sin dependencias nuevas; e2e real de biblioteca y bloque nuevo; los bloques nuevos funcionan igual en DOM y export.
- **Negativas / límites:**
  - El panel de ajustes de bloques complejos es un editor JSON (menos amigable); F6 lo sustituye por formularios declarativos.
  - Los formularios no envían ni validan en cliente; solo HTML estándar.
  - `tabs` admite como máximo 8 pestañas; `accordion` usa `<details>` nativo sin control de apertura exclusiva.
  - Iconos: conjunto fijo de 12; no hay picker de SVG subido (F6/F7).
  - Vídeo: detección limitada a YouTube/Vimeo/URL directa; no embeds arbitrarios (se puede usar `html`/F7 plugin).
  - Búsqueda simple (sin ranking/fuzzy); favoritos en `localStorage`.
  - No hay plantillas precargadas ni biblioteca de snippets todavía (F7).
  - El editor JSON permite editar props de forma laxa (la validación final es la del comando/export); errores de esquema se muestran al aplicar/exportar.
- **Revisión:** F6 (formularios de ajustes declarativos, texto rico/assets) y F7 (plantillas/plugins/accesibilidad).
