# Arquitectura — @conexys/content-builder

_Última actualización: 29-12-2026 (tras F1)_

## Principios

1. **Clean-room.** La referencia es un editor comercial de terceros (identidad solo en memoria interna); es referencia funcional, nunca fuente. La carpeta `ref/` está ignorada por git; nada de su código, CSS, iconos o assets entra en el repo.
2. **El documento JSON es la fuente de verdad.** El DOM es una representación; los comandos producen documentos nuevos.
3. **`core` puro.** `schema` y `core` no dependen del DOM ni de React. Se pueden usar en Node, tests, workers o en el navegador.
4. **Inmutable por defecto.** Los comandos no mutan el documento de entrada; comparten estructura cuando no hay cambios y recrean solo las ramas afectadas.
5. **Validación en las fronteras.** Zod valida el documento completo en `document/replace`, la carga (`parseDocument`) y el export; los comandos validan los nodos que insertan y las invariantes que pueden romper.
6. **Seguro por defecto.** El HTML de texto se escapa si no hay saneador; el HTML libre se omite si no hay `sanitizeHtml` o `allowRawHtml`; las URLs pasan un filtro de esquemas.
7. **Dependencias mínimas.** Solo `zod` como dependencia de runtime en `schema`. React será `peerDependency` en F3.

## Capas y paquetes

```mermaid
flowchart TD
  schema["packages/schema<br/>Zod · tipos · registro de bloques · migraciones"]
  core["packages/core<br/>factories · comandos · Editor · export HTML"]
  react["packages/react (F3)<br/>&lt;ContentBuilder /&gt; · hooks · DOMPurify"]
  demo["apps/demo (F2+)<br/>Vite · Playwright"]
  schema --> core --> react --> demo
  schema -. "tipos y validación" .-> react
```

| Paquete | Nombre npm | Visibilidad | Responsabilidad |
| --- | --- | --- | --- |
| `dev/packages/schema` | `@conexys/content-builder-schema` | privado | Modelo de documento, esquemas Zod, registro de bloques, migraciones |
| `dev/packages/core` | `@conexys/content-builder-core` | privado | Factories, comandos, `Editor`, historial, export HTML |
| `dev/packages/react` | `@conexys/content-builder` | público (F8) | Componente React, hooks, estilos, bloques custom React |
| `dev/apps/demo` | — | privado | Playground Vite + e2e Playwright |

> **Nota F1/F8:** los paquetes privados exponen `exports` hacia `src/index.ts` para que typecheck, tests y bundlers funcionen sin build previo. En F8 se cambiará a `dist/` y el paquete público empaquetará `core` y `schema`. Ver [ADR-0001](ADR/0001-estructura-monorepo-y-stack.md).

## Flujo de datos

```mermaid
flowchart LR
  JSON["Documento JSON<br/>(validado)"] --> Editor
  Cmd["Comando"] --> Editor
  Editor -->|applyCommand puro| Next["Documento nuevo<br/>(inmutable)"]
  Next --> Hist["Historial<br/>snapshot anterior/siguiente"]
  Next --> Snap["getSnapshot()<br/>document · canUndo · canRedo · revision"]
  Snap --> UI["Adaptador UI<br/>vanilla (F2) / React (F3)"]
  Next --> Export["renderDocumentToHtml / Standalone"]
  Export --> Sanit["Puerto sanitizeHtml<br/>(DOMPurify en React)"]
  Sanit --> HTML["HTML exportado"]
```

1. El consumidor crea o carga un documento (`parseDocument` migra y valida).
2. `Editor` lo mantiene en memoria con historial acotado.
3. Cada `dispatch(command)` ejecuta un comando puro: valida lo necesario, devuelve un documento nuevo o lanza `CommandError`.
4. Los suscriptores reciben un evento con el snapshot nuevo; `getSnapshot()` mantiene la misma referencia entre cambios.
5. Al exportar, se valida el documento y se recorren secciones/filas/columnas/bloques generando HTML con clases `ccb-*` y CSS propio.

## Modelo del documento

```text
Document (version, id, sections[], meta?)
└── Section (id, rows[], settings?)            tag, maxWidth, padding, background, textColor, className
    └── Row (id, columns[], settings?)         gap, alignItems, justifyContent, stackOnMobile, padding, background, className
        └── Column (id, span 1..12, blocks[], settings?)   padding, verticalAlign, className
            └── Block (id, type, props, meta?)  props validados por el registro
```

Detalle completo en [docs/tecnica/schema.md](tecnica/schema.md) y [ADR-0002](ADR/0002-modelo-del-documento.md). Invariantes destacadas:

- IDs únicos en todo el documento y con formato seguro (`[A-Za-z0-9_-]{1,128}`).
- Como máximo 12 columnas por fila y suma de `span` ≤ 12.
- Toda fila tiene al menos una columna; no se puede borrar la última columna con `column/remove` (se borra la fila).
- Límites: 1000 secciones, 200 filas por sección, 500 bloques por columna.

## Motor de edición

- **Comandos puros** (`applyCommand(document, command, { registry })`) para todo el árbol; ver [docs/tecnica/core.md](tecnica/core.md) y [ADR-0003](ADR/0003-comandos-e-historial.md).
- **`Editor`** aporta estado, historial (límite 100 por defecto), eventos y atajos (`insertBlock`, `createBlock`, `replaceDocument`). No incluye selección ni UI: se añadirá en F2–F4.
- **Historial por snapshots**: sencillo y fiable. Si el rendimiento en documentos grandes lo exige, se valorará parche inverso o parches estructurales.
- **Comandos serializables** (objetos planos): base para plugins, teletipo/telemetría o colaboración futura.

## Export HTML y seguridad

- `renderDocumentToHtml(document, options)` → fragmento `<div class="ccb-document">…</div>`.
- `renderDocumentToStandaloneHtml(document, options)` → documento completo con `BASE_CSS` y tema.
- Clases propias `ccb-*`; estilos de instancia en atributos `style`; tema mediante variables CSS (`--ccb-color-accent`, etc.).
- **Puerto de saneamiento**: el núcleo no implementa un sanitizador de HTML. Si el consumidor pasa `sanitizeHtml`, se usa para el HTML de bloques de texto y de bloques `html`. Sin saneador:
  - el texto se escapa (`escapeHtml`);
  - el bloque `html` se omite con un comentario.
  - `allowRawHtml: true` es la escotilla explícita e insegura.
- **URLs**: `sanitizeUrl` admite http(s), `mailto:`, `tel:` y rutas relativas; `data:image/(png|jpeg|gif|webp);base64` solo para `src` de imagen. Detecta esquemas ofuscados con mayúsculas, controles o entidades HTML.
- En F3, el paquete React conectará **DOMPurify** como `sanitizeHtml` por defecto. Ver [ADR-0004](ADR/0004-export-html-y-sanitizacion.md).

## Empaquetado y publicación (previsto F8)

- `tsup` con ESM, `.d.ts` y sourcemaps.
- Un único paquete público **`@conexys/content-builder`** con `react >= 19` y `react-dom >= 19` como peers. `core`/`schema` se empaquetarán dentro o se expondrán como subpaths estables.
- Demo Vite + Playwright en `apps/demo`; CI en GitHub Actions con `pnpm check`; changesets; publish con provenance y **OK explícito de Braulio**.
- Presupuesto de bundle pendiente de definir en F8; punto de partida: el paquete no debe arrastrar jQuery ni librerías de UI pesadas.

## Límites conocidos de F1

- No hay renderizador ni UI todavía (F2/F3).
- No hay selección, drag & drop ni edición inline (F4).
- El historial guarda snapshots completos; aceptable para tamaños de página normales, a revisar con medición.
- `block/duplicate` exige `newId` en el comando (el editor aún no tiene atajo de duplicar).
- Los bloques incorporados son 7; la biblioteca completa llega en F5.
- Las exportaciones de `schema` y `core` apuntan a `src/` mientras son privados; no consumir desde npm todavía.

## Decisiones registradas

- [ADR-0001 — Estructura del monorepo y stack](ADR/0001-estructura-monorepo-y-stack.md)
- [ADR-0002 — Modelo del documento](ADR/0002-modelo-del-documento.md)
- [ADR-0003 — Comandos e historial](ADR/0003-comandos-e-historial.md)
- [ADR-0004 — Export HTML y sanitización](ADR/0004-export-html-y-sanitizacion.md)
