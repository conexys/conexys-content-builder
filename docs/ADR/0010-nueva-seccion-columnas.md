# ADR-0010 — Crear secciones nuevas con número de columnas

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Ditto (técnica), Braulio (petición de producto)

## Contexto

Braulio probó F6 y detectó que no había forma de **crear una sección nueva** desde la interfaz; solo se podían añadir bloques a las secciones existentes. Pidió poder crear secciones eligiendo **cuántas columnas** tendrá la nueva sección.

El motor ya disponía de `section/insert`, `createSection`, `createRow` y `createColumn`, y la rejilla de 12 columnas. Faltaba la acción de UI y el reparto de anchos.

## Decisión

### 1. Acción y diálogo

- Botón **`＋ Sección`** junto a `＋ Bloque` arriba a la izquierda (wrapper `.ccb-add-actions`), visible solo en modo edición.
- Abre un `Modal` reutilizable titulado **«Nueva sección»**:
  - selector **«Número de columnas»** con valores **1–12** (por defecto 2);
  - nota que indica si se insertará **después de la sección seleccionada** o **al final del documento**;
  - botones **Cancelar** y **Crear sección**;
  - `Escape`, botón × y clic en el fondo cierran sin insertar.
- Si `section/insert` devuelve `CommandError` (p. ej. límite de 1000 secciones), el mensaje se muestra dentro del diálogo y no se cierra.

### 2. Reparto de columnas

Nuevo helper puro `equalColumnSpans(count)` en `packages/react/src/helpers.ts`:

- valida entero 1–12 (`RangeError` fuera de rango);
- `base = floor(12 / count)`, `resto = 12 % count`; las primeras `resto` columnas reciben +1;
- ejemplos: 1→[12], 2→[6,6], 3→[4,4,4], 5→[3,3,2,2,2], 5→[2,2,2,2,2,2], 12→[1×12];
- la suma es siempre 12 y cada columna ≥ 1.

### 3. Inserción y selección

- La sección se construye con `createSection`/`createRow`/`createColumn`, usando `editor.createId()` para todos los IDs (respeta el `idFactory` del `Editor`).
- Se inserta con **un único comando `section/insert`**:
  - si hay una sección en la selección actual (`selectionInfo.sectionId`, sea bloque, columna, fila o sección), en el índice inmediatamente posterior;
  - si no hay selección, al final del documento.
- La sección nueva queda **vacía** (una fila con las columnas elegidas sin bloques) y se **selecciona** tras insertar; el usuario añade bloques con `＋ Bloque` o arrastrando.
- Un solo paso de historial: deshacer elimina la sección completa.
- No se copian ajustes (fondo/padding) de la sección origen; se usan los valores por defecto del documento para evitar efectos inesperados.

### 4. CSS y demo

- `.ccb-add-actions` agrupa los dos botones; `.ccb-section-modal`, `.ccb-section-actions` y `.ccb-settings-apply--primary` estilizan el diálogo y la acción principal.
- La demo añade el botón en el overlay y un e2e de creación con 3 columnas.

### 5. Pruebas

- `helpers.test.ts` (10 tests): `equalColumnSpans` para 1–12, suma 12, resto y errores de rango/no entero.
- `sections.test.tsx` (4 tests): creación de 3 columnas después de la sección seleccionada y selección de la nueva; creación al final sin selección con 2 columnas y undo; inserción entre secciones con 5 columnas; cierre con Escape sin cambios.
- E2E (6.o test): abre «Nueva sección», elige 3 columnas, crea y comprueba 3 columnas con `data-ccb-span="4"` y la sección seleccionada.
- Totales: **243 tests** (24 schema + 84 core + 44 dom + 91 react) y **6 e2e**; cobertura react 89,13 % statements / 81,86 % ramas / 95,12 % funciones / 93,04 % líneas. `pnpm check`, `pnpm test:coverage` y `pnpm e2e` en verde.

### 6. Documentación

- `docs/pruebas/06-nueva-seccion.md` con checklist manual y e2e.
- Actualización de `docs/README.md`, `ROADMAP.md`, `CHECKLIST.md`, `PARITY.md`, `ARCHITECTURE.md`, `tecnica/react.md`, `tecnica/calidad.md`, `usuario/guia-usuario.md`, `pruebas/00-pruebas-locales.md`, README de la demo y `README.md`.

## Alternativas consideradas

1. **Solo presets 1/2/3/4 columnas**: más simple, pero Braulio pidió elegir cuántas; 1–12 cubre cualquier caso de la rejilla sin otro modelo.
2. **Insertar siempre al final**: predecible pero incómodo si estás editando una sección intermedia; insertar después de la sección seleccionada respeta el contexto.
3. **Nuevo comando de dominio `section/create`**: el comando `section/insert` ya valida, aplica límites e historial; construir la sección en la capa React evita ampliar la API del motor sin necesidad.
4. **Copiar los ajustes de la sección seleccionada**: podría ser útil, pero sorprende si la sección origen tiene fondo/padding específicos; se deja para una futura acción de duplicar sección.
5. **Seleccionar la primera columna en vez de la sección**: ambas permiten añadir bloques con `＋ Bloque`; seleccionar la sección hace visible la inserción y su toolbar.
6. **Permitir columnas anidadas o filas múltiples desde el diálogo**: fuera de alcance; el usuario puede añadir filas/columnas después con la API o futuras acciones de UI.

## Consecuencias

- **Positivas:** ya se pueden crear secciones desde la UI; número de columnas flexible 1–12 con anchos equilibrados; una sola operación de historial; diálogo reutilizable y accesible por teclado básico; tests unitarios y e2e.
- **Límites:** cada sección nueva tiene una sola fila y columnas vacías; no se elige aún distribución manual (se ajusta con el resizer); no hay botón para añadir filas/columnas sueltas; el máximo de 1000 secciones lo impone el núcleo; el modal no atrapa el foco (F7).
- **Revisión:** F7 (plantillas, RTL, atajos completos, accesibilidad) y F8 (npm/CI).
