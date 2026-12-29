# Pruebas locales — base F0/F1 (y estado actual del monorepo)

_Última actualización: 29-12-2026_

Instrucciones para que Braulio (o cualquier desarrollador) reproduzca el estado verde y pruebe el motor y el export a mano.

> **F2–F7-C añadidas:** el `pnpm check` actual ejecuta también los tests de `dom` (48) y `react` (127) y el build de la demo React; el e2e se ejecuta aparte con `pnpm e2e` (Playwright/Chromium, 9 tests, uno con auditoría axe). La demo actual (F7-C) se prueba con [09-f7c-demo.md](09-f7c-demo.md); [08-f7b-demo.md](08-f7b-demo.md), [07-f7a-demo.md](07-f7a-demo.md), [05-f6-demo.md](05-f6-demo.md) y [06-nueva-seccion.md](06-nueva-seccion.md) conservan checklists anteriores; [04-f5-demo.md](04-f5-demo.md), [03-f4-demo.md](03-f4-demo.md), [02-f3-demo.md](02-f3-demo.md) y [01-f2-demo.md](01-f2-demo.md) conservan checklists anteriores. Este documento mantiene el detalle de la base F0/F1 y los recuentos actualizados del monorepo.

## 1. Requisitos

- Node.js ≥ 20 (probado: v24.22.0).
- pnpm 10 (probado: 10.33.0).
- Directorio del repo: `/home/brauliorg/conexys-content-builder`.

```bash
cd /home/brauliorg/conexys-content-builder/dev
python3 --version >/dev/null 2>&1 || true   # solo para el servidor local del ejemplo
```

## 2. Instalación

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm install
```

**Qué esperar:** instalación sin errores. Es normal ver un aviso de pnpm sobre scripts de build ignorados (`esbuild`); si `pnpm check` pasa, no afecta. Si esbuild fallara, ejecuta `pnpm approve-builds` y aprueba `esbuild`, o consulta la sección de problemas.

## 3. Comprobación completa (una línea)

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm check
```

`check` ejecuta en orden: `typecheck` → `lint` → `test` → `build`.

**Resultado esperado (29-12-2026):**

| Paso | Esperado |
| --- | --- |
| `typecheck` | `schema`, `core`, `dom`, `react` y `demo`: `Done` |
| `lint` | termina sin errores ni warnings (`eslint .` sin salida) |
| `test` | schema: **26**; core: **88**; dom: **48**; react: **127**; total **289** |
| `build` | `schema`, `core`, `dom` y `react`: `Build success` (ESM + DTS); `demo`: `vite build` correcto |
| código de salida | `0` |

Puedes comprobar el código con:

```bash
echo $?   # debe imprimir 0 justo después de pnpm check
```

## 4. Pruebas por paquete o por archivo

```bash
# Solo schema
pnpm --filter @conexys/content-builder-schema test

# Solo core
pnpm --filter @conexys/content-builder-core test

# Solo dom (F2, jsdom)
pnpm --filter @conexys/content-builder-dom test

# Solo react (F3, jsdom)
pnpm --filter @conexys/content-builder test

# Un archivo concreto (ejemplos)
pnpm --filter @conexys/content-builder-core exec vitest run test/commands.test.ts
pnpm --filter @conexys/content-builder-core exec vitest run test/editor.test.ts
pnpm --filter @conexys/content-builder-core exec vitest run test/html-export.test.ts
pnpm --filter @conexys/content-builder-core exec vitest run test/escape.test.ts
pnpm --filter @conexys/content-builder-core exec vitest run test/factories.test.ts
```

**Esperado por archivo (core):** editor 12, html-export 11, commands 24, escape 5, factories 19 (total 71). **Schema:** 21. **Dom:** `dom-editor.test.ts` 42. **React:** `content-builder.test.tsx` 12, `custom-blocks.test.tsx` 8, `hooks.test.tsx` 3, `helpers.test.ts` 8, `drop.test.tsx` 9, `editor-ui.test.tsx` 14, `settings-panel.test.tsx` 3 (total 57).

## 5. Cobertura

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm test:coverage
```

**Umbrales que deben pasar:** 85 % statements/funciones/líneas y 80 % ramas en `schema`, `core`, `dom` y `react`.

**Medición de referencia (29-12-2026):**

| Paquete | Statements | Ramas | Funciones | Líneas |
| --- | --- | --- | --- | --- |
| schema | 97,32 % | 91,66 % | 100 % | 98,13 % |
| core | 96,80 % | 94,06 % | 97,74 % | 97,89 % |
| dom | 91,94 % | 83,76 % | 98,14 % | 96,68 % |
| react | 88,24 % | 81,12 % | 94,59 % | 92,71 % |

Se genera un informe HTML en `packages/<paquete>/coverage/index.html` (ignorado por git). Puedes abrirlo en el navegador para ver líneas sin cubrir.

Notas honestas:
- `src/index.ts` aparece al 0 % porque solo re-exporta.
- La migración exitosa de versión no se ejecuta aún porque no hay migraciones reales (los tests cubren versión futura y ausencia de migración).
- El fallback de `createId` sin `crypto.randomUUID` no se ejecuta en Node 24.

## 6. Build

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm build
```

**Esperado:**

- `packages/schema/dist/index.js` (~12,6 KB) + `index.js.map` + `index.d.ts` (~21 KB).
- `packages/core/dist/index.js` (~47,8 KB) + `index.js.map` + `index.d.ts` (~14,7 KB).
- `packages/dom/dist/index.js` (~23,4 KB) + `index.js.map` + `index.d.ts` (~8,7 KB).
- `packages/react/dist/index.js` (~61,6 KB) + `index.js.map` + `index.d.ts` (~24,2 KB).
- `apps/demo/dist/` con `index.html` y assets (Vite + React + dnd-kit: ~4,0 KB CSS y ~461 KB JS antes de gzip, ~142 KB gzip).
- `Build success` en ESM y DTS para los cuatro paquetes; `vite build` correcto para la demo.

Los tamaños son orientativos; pueden variar unas décimas al cambiar el código. No son aún el tamaño del paquete público (F8).

## 7. Generar y probar el ejemplo HTML

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm ejemplo
```

**Esperado:** `Ejemplos generados en /home/brauliorg/conexys-content-builder/docs/ejemplos` y dos archivos actualizados:

- `docs/ejemplos/documento-ejemplo.json`
- `docs/ejemplos/export-ejemplo.html`

### Abrir el ejemplo

Opción A (archivo local):

```bash
xdg-open /home/brauliorg/conexys-content-builder/docs/ejemplos/export-ejemplo.html
```

Opción B (servidor local):

```bash
cd /home/brauliorg/conexys-content-builder/docs/ejemplos
python3 -m http.server 4173
# abrir http://localhost:4173/export-ejemplo.html
```

### Checklist visual del ejemplo

- [ ] La página tiene fondo blanco y tipografía de sistema; el botón «Empezar ahora» es **verde azulado** (tema `#0f766e`).
- [ ] Se ven dos secciones: hero (fondo gris claro) y características (dos columnas en escritorio).
- [ ] En escritorio, «Motor TypeScript» y «Export seguro» están **lado a lado**; al estrechar la ventana por debajo de ~768 px se **apilan**.
- [ ] Se ve la imagen de ejemplo (`placehold.co`) con pie de foto; si no hay red, aparece el texto alternativo o el hueco (el HTML sigue siendo válido).
- [ ] Hay un separador discontinuo y un pequeño espacio vertical.
- [ ] El bloque HTML muestra un recuadro verde claro con borde izquierdo.
- [ ] La lista de tres elementos se ve correctamente.
- [ ] La consola del navegador no muestra errores de la página (la petición de `placehold.co` puede fallar sin red).

También puedes abrir `http://localhost:4173/export-ejemplo.html` en las DevTools en modo móvil (por ejemplo 390 px de ancho) para ver el apilado.

### Qué revisar en el HTML fuente

```bash
grep -c 'class="ccb-section' /home/brauliorg/conexys-content-builder/docs/ejemplos/export-ejemplo.html   # 2
grep -o 'data-ccb-type="[a-z]*"' /home/brauliorg/conexys-content-builder/docs/ejemplos/export-ejemplo.html | sort -u
```

Debe aparecer `<style data-ccb="base">`, `<style data-ccb="theme">`, clases `ccb-*` y `data-ccb-id` en secciones, filas, columnas y bloques.

## 8. Probar el JSON del ejemplo

Abre `docs/ejemplos/documento-ejemplo.json` y revisa a ojo:

- `version: 1`, `id`, `meta.title`, `sections`.
- Cada sección con `rows`, cada fila con `columns` y `span`, cada bloque con `id`, `type`, `props`.

Para validarlo con código, crea un test temporal dentro del paquete `core` y bórralo al terminar:

```bash
cd /home/brauliorg/conexys-content-builder/dev
cat > packages/core/test/ejemplo.tmp.test.ts <<'EOF'
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseDocument } from '@conexys/content-builder-schema';

it('el JSON de ejemplo es válido', () => {
  const raw = JSON.parse(
    readFileSync(
      '/home/brauliorg/conexys-content-builder/docs/ejemplos/documento-ejemplo.json',
      'utf8',
    ),
  );
  const doc = parseDocument(raw);
  expect(doc.version).toBe(1);
  expect(doc.sections.length).toBe(2);
});
EOF
pnpm --filter @conexys/content-builder-core exec vitest run test/ejemplo.tmp.test.ts
rm packages/core/test/ejemplo.tmp.test.ts
```

El test debe pasar y el archivo temporal desaparecer. No dejes archivos `*.tmp.test.ts` en el repo.

## 9. Pruebas manuales de comandos (opcional, sin UI)

Puedes probar la API con un test temporal o con un script. Ejemplo mínimo con Vitest temporal en `packages/core/test/manual.tmp.test.ts`:

```ts
import { expect, it } from 'vitest';
import { CommandError, Editor } from '../src/index.js';
import { sampleDocument } from './helpers.js';

it('prueba manual: mover bloque y deshacer', () => {
  const editor = new Editor(sampleDocument());
  const before = editor.document;
  editor.dispatch({ type: 'block/move', blockId: 'b1', toColumnId: 'c2', toIndex: 0 });
  expect(editor.document.sections[0]!.rows[0]!.columns[1]!.blocks[0]!.id).toBe('b1');
  editor.undo();
  expect(editor.document).toEqual(before);
  expect(() => editor.dispatch({ type: 'column/remove', columnId: 'c3' })).toThrow(CommandError);
});
```

Ejecuta con:

```bash
pnpm --filter @conexys/content-builder-core exec vitest run test/manual.tmp.test.ts
```

Borra el archivo después (`rm packages/core/test/manual.tmp.test.ts`). Los tests permanentes están en `packages/core/test/`.

## 10. Checklist de aceptación de F1

- [ ] `pnpm check` termina con código 0.
- [ ] 21 tests de schema + 69 de core pasan.
- [ ] Cobertura por encima de umbrales.
- [ ] Build genera JS + d.ts de schema y core.
- [ ] `pnpm ejemplo` genera los dos archivos sin errores.
- [ ] El ejemplo HTML se ve correctamente en escritorio y móvil.
- [ ] En el ejemplo, el botón es verde azulado (tema aplicado).
- [ ] El HTML no contiene `javascript:` ni etiquetas `<script>` del bloque de texto.
- [ ] `git status` no muestra `ref/`, `dist/`, `coverage/`, `node_modules/` ni `.tmp/` como archivos versionados (deben estar ignorados).

## 11. Comprobación clean-room

```bash
cd /home/brauliorg/conexys-content-builder
git ls-files | grep -E '(^|/)ref/' || echo "OK: ref/ no está versionado"
git ls-files | grep -Ei '\.min\.(js|css)$' || echo "OK: sin bundles minificados de terceros"
```

Debe imprimir los mensajes `OK`.

## 12. Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `pnpm` no encontrado | No está en el PATH | Usa la ruta de tu instalación o `corepack enable` |
| Error de `esbuild` al ejecutar tests/build | scripts de build bloqueados por pnpm | `cd dev && pnpm approve-builds` y aprueba `esbuild`; si no, reinstala con `pnpm install` |
| `Cannot find module 'zod'` en tests de core | Falta devDependency zod en core | Ya está declarada; ejecuta `pnpm install` en `dev/` |
| Fallan tests con «documento inválido» | Se modificó un fixture o el esquema | Revisa el mensaje de Zod; ejecuta el test concreto |
| El ejemplo HTML no muestra la imagen | `placehold.co` requiere red | No es un fallo del motor; sustituye la URL o ignora |
| `pnpm lint` revisa `.tmp/` | Configuración antigua de ESLint | Ya está ignorado en `dev/eslint.config.js`; no borres esa entrada |
| Quiero ver el detalle de un fallo | — | Ejecuta el test concreto con `exec vitest run <archivo>` o abre el informe de cobertura |

## 13. Qué todavía no se puede probar

- Render DOM, React, UX F4, biblioteca F5 y texto rico/assets F6 ya están disponibles: usa [05-f6-demo.md](05-f6-demo.md) o [03-f4-demo.md](03-f4-demo.md) para la demo actual y `pnpm e2e`; aquí quedan las pruebas de motor/export.
- Plantillas, RTL, i18n, atajos completos, plugins, accesibilidad (F7).
- Instalación desde npm (F8).
- E2E adicionales/en CI (hoy 9 tests Chromium, uno con axe; CI y más flujos en F8).

Cuando esas fases estén implementadas, se añadirán aquí sus instrucciones.
