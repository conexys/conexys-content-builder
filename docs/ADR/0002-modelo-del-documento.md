# ADR-0002 — Modelo del documento

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Braulio (producto), Ditto (técnica)

## Contexto

Necesitamos un modelo de contenido que:

- Permita el layout editorial de la referencia (filas, columnas, bloques) sin caer en anidamiento arbitrario.
- Sea **canónico** y serializable a JSON, validable y versionable.
- Soporte edición inmutable, historial, drag & drop y claves estables para el DOM/React.
- Sea extensible a bloques personalizados.

## Decisión

### Árbol y campos

```json
{
  "version": 1,
  "id": "doc",
  "meta": { "title": "Mi página", "language": "es" },
  "sections": [
    {
      "id": "s1",
      "settings": { "maxWidth": 960, "padding": { "top": 48 }, "background": "#ffffff" },
      "rows": [
        {
          "id": "r1",
          "settings": { "gap": 24, "stackOnMobile": true },
          "columns": [
            {
              "id": "c1",
              "span": 7,
              "settings": { "verticalAlign": "center" },
              "blocks": [
                { "id": "b1", "type": "heading", "props": { "text": "Hola", "level": 1 } }
              ]
            },
            {
              "id": "c2",
              "span": 5,
              "blocks": [{ "id": "b2", "type": "image", "props": { "src": "/foto.jpg" } }]
            }
          ]
        }
      ]
    }
  ]
}
```

| Nivel | Campos | Ajustes |
| --- | --- | --- |
| **Document** | `version`, `id`, `sections`, `meta?` (`title`, `language`, `createdAt`, `updatedAt`, `custom`) | — |
| **Section** | `id`, `rows[]`, `settings?` | `label`, `tag` (section/article/aside/header/footer/main/div), `maxWidth`, `padding`, `background`, `textColor`, `className` |
| **Row** | `id`, `columns[]` (1..12), `settings?` | `gap`, `alignItems`, `justifyContent`, `stackOnMobile`, `padding`, `background`, `className` |
| **Column** | `id`, `span` (1..12), `blocks[]`, `settings?` | `padding`, `verticalAlign`, `className` |
| **Block** | `id`, `type`, `props`, `meta?` | `meta.label` |

- **Rejilla de 12**: `span` es entero 1..12; la suma por fila no puede superar 12. Se permite suma < 12 (columna incompleta) en lugar de forzar exactamente 12; el renderer reparte el espacio con `flex-grow` proporcional.
- **IDs**: strings `[A-Za-z0-9_-]{1,128}`, únicos en todo el documento (incluido el `id` del documento). El motor los genera (`crypto.randomUUID`, con factory inyectable para tests).
- **Bloques**: `type` en minúsculas/números/guiones (`^[a-z][a-z0-9-]*$`). `props` es un objeto validado por el esquema del tipo en el **registro**; `BlockRegistry` desacopla los tipos incorporados de los bloques de consumidor.
- **Objetos estrictos** (`z.strictObject`): las claves desconocidas fallan. Un cambio incompatible exige subir versión y migrar, en lugar de arrastrar datos huérfanos.
- **Límites duros**: 1000 secciones, 200 filas por sección, 12 columnas por fila, 500 bloques por columna; longitudes máximas en textos y URLs.
- **Extensiones**: `meta.custom` para datos de integración (CMS/tags) y `meta.label` en nodos/columnas/bloques.
- **Color y clases**: los colores admiten hex/rgb/rgba/hsl/hsla o nombre CSS; no se aceptan `url(...)` ni `;`/llaves. Las clases se validan con una regex de tokens.

### Bloques incorporados en F1

7 tipos para validar la arquitectura y permitir un v0.1 funcional:

| Tipo | Props (Zod) | Defaults |
| --- | --- | --- |
| `text` | `html` | `{ html: '' }` |
| `heading` | `text`, `level` 1..6, `align` (left/center/right) | `{ text: 'Título', level: 2, align: 'left' }` |
| `image` | `src`, `alt?`, `caption?`, `href?`, `align?` | `{ src: '', alt: '', align: 'center' }` |
| `button` | `label`, `href`, `variant` (primary/secondary/outline), `align?`, `newTab?` | `{ label: 'Botón', href: '#', variant: 'primary', align: 'left' }` |
| `divider` | `style` (solid/dashed/dotted), `color?` | `{ style: 'solid' }` |
| `spacer` | `height` 0..500 | `{ height: 32 }` |
| `html` | `html` | `{ html: '' }` |

El resto de bloques (lista, vídeo, formulario, tabla, acordeón, tabs, etc.) se añadirá en F5 sin cambiar el modelo.

### Versión y migraciones

- `version` empieza en **1**.
- `migrateDocument` aplica migraciones secuenciales (`documentMigrations[n]` transforma n → n+1).
- Si la versión es futura o falta la migración necesaria, se lanza `DocumentVersionError`.
- `parseDocument` / `safeParseDocument` migran y validan.
- `validateDocument` no migra: valida contra el esquema actual.

### Tipo de raw document

`parseDocument(input: unknown)` acepta `unknown` y devuelve `Document` (Zod inferido). `Document` es un tipo plano de TypeScript, sin clases, apto para JSON.

## Alternativas consideradas

1. **HTML como fuente de verdad** (como la referencia): se rechaza. El HTML es difícil de validar, migrar y manipular con seguridad; el JSON es el canónico y el HTML un producto de exportación. Se valorará un importador HTML básico en F2+ si producto lo necesita.
2. **Árbol libre anidado / contenedores arbitrarios**: se rechaza en v1 para mantener la "claridad sobre el caos" y la previsibilidad. Los grids controlados llegarán como bloque de F5 con reglas propias.
3. **Mapa plano de nodos con punteros**: útil para edición colaborativa o documentos enormes, pero complica factories, serialización y DX. Se puede revisitar si la medición de rendimiento lo exige.
4. **Columnas en porcentaje flotante (25 %, 50 %…)**: más directo visualmente, pero introduce sumas flotantes y redondeos. La rejilla de 12 enteros es predecible; el renderer la traduce a `flex` proporcional.
5. **Esquema abierto (passthrough)**: evita errores inmediatos pero propaga typos y datos inválidos. Se elige strict + migraciones.
6. **Defaults aplicados en validación**: se prefiere `defaultProps` en las factories. Zod valida lo que hay; no rellena huecos sorpresa en comandos.

## Consecuencias

- **Positivas:** estructura clara, validación fuerte, base sólida para drag & drop, comandos e historial, export determinista.
- **Negativas / a vigilar:**
  - Cualquier cambio de forma de settings/props requiere versión + migración (proceso que aún no se ha ejercitado: primera vez en F5 probablemente).
  - `strictObject` en settings puede resultar rígido para consumidores; podrán usar `className` o esperar a que se añada la propiedad con migración.
  - `html` en el bloque `text` es un string; su seguridad depende del saneado en la frontera (ver ADR-0004).
  - La suma de spans < 12 puede confundir en el editor: la UI de F4 debería mostrar la rejilla y facilitar completar el 12.
- **Revisión:** F4 (UX de columnas) y F5 (bloques nuevos).
