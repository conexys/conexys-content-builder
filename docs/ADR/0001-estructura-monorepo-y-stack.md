# ADR-0001 — Estructura del monorepo y stack

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Braulio (producto), Ditto (técnica)

## Contexto

Arrancamos `@conexys/content-builder` desde cero. Decisiones de Braulio al inicio:

1. Trabajo **local** en `/home/brauliorg/conexys-content-builder` (sin remoto ni push todavía).
2. Licencia **MIT**.
3. **Minimizar dependencias**.
4. **React 19+** para la capa React.
5. Directorios separados para **desarrollo** y **documentación**.
6. Referencia funcional: un editor comercial de terceros (identidad solo en memoria interna), **clean-room** sin copiar código, CSS, iconos ni assets.

Además, el proyecto describe un monorepo pnpm (`schema`, `core`, `react`, `apps/demo`, `docs`), TypeScript strict, ESM-only, sin jQuery y con npm publish solo bajo OK explícito.

## Decisión

### Repositorio y carpetas

```
/home/brauliorg/conexys-content-builder
├── dev/            # monorepo pnpm (desarrollo)
│   ├── packages/schema
│   ├── packages/core
│   ├── packages/react   (se implementará en F3)
│   └── apps/demo        (se implementará en F2)
├── docs/           # documentación viva
└── README.md, LICENSE (MIT), .gitignore
```

- Git se inicializa en la raíz. `ref/` se ignora (clean-room).
- El workspace pnpm vive en `dev/` (`pnpm-workspace.yaml` con `packages/*`, `apps/*`).
- Nombres npm: `@conexys/content-builder-schema`, `@conexys/content-builder-core` (privados) y **`@conexys/content-builder`** (público, saldrá de `packages/react` en F3/F8).

### Stack

| Área | Elección | Motivo |
| --- | --- | --- |
| Lenguaje | TypeScript **6.0.3** | 7.1.2 es la última, pero `typescript-eslint@8.79` declara peer `<6.1.0`; 6.0.3 es la más nueva compatible. |
| Config TS | `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, ESM, `moduleResolution: Bundler` | Evitar `any` accidental y ubicaciones no seguras. |
| Paquetes | **pnpm 10.33** | Requisito del proyecto; workspace estricto. |
| Runtime de schema | **zod 4.6.7** (única dependencia de runtime en F1) | Validación declarativa, tipos inferidos, mensajes útiles. |
| Build | **tsup 9** (esbuild + `.d.ts`) | Simple, rápido, ESM, sourcemaps. |
| Tests | **vitest 5** + `@vitest/coverage-v8` 5 | Integración natural con TS/ESM, cobertura con umbrales. |
| Lint | **ESLint 10** flat + `typescript-eslint` strict + `@eslint/js` | Reglas modernas sin configuración heredada. |
| Formato | Sin Prettier por ahora | Menos dependencias; estilo revisado en código. Reevaluar si molesta en F4. |
| React | **peer `>=19`** (F3) | Decisión de Braulio. |
| CSS | CSS propio, clases `ccb-*`, variables CSS | Sin frameworks ni runtime CSS; portable y auditable. |
| HTTP/UI helpers | Ninguno | No hay jQuery ni librerías de UI. |

### Exportación de paquetes internos (temporal)

En F1, `schema` y `core` son privados y sus `exports` apuntan a `src/index.ts` para que typecheck, Vitest y tsup funcionen **sin build previo**. Es una decisión de ergonomía de desarrollo, no un formato publicable.

En **F8**:
- El paquete público `@conexys/content-builder` se construirá con `tsup` (ESM + `.d.ts`) y empaquetará `core` + `schema` (o expondrá subpaths estables) para que el consumidor tenga una sola dependencia.
- Los `exports` pasarán a `dist/` y se validará con `pnpm pack` / `npm publish --dry-run`.
- `react` será `peerDependency` `>=19`; `react-dom` también peer para el componente.

### Calidad

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` en verde antes de cerrar cualquier tarea.
- Cobertura: umbral **85 %** líneas/funciones/statements y **80 %** ramas en `schema` y `core` (mínimo del proyecto: 80 % en `core`).
- Excepción de lint documentada: se permite `!` (non-null assertion) **solo en tests**, porque los fixtures tienen forma conocida.
- `pnpm check` encadena typecheck + lint + test + build.

### Licencia y publicación

- MIT en la raíz.
- Sin remoto al inicio. Crear repo público, push y `npm publish` requieren **OK explícito** de Braulio.

## Alternativas consideradas

- **Un solo paquete desde el principio**: descartado por ahora; el monorepo separa responsabilidades y facilita tests, pero se mantiene la experiencia de consumo en un único paquete final.
- **Publicar tres paquetes** (`schema`, `core`, `react`): más superficie de versionado y peor DX para el consumidor; se prefiere un paquete público con el core incluido y, si hace falta, subpaths.
- **TypeScript 7.1.2**: última versión, pero incompatible con el parser de typescript-eslint actual; se pospone hasta que el ecosistema la soporte.
- **npm/yarn workspaces**: el proyecto pide pnpm.
- **Tailwind / CSS-in-JS**: añade dependencias/runtime; CSS propio con variables es suficiente y evita acoplar el layout del consumidor.
- **Prettier**: no aporta valor inmediato; se añadirá si el equipo lo pide.

## Consecuencias

- **Positivas:** arranque reproducible, tooling moderno, una sola dependencia de runtime (`zod`), paquetes internos rápidos de testear, documentación separada del código.
- **Negativas / a vigilar:**
  - Los `exports` a `src/` no funcionan como paquete publicado; hay que migrarlos en F8 (riesgo controlado, checklist lo recoge).
  - TypeScript 6.0.3 no es la última versión; actualizar cuando `typescript-eslint` lo permita.
  - Snapshots de historial y tamaño de zod impactarán el bundle final; se medirá en F8.
- **Revisión:** F8 (empaquetado) y cuando cambie la versión mayor de TS o React.

## Adenda F2 (29-12-2026)

F2 añade sin cambiar las decisiones anteriores:

- Nuevo paquete privado `dev/packages/dom` (`@conexys/content-builder-dom`): renderizador DOM vanilla + edición inline. No se toca `schema`/`core`; `dom` depende de `core` y `schema` (tipos). Decisión en [ADR-0005](0005-renderizador-dom.md).
- Dependencias nuevas, todas fuera del runtime de los paquetes publicables:
  - `vite` 8.4.6 en `apps/demo` (dev/build de la demo; requiere Node `^20.19 || >=22.12`, compatible con Node 24).
  - `jsdom` 31.3.0 como devDependency de `packages/dom` (entorno de tests).
  - `dompurify` 3.5.2 en `apps/demo` y como devDependency de `packages/dom` (tests); el núcleo y `dom` no lo incluyen en runtime: se inyecta como puerto `sanitizeHtml`.
- Nueva hoja `EDITOR_CSS` (`BASE_CSS` + reglas de edición) exportada por `dom`.
- Script raíz `pnpm demo` → `pnpm --filter @conexys/content-builder-demo dev`.
- El resto del stack (TypeScript 6.0.3, ESLint 10, Vitest 5, tsup 9, pnpm 10.33, Zod 4) se mantiene.
- React 19+ sigue reservado para F3; la demo de F2 es Vite vanilla, sin React.

## Adenda F3 (29-12-2026)

- `packages/react` pasa a ser el paquete **`@conexys/content-builder`** (privado hasta F8) con `ContentBuilder`, hooks y bloques custom React. Decisión en [ADR-0006](0006-capa-react.md).
- React y React DOM **19.3.1** (`^19.3.1`) como `peerDependencies >=19` y `devDependencies` para tests. Tipos `@types/react` 19.3.4 y `@types/react-dom` 19.3.0.
- `dompurify` 3.5.2 pasa a dependencia de runtime de `packages/react` (el núcleo y `dom` siguen sin incluirlo).
- `apps/demo` pasa a Vite + React con `@vitejs/plugin-react` 6.4.0 (peer Vite `^8`); `server.host: true` se mantiene.
- Tests de `react` en **jsdom** con `react-dom/client` + `act` (sin Testing Library, para minimizar dependencias).
- ESLint: la excepción de `no-non-null-assertion` en tests se amplía a `.tsx` (`**/test/**/*.{ts,tsx}`, `**/*.test.{ts,tsx}`).
- `packages/react/src/index.ts` re-exporta utilidades seleccionadas de `core`, `schema` y `dom`.
- TypeScript/ESLint/Vitest/tsup/pnpm se mantienen en las versiones de F1.
- El paquete sigue publicándose en un único artefacto en F8; ahora `core`, `dom` y `schema` se empaquetarán dentro.

## Adenda F4 (29-12-2026)

- Nueva dependencia de runtime del paquete React: **`@dnd-kit/core` 6.3.1** (peer React ≥16.8), para drag & drop. No se añaden dependencias a `schema`, `core` ni `dom`.
- Nueva devDependency raíz: **`@playwright/test` 1.66.1** con script `pnpm e2e` y `dev/playwright.config.ts`. Se descargó Chromium/headless shell **v1260** para Playwright 1.66.1 en `~/.cache/ms-playwright` (la caché previa era de otra versión; en una máquina nueva: `pnpm exec playwright install chromium`).
- `packages/react` añade módulos internos (`helpers.ts`, `drop.ts`, `dom-utils.ts`, `dnd.tsx`, `SettingsPanel.tsx`, `ui-css.ts`). No cambia el empaquetado (sigue `src/` hasta F8).
- `core` añade el comando `row/set-spans` y `Editor.createId()` sin nuevas dependencias.
- El resto del stack no cambia.
