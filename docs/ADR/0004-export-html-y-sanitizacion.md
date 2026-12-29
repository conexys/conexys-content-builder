# ADR-0004 — Export HTML, CSS propio y sanitización

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Ditto (técnica), Braulio (requisitos de seguridad y producto)

## Contexto

El documento JSON es la fuente de verdad, pero el producto necesita entregar **HTML**:
- para incrustar un fragmento en una página (CMS, aplicación existente);
- como **documento standalone** con CSS embebido;
- para la demo/descarga.

Además, los bloques pueden contener HTML (texto enriquecido y bloque `html`) y URLs introducidas por el usuario. El proyecto exige que **nunca se use HTML crudo sin sanear**; `core` no depende de React ni del DOM y no debe cargar DOMPurify/jsdom por defecto.

## Decisión

### Dos funciones de exportación

- `renderDocumentToHtml(document, options)` → fragmento `<div class="ccb-document">…</div>` sin `<style>` (el consumidor importa `BASE_CSS` o lo incluye como prefiera).
- `renderDocumentToStandaloneHtml(document, options)` → `<!doctype html>` completo con `<meta>`, `<title>`, `BASE_CSS` y, opcionalmente, una capa de tema.
- Ambas **validan el documento** con el registro correspondiente antes de renderizar; un documento inválido lanza error.
- Los renderers desconocidos (tipo registrado pero sin renderer) producen un comentario `<!-- ccb: sin renderer ... -->`; un tipo no registrado es un error de validación.

### Marcado y CSS

- Estructura:
  - `.ccb-document`
    - `section.ccb-section` (o tag configurado) → `.ccb-section__inner`
      - `.ccb-row` (con `.ccb-row--stack` si apila en móvil)
        - `.ccb-column` con `style="flex: span 1 0"`, `data-ccb-id`, `data-ccb-span`
          - `.ccb-block.ccb-block--<tipo>` con `data-ccb-id`, `data-ccb-type`
- Estilos de instancia en `style` inline (sección: `max-width`, padding, background, color; fila: `gap`, alineación, padding, background; columna: `flex`, alineación vertical, padding).
- **CSS base propio** (`BASE_CSS`) con prefijo `ccb-`, variables `--ccb-*` (colores, fuentes, radio, ancho de contenido, gap) y reglas responsive (`max-width: 767px` apila filas `--stack`).
- Sin frameworks CSS ni resets globales: solo selectores `.ccb-*` y `:where(.ccb-document)` para minimizar especificidad y colisiones.
- Tema: `StandaloneHtmlOptions.theme` añade variables CSS en `:where(.ccb-document)` (claves `--*`, valores sin `;{}<>`).
- No se usa `!important` salvo en la regla de apilado móvil (`flex: 0 0 100%`), para vencer al `style` inline de la columna.

### Seguridad: el núcleo no implementa un sanitizador

`HtmlExportOptions` incluye un **puerto**:

```ts
sanitizeHtml?: (html: string) => string;
```

Reglas:

| Contenido | Con `sanitizeHtml` | Sin `sanitizeHtml` |
| --- | --- | --- |
| `text.props.html` | Se pasa por el saneador | Se **escapa** como texto (`escapeHtml`) |
| `html.props.html` | Se pasa por el saneador | Se **omite** con comentario salvo `allowRawHtml: true` |
| Resto de bloques | Se genera desde props tipadas, escapando texto/atributos | Igual |
| URLs (`href`, `src`) | Filtro `sanitizeUrl` | Filtro `sanitizeUrl` |

- `allowRawHtml: true` es una escotilla **explícita e insegura** para contenido de confianza. Para el bloque `html` tiene prioridad sobre `sanitizeHtml`. Debe documentarse siempre.
- En **F3**, el paquete React pasará **DOMPurify** como `sanitizeHtml` por defecto en navegador.
- En Node, quien exporte HTML con formato debe inyectar un saneador (p. ej. DOMPurify con jsdom) o usar `allowRawHtml` solo con contenido propio.
- Se evita un sanitizador casero basado en regex: es una fuente clásica de bypass. El núcleo no intenta sanitizar; delega en una librería madura vía puerto.

### Saneado de URLs (`sanitizeUrl`)

- Esquemas permitidos: `http:`, `https:`, `mailto:`, `tel:` y URLs relativas (`/x`, `./x`, `#x`, `//host/x`).
- `data:` solo si `allowDataImage: true` y coincide con `data:image/(png|jpe?g|gif|webp);base64,...`. Se rechaza `svg+xml` y cualquier `data:text/html`.
- Detección robusta:
  - decodifica entidades HTML (numéricas y básicas, con o sin `;`);
  - elimina controles y espacios antes de detectar el esquema;
  - compara en minúsculas.
  - Así se bloquean `javascript:`, `JaVaScRiPt:`, `java\tscript:`, `&#106;avascript:`, `javascript&colon;`, etc.
- Si la URL no es válida, el elemento se renderiza sin `href`/`src` (botón como `<span>`, imagen sin `src` válido omitida, enlace de imagen sin `<a>`).

### Escape

- `escapeHtml` para contenido y atributos: `& < > " '`.
- Todos los textos de props (`heading.text`, `button.label`, `image.alt`, `caption`, `title`) y atributos se escapan.
- Los valores de `style` construidos por el núcleo provienen de settings validados por Zod (colores con regex, números, enums) y se escapan como atributo; no se concatenan strings arbitrarios.

### Renderers personalizados

- `options.renderers` añade o sobrescribe renderers por tipo (`BlockHtmlRenderer = (block, context) => string`).
- El contexto expone `sanitizeRichText`, `sanitizeHtml?` y `allowRawHtml` para que los renderers custom respeten la misma política.
- Los bloques custom requieren estar en `options.registry` para pasar la validación previa.

## Alternativas consideradas

- **Incluir DOMPurify/jsdom en `core`**: descartado por peso y acoplamiento al DOM; el core debe servir en Node sin JSDOM.
- **Sanitizador propio con regex**: descartado por inseguro.
- **Guardar HTML ya saneado en el documento**: descartado; la fuente de verdad debe ser estable y el saneado depende del contexto de salida (F6 podría cambiar whitelist). Se sanea en la frontera.
- **Confiar en el HTML almacenado** (como hacen muchos editores): descartado; si el JSON viene de un CMS comprometido o de un usuario, sería XSS.
- **Usar el CSS de la referencia**: descartado por clean-room y por acoplamiento.

## Consecuencias

- **Positivas:** export determinista y portable; sin dependencias de runtime extra; superficie de ataque reducida por defecto; tests de URLs y saneado desde F1; base clara para DOMPurify en React.
- **Negativas / a vigilar:**
  - En Node y sin saneador, el texto enriquecido se exporta escapado (se ven las etiquetas). Es intencional y está documentado; las apps reales deben pasar DOMPurify.
  - `allowRawHtml` puede usarse mal; la guía de integración debe advertirlo con claridad.
  - El bloque `html` sin saneador desaparece del export (con comentario), lo que puede sorprender; se documenta en la guía de usuario.
  - El CSS base no es un framework de utilidades; los consumidores que quieran Bootstrap/Tailwind podrán añadir clases vía `className` o sobrescribir `ccb-*`.
  - El fontSize/clamp del CSS base fija una estética inicial; el tema permite ajustar colores/fuentes pero no todos los tamaños. Se ampliará en F4/F5.
- **Revisión:** F3 (integración DOMPurify) y F6 (HTML rico y pegado).
