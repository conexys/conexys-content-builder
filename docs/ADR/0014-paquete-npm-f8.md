# ADR-0014 — F8: paquete npm único, CI y publicación

- **Estado:** Aceptado — `@conexys/content-builder@0.1.0` publicado en npm (demo pública pospuesta)
- **Fecha:** 29-12-2026
- **Decisores:** Ditto (técnica), Braulio (empaquetado, versión y push)

## Contexto

F8 debía convertir el monorepo en un paquete consumible desde npm. Braulio decidió:
- **un único paquete público** `@conexys/content-builder` con `core`, `dom` y `schema` dentro;
- versión **0.1.0** y licencia **MIT**;
- permiso para **push a `main`** en `https://github.com/conexys/conexys-content-builder`.

El acceso a GitHub y el token npm (`~/.npmrc`, usuario `conexys`) quedaron verificados el 29-12-2026.

## Decisión

### 1. Empaquetado único

- `packages/react` pasa a `private: false` y publica `dist/index.js` + `dist/index.d.ts` vía `exports` (`types`/`import`/`default`); se añaden `main`, `module`, `types`, `files` (`dist`, `README.md`, `CHANGELOG.md`, `LICENSE`), `publishConfig.access = public` y metadatos (`repository`, `homepage`, `bugs`, `keywords`, `author`).
- `tsup.config.ts` usa `noExternal` para `@conexys/content-builder-core`, `-dom` y `-schema`; el JS público **no importa paquetes internos**. Externos: `react`, `react-dom`, `@dnd-kit/core`, `dompurify`, `zod`.
- Las dependencias internas pasan a `devDependencies` del paquete React (para el monorepo) y `zod` se mueve a `dependencies` porque `core`/`schema` lo necesitan en runtime.
- **Declaraciones**: `tsup` no resolvió los tipos de los paquetes internos de forma utilizable (dejaba imports a `@conexys/content-builder-*`), así que `scripts/package-dts.mjs` copia `packages/{schema,core,dom}/dist/index.d.ts` a `dist/internal/*.d.ts`, reescribe sus imports internos y reescribe `dist/index.d.ts` para apuntar a `./internal/*.js`. El resultado se probó con un consumidor externo (instalación del tarball, ejecución en Node y `tsc` estricto) sin referencias a paquetes internos.
- Se copia `LICENSE` al paquete y se añade `CHANGELOG.md` (0.1.0).
- `packages/react/README.md` se reescribe como README público (instalación, uso, export, bloques custom, plugins, recursos/plantillas, docs).
- Paquetes internos: `main`/`types` apuntan a `src/index.ts` para el build del monorepo; siguen privados y no se publican.

### 2. Verificación de publicación

- `pnpm pack` genera un tarball de ~218 KB comprimido con `dist/`, `dist/internal/*.d.ts`, `README`, `LICENSE`, `CHANGELOG` y `package.json`; `npm publish --dry-run --access public` termina correctamente.
- Consumidor externo (`/tmp/ccb-consumer`): `npm install` del tarball + React; `node` importa `builtinBlocks`/renderiza HTML y `tsc --strict` con `ContentBuilderProps`/`MediaLibrary` pasa sin errores.
- **No se ha ejecutado `npm publish` real**: queda pendiente del OK explícito final de Braulio (regla del proyecto).

### 3. Changesets, CI y bundle

- `dev/.changeset/config.json` (access public, baseBranch main, ignora paquetes internos/demo), `.changeset/README.md` y un changeset vacío `old-olives-warn.md` para la preparación; scripts `pnpm changeset` y `pnpm changeset:version`; `CHANGELOG.md` inicial en el paquete.
- `.github/workflows/ci.yml`: pnpm 10.33 + Node 24 + `pnpm install --frozen-lockfile`; `pnpm check`; `pnpm check:bundle`; `playwright install --with-deps chromium`; `pnpm e2e` (directorio `dev/`).
- `.github/workflows/release.yml`: `workflow_dispatch` manual con `tag`; permisos `contents: read` + `id-token: write`; `pnpm check && pnpm check:bundle`; build del paquete; `npm publish --access public --provenance --tag` con `NPM_TOKEN`.
- Presupuesto de bundle: `scripts/check-bundle.mjs` exige ≤360 KB raw y ≤100 KB gzip para `packages/react/dist/index.js`. Actual: **322.9 KB raw / 63.3 KB gzip**.
- Revisión clean-room final: sin referencias comerciales en código/docs/commits (`grep` de términos prohibidos vacío).

### 4. Estado

- Publicado `@conexys/content-builder@0.1.0` en npm (`latest`): npm creó primero el placeholder `0.0.0-stage` (staged publishing) y, tras liberar la revisión, quedó disponible la versión operativa `0.1.0`. Verificado con `npm view` (`latest: 0.1.0`), instalación en un proyecto limpio, ejecución en Node (`blocks=20`, render OK) y `tsc --strict` con tipos del paquete.
- `main` pusheado a `https://github.com/conexys/conexys-content-builder`; CI corregido para checkout limpio (la demo usa alias de Vite + paths de tsconfig a `packages/react/src/index.ts`, porque el paquete público ahora exporta `dist/`).
- **Demo pública en Vite**: pospuesta por decisión de Braulio; no bloquea la publicación. Hosting a decidir.
- **NPM_TOKEN en GitHub Actions**: el workflow `release.yml` está listo con `workflow_dispatch` y provenance; configurar el secreto si se publica desde CI (hoy se publicó desde este entorno con `~/.npmrc`).
- Límites: los `devDependencies` del manifiesto publicado incluyen referencias internas resueltas a 0.1.0 (npm no las instala en consumidores); `provenance` puede requerir repo público/condiciones de npm; CI en GitHub debe confirmarse tras el push de la corrección de demo.

## Consecuencias

- Un solo paquete público consumible con React 19+, sin publicar `core`/`dom`/`schema`; tipos internos incluidos y probados; publicación reproducible con `pnpm pack`/`npm dry-run`, CI/e2e/axe y presupuesto de bundle.
- La versión 0.1.0 está publicada y consumible; la demo pública queda pospuesta.
