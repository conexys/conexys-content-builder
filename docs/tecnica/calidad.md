# Calidad, tooling y métricas

_Última medición: 29-12-2026 (tras F7-C)_

## 1. Puerta de calidad

Antes de dar una tarea por hecha, desde `dev/`:

```bash
pnpm check   # typecheck && lint && test && build
```

| Comando | Qué hace | Estado F6 |
| --- | --- | --- |
| `pnpm typecheck` | `tsc --noEmit` en cada paquete y en la demo | ✅ |
| `pnpm lint` | ESLint 10 sobre el monorepo | ✅ |
| `pnpm test` | Vitest en schema, core, dom y react | ✅ 289 tests |
| `pnpm build` | tsup ESM + `.d.ts` + sourcemaps y `vite build` de la demo | ✅ |
| `pnpm test:coverage` | Cobertura v8 con umbrales por paquete | ✅ |
| `pnpm ejemplo` | Regenera `docs/ejemplos/` | ✅ |
| `pnpm demo` | Arranca Vite + React en local para probar la demo (manual) | ✅ |
| `pnpm e2e` | Playwright/Chromium (9 tests) con webServer Vite en 4173, incluida auditoría axe | ✅ |

Condición de cierre: los cinco primeros en verde y documentación actualizada (CHECKLIST, CONTEXT, guía de pruebas).

## 2. Versiones y decisiones

| Herramienta | Versión | Notas |
| --- | --- | --- |
| Node | v24.22.0 (mínimo declarado ≥ 20) | `engines.node >= 20` |
| pnpm | 10.33.0 | `packageManager` en `dev/package.json` |
| TypeScript | 6.0.3 | 7.1.2 existe, pero `typescript-eslint@8.79` declara peer `<6.1.0` |
| ESLint | 10.17.0 | flat config |
| typescript-eslint | 8.79.0 | preset `strict` |
| Vitest | 5.1.2 | `@vitest/coverage-v8` 5.1.2 |
| tsup | 9.0.0 | ESM + dts |
| Zod | 4.6.7 | única dependencia de runtime (schema) |
| Vite | 8.4.6 | solo `apps/demo` (dev/build de la demo) |
| jsdom | 31.3.0 | solo devDependency/tests de `dom` |
| DOMPurify | 3.5.2 | runtime del paquete React; tests de `dom` |
| React / React DOM | 19.3.1 | `peerDependencies >=19` del paquete React; devDependencies para tests |
| @types/react / @types/react-dom | 19.3.4 / 19.3.0 | types de desarrollo |
| @vitejs/plugin-react | 6.4.0 | plugin Vite de la demo (peer Vite `^8`) |
| @dnd-kit/core | 6.3.1 | drag & drop del paquete React (peer React ≥16.8) |
| @playwright/test | 1.66.1 | e2e en Chromium (navegador v1260 descargado con `playwright install chromium`) |

`dev/package.json` fija el rango con `^` para cada una. Si se actualiza TypeScript a 7.x, hay que esperar a que `typescript-eslint` lo soporte (o cambiar de linter).

## 3. TypeScript

`dev/tsconfig.base.json`:

```json
{
  "target": "ES2022",
  "lib": ["ES2022"],
  "module": "ESNext",
  "moduleResolution": "Bundler",
  "strict": true,
  "noUncheckedIndexedAccess": true,
  "noImplicitOverride": true,
  "noUnusedLocals": true,
  "noUnusedParameters": true,
  "noFallthroughCasesInSwitch": true,
  "verbatimModuleSyntax": true,
  "isolatedModules": true,
  "skipLibCheck": true,
  "esModuleInterop": true,
  "forceConsistentCasingInFileNames": true,
  "resolveJsonModule": true,
  "declaration": true,
  "sourceMap": true,
  "types": ["node"]
}
```

- Los paquetes incluyen `src`, `test` y `vitest.config.ts` en su `tsconfig.json`.
- `dom` y `apps/demo` añaden `lib: ["ES2022", "DOM", "DOM.Iterable"]`; `demo` referencia `vite/client` para imports de CSS.
- `noUncheckedIndexedAccess` obliga a comprobar accesos a arrays; los tests usan `!` en fixtures (permitido por ESLint solo en tests).
- No hay `any` explícito ni `@ts-ignore` en `src/`.

## 4. ESLint

Configuración: `dev/eslint.config.js` (flat config).

- Base `js.configs.recommended` + `tseslint.configs.strict`.
- Reglas extra: `consistent-type-imports`, `no-unused-vars` con `^_` permitido en args/vars.
- **Ignorados**: `**/dist/**`, `**/coverage/**`, `**/node_modules/**`, `**/.tmp/**`, `ref/**`.
- **Excepción documentada**: en `**/test/**/*.{ts,tsx}` y `**/*.test.{ts,tsx}` se desactiva `@typescript-eslint/no-non-null-assertion`. Motivo: los fixtures tienen forma conocida y los `!` en rutas anidadas (`sections[0]!.rows[0]!…`) no aportan seguridad, solo ruido. En `src/` sigue prohibido.
- No se usa Prettier; el estilo se mantiene a mano (comillas simples, punto y coma, 2 espacios, ancho ~100). Reevaluar si el equipo lo pide.

## 5. Tests y cobertura

Configuración por paquete (`vitest.config.ts`):

- `schema` y `core`: `environment: 'node'`.
- `dom` y `react`: `environment: 'jsdom'` (React se prueba con `react-dom/client` + `act`).
- Cobertura v8 sobre `src/**/*.ts` (y `.tsx` en React), reporters `text` y `html`.
- Umbrales: **85 %** statements/funciones/líneas y **80 %** ramas.

### Resultados (29-12-2026)

| Paquete | Tests | Archivos | Statements | Ramas | Funciones | Líneas |
| --- | --- | --- | --- | --- | --- | --- |
| `schema` | 26 | 1 | 97,97 % | 92,1 % | 100 % | 98,6 % |
| `core` | 88 | 6 | 96,68 % | 90,12 % | 98,2 % | 98,34 % |
| `dom` | 48 | 1 | 90,16 % | 80,89 % | 98,3 % | 94,88 % |
| `react` | 127 | 13 | 88,69 % | 80,89 % | 95,18 % | 92,89 % |

Desglose: en `core`, `commands.ts` 99,6 % líneas, `editor.ts` 98,5 %, `html/export.ts` 100 %, `html/blocks.ts` cubre los 20 renderers y `renderText` aplica estilos F6, `html/css.ts` incluye `BASE_CSS` + `NEW_BLOCK_CSS`/`TABS_CSS`. En `dom`, `dom-editor.ts` ~96,8 % líneas y 82,9 % ramas (`commitEditing` F6). En `react`, la UI F4–F7-C suma ramas de interacción cubiertas por jsdom y e2e; `SettingsPanel.tsx`, `AssetField.tsx`, `MediaPicker.tsx`, `RichTextToolbar.tsx`, `Modal.tsx`, `TemplatesModal.tsx`, `SearchPanel.tsx`, `i18n.tsx`, `autosave.ts`, `shortcuts.ts`, `templates.ts`, `snippets.ts`, `plugins.ts` y `search.ts`; las utilidades de `assets.ts` están en `f6-units`, F7-A en `f7a`, F7-B en `f7b` y F7-C en `f7c`.

Entorno de tests: `schema` y `core` en Node; `dom` y `react` en **jsdom** (DOMPurify real en las pruebas de saneado de ambos).

Cobertura funcional por archivo de test:

| Archivo | Nº | Qué cubre |
| --- | --- | --- |
| `schema/test/schema.test.ts` | 26 | Modelo, validación, registro, bloques F5 (20 con embed), estilos F6, `meta.direction`, embed/icono SVG F7-C |
| `core/test/factories.test.ts` | 19 | Factories, defaults, validaciones, límites |
| `core/test/commands.test.ts` | 24 | Todos los comandos (incluido `row/set-spans`), errores, no-ops, límites, inmutabilidad |
| `core/test/editor.test.ts` | 12 | Dispatch, historial, límite, eventos, suscripción, registro custom |
| `core/test/escape.test.ts` | 5 | Escape HTML, `sanitizeUrl`, `styleString` |
| `core/test/html-export.test.ts` | 11 | Render, seguridad, URLs, renderers custom, standalone |
| `core/test/blocks-extra.test.ts` | 15 | List, quote, subtitle, video/audio, icon/SVG, embed, form, table, cards, stats, accordion, tabs, estilos F6 de texto |
| `dom/test/dom-editor.test.ts` | 48 | Montaje/modos, selección, edición inline, pegado HTML limpio, saneado, reconciliación, tema, bloques opacos, límites, `commitEditing`, `dir` y placeholders |
| `react/test/content-builder.test.tsx` | 12 | Render/props/tema, defaultValue, editable, saneado, onChange, undo/redo, value externo, selección |
| `react/test/custom-blocks.test.tsx` | 8 | Portales custom, selección, updateProps, estado local, editable=false, error boundary, ajustes genéricos |
| `react/test/hooks.test.tsx` | 3 | useEditorSnapshot/useEditorState, useContentBuilder |
| `react/test/helpers.test.ts` | 10 | Selección/acciones, geometría, resizer, puntos de evento, `equalColumnSpans` |
| `react/test/drop.test.tsx` | 9 | `applyDropToEditor` (bloque/biblioteca/columna/fila/sección), no-ops, capacidad, `zoneKindForDrag` |
| `react/test/editor-ui.test.tsx` | 15 | Toolbar, biblioteca F5 (búsqueda/categorías/favoritos), ajustes, atajos, preview, resizer |
| `react/test/settings-panel.test.tsx` | 11 | Defaults, formularios F5/F6 declarativos, pickers, assets y notas |
| `react/test/f6.test.tsx` | 13 | Toolbar rica, enlace seguro, assets (subida/límite/error/biblioteca), adaptadores en custom, XSS |
| `react/test/f6-units.test.tsx` | 6 | `normalizeUploadResult`, `defaultAssetAccept`, `Modal`, `ColorPicker`, `IconPicker`, `MediaPicker` |
| `react/test/sections.test.tsx` | 4 | Diálogo nueva sección, columnas 1–12, inserción tras selección/al final, undo, Escape |
| `react/test/f7a.test.tsx` | 10 | i18n en/override, SettingsPanel traducido, RTL prop/meta, autosave (debounce/estado/error), atajos configurables, Modal focus trap |
| `react/test/f7b.test.tsx` | 13 | Plantillas/snippets (`loadSnippets`, adaptadores), UI de plantillas/snippets, plugins por prop/globales y `PluginRegistry` |
| `react/test/f7c.test.tsx` | 13 | Búsqueda/reemplazo (helpers y modal), navegación por teclado y coordinate getter, embed/icono SVG, announcements |
| `react/test/settings-panel.test.tsx` | 3 | Valores por defecto y notas del panel de ajustes |

**Brechas conocidas:** la rama de migración exitosa (`documentMigrations[1]`) no está cubierta hasta que exista la primera migración real; el fallback de `createId` sin `crypto.randomUUID` no se ejecuta en Node; las líneas `index.ts` aparecen al 0 % porque son re-exports. En `dom` quedan ramas defensivas sin cubrir (elementos sin `data-ccb-id`, selección nula, ramas imposibles tras `destroy`); el umbral de ramas se cumple con 83,8 %. En `react`, `sanitize.ts` deja sin cubrir la rama sin `window` (SSR) y el fallback cuando DOMPurify no tiene `sanitize`; `ContentBuilder.tsx` deja ramas defensivas de eventos/medida no alcanzables en jsdom; el e2e Playwright cubre la interacción real de drag & drop, resizer y exportación.

## 6. Build

- `schema`: `dist/index.js` (~12,6 KB), `dist/index.d.ts` (~21 KB), sourcemap.
- `core`: `dist/index.js` (~47,8 KB), `dist/index.d.ts` (~14,7 KB), sourcemap.
- `dom`: `dist/index.js` (~23,4 KB), `dist/index.d.ts` (~8,7 KB), sourcemap.
- `react`: `dist/index.js` (~61,6 KB), `dist/index.d.ts` (~24,2 KB), sourcemap. `react`/`react-dom` quedan como peers externos; `dompurify`, `@dnd-kit/core` y los paquetes internos son dependencias.
- `apps/demo`: `vite build` genera `dist/index.html` y assets hasheados (~4,0 KB CSS, ~461 KB JS antes de gzip; ~142 KB gzip). Es el tamaño de la demo con React + DOMPurify + dnd-kit + bloques custom, no del paquete.
- `core`, `dom` y `react` dejan los paquetes internos como dependencias externas en el bundle (se resolverán/empaquetarán en F8).
- `src/index.ts` de los paquetes es re-export puro (sin lógica; por eso aparece 0 % en cobertura).
- Los tamaños **no** son los finales del paquete público: el bundle incluirá schema + core + dom y `dompurify`; React será peer.

## 7. Dependencias y clean-room

- `schema`: dependencia `zod`.
- `core`: dependencia `@conexys/content-builder-schema`; `zod` como devDependency (solo tests).
- `dom`: dependencias `@conexys/content-builder-core` y `@conexys/content-builder-schema` (tipos/registro); devDependencies `dompurify` y `jsdom` (tests).
- `react` (`@conexys/content-builder`): dependencias `core`, `dom`, `schema`, `dompurify` y `@dnd-kit/core`; peers `react >=19`, `react-dom >=19`; devDependencies React/React DOM 19.3.1, `@types/react`, `@types/react-dom`, `jsdom`, `zod` (tests).
- `apps/demo`: dependencias `@conexys/content-builder`, `react`, `react-dom` y `zod` (bloque custom); devDependencies `vite` y `@vitejs/plugin-react`.
- Raíz `dev`: TypeScript, ESLint, typescript-eslint, Vitest, coverage, tsup, `@types/node`, `@eslint/js`, `zod` (script de ejemplo) y `@playwright/test` (e2e).
- **Prohibido**: jQuery, librerías de UI pesadas, CSS de la referencia. Cualquier dependencia nueva se justifica en el PR/ADR y se mide su impacto.
- Convención de nombres: clases `ccb-*`; variables CSS `--ccb-*`; IDs de bloque `[a-z][a-z0-9-]*`.
- `ref/` está ignorado por git; nunca se copian archivos de la referencia a `src/`, `docs/` ni `docs/ejemplos/`.

## 8. Lo que aún no hay

- CI (GitHub Actions) → F8.
- Playwright e2e en CI y más flujos → F8.
- Presupuesto de bundle → F8.
- Changesets → F8.
- Auditoría de accesibilidad → F7.
- E2E más amplios y en CI → F8 (hoy 9 tests Chromium locales, uno con auditoría axe).
- Empaquetado CSS del paquete React → F8 (hoy `CONTENT_BUILDER_CSS` se inyecta en runtime).

## 9. Definición de "hecho" para una funcionalidad

1. Código en el paquete correcto, con tipos estrictos y sin dependencias innecesarias.
2. Tests unitarios de caminos felices, errores y casos límite.
3. Cobertura por encima del umbral; si baja, se justifica.
4. `pnpm check` en verde.
5. Documentación:
   - técnica (API, comportamiento, errores) si cambia el contrato;
   - guía de usuario si afecta a la experiencia;
   - `CHECKLIST.md` y `PARITY.md` actualizados;
   - `CONTEXT.md` y `memory/YYYY-MM-DD.md` al final de la sesión;
   - ADR si hay decisión de arquitectura.
6. Instrucciones de prueba manual (si aplica) en `docs/pruebas/`.
