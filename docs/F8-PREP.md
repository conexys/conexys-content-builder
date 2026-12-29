# Preparación F8 — Paquete npm, CI y publicación

_Estado: 29-12-2026 · F8 completada · `@conexys/content-builder@0.1.0` publicada en npm · demo pública pospuesta_

Este documento recoge el diagnóstico inicial de F8 (accesos y huecos). **Actualización:** Braulio dio acceso al repo e invitó a `brauliorg`; `main` está pusheado (`6552962` + commits F8); el token npm de `~/.npmrc` funciona como usuario `conexys`; el paquete único `@conexys/content-builder@0.1.0` está empaquetado, con CI/release/changesets y `npm publish --dry-run` correcto. Ver [ADR-0014](ADR/0014-paquete-npm-f8.md) y CHECKLIST. Se publicó `@conexys/content-builder@0.1.0` (tras staged release) y se verificó desde el registro en un consumidor limpio; la demo pública queda pospuesta.

## 1. Verificación de acceso al repositorio de GitHub

Repositorio indicado: `https://github.com/conexys/conexys-content-builder`.

Comprobaciones realizadas en el equipo:

| Comprobación | Resultado |
| --- | --- |
| `gh auth status` | Autenticado como **brauliorg** en `github.com`; scopes: `gist`, `read:org`, `repo`, `workflow` |
| `gh repo view conexys/conexys-content-builder` | `Could not resolve to a Repository` |
| `gh api repos/conexys/conexys-content-builder` | `404 Not Found` |
| `gh api users/conexys/repos` | Solo lista el repo público `conexys/conexys-elements` |
| `gh api orgs/conexys/repos` | 404 (`conexys` es un **User**, no una organización) |
| `git ls-remote https://github.com/conexys/conexys-content-builder.git HEAD` | `Repository not found` |
| `git ls-remote git@github.com:conexys/conexys-content-builder.git HEAD` (SSH) | `Repository not found` |
| `ssh -T git@github.com` | `Hi brauliorg! You've successfully authenticated` |
| Web sin autenticar (`curl`) | `404` |

**Diagnóstico:** el equipo está autenticado en GitHub como `brauliorg` (HTTPS con `gh` y SSH). No hay permisos sobre `conexys/conexys-content-builder` o el repositorio no existe con ese nombre/visibilidad. `conexys` es cuenta personal, así que la invitación debe ser como colaborador de ese repositorio (permiso **Write**) para el usuario `brauliorg`.

**Preparado en local:** remoto `origin` añadido en el repo local apuntando a `https://github.com/conexys/conexys-content-builder.git` (sin push).

## 2. Acceso a npm

| Comprobación | Resultado |
| --- | --- |
| `npm whoami` | `401 Unauthorized` (no hay sesión/token npm) |
| `NPM_TOKEN` / `NODE_AUTH_TOKEN` en entorno | No definidos |

**Necesario:** token de npm con permiso de publicación en el scope `@conexys` (cuenta propietaria del scope), idealmente **automation/granular token** configurado como secreto `NPM_TOKEN` en GitHub Actions y/o variable de entorno local. No hace falta pegarlo en el chat: puede guardarse en el gestor de secretos del equipo o en GitHub Secrets cuando el repo esté accesible. Confirmar si el paquete `@conexys/content-builder` está libre/controlado por la cuenta npm correcta y si se exige 2FA o provenance.

## 3. Huecos de empaquetado detectados (para F8-A)

- `dev/packages/react` (`@conexys/content-builder`) sigue `private: true` y exporta `./src/index.ts`; hay que pasar a `dist/index.js` + `dist/index.d.ts`.
- Dependencias internas `workspace:*` (`core`, `dom`, `schema`) no se pueden instalar desde npm si los paquetes internos siguen privados. Decidir una de las dos vías:
  1. **Recomendada:** publicar un único paquete público `@conexys/content-builder` con `core`/`dom`/`schema` empaquetados dentro (subpaths internos solo si se necesitan); o
  2. publicar también los internos (cambio de nombre/versión y más superficie de API).
- `zod` es dependencia de runtime de `schema`/`core` (y `defineBlock` se re-exporta). Si se empaqueta `schema`/`core` dentro del público, `zod` debe quedar como dependencia de runtime (o decidir dejarla peer/external con documentación).
- Faltan metadatos de publicación: `files`, `publishConfig`, `repository`, `homepage`, `bugs`, `keywords`, `engines`; revisar `LICENSE` y README público.
- No existe `.changeset/`, `CHANGELOG.md` ni workflows `.github/workflows/` locales.
- Presupuesto de bundle: `packages/react/dist/index.js` ~220 KB (sin minificar, ESM) y `demo` avisa de chunk >500 KB; fijar límite y estrategia en F8.

## 4. Plan propuesto F8 (cuando haya accesos)

1. **F8-A — Empaquetado:** decidir single-package vs subpaquetes; `tsup` con `noExternal` para código interno; `exports` a dist; `files`/`publishConfig`/metadatos; `pnpm pack` y `npm pack --dry-run` revisados; test de consumo desde proyecto externo.
2. **F8-B — Calidad y automatización:** changesets + `CHANGELOG`; GitHub Actions `ci.yml` (`pnpm install --frozen-lockfile`, `pnpm check`, `pnpm e2e` con Playwright); workflow de release con provenance usando `NPM_TOKEN`/OIDC; presupuesto de bundle; revisión legal clean-room final.
3. **F8-C — Publicación (solo con OK explícito de Braulio):** rama/merge a `main`, `npm publish --dry-run`, revisión de tarball y `npm publish`; verificación de instalación desde npm en proyecto externo.

## 5. Qué necesito de Braulio

1. **Invitación de GitHub:** invitar a `brauliorg` como colaborador **Write** en `conexys/conexys-content-builder` (o mover el repo a una org y dar acceso al equipo). Confirmar que la URL/nombre es exactamente esa; ahora mismo devuelve 404 desde este equipo.
2. **Token de npm:** token con permiso de publicación en el scope `@conexys` (guardado en secreto `NPM_TOKEN` de GitHub o en el entorno del equipo; no hace falta escribirlo en el chat).
3. **Decisión de empaquetado:** ¿un único paquete público `@conexys/content-builder` con `core`/`dom`/`schema` empaquetados dentro (mi recomendación) o publicar también los paquetes internos?
4. **Permiso para push:** cuando el acceso funcione, confirmar si puedo subir `main` y las ramas de trabajo (o si prefieres revisar primero el remoto).
5. **Confirmación de versión/licencia:** `0.1.0` y MIT (ya en el repo); confirmar si quieres `0.1.0` como primera publicación y si se usa provenance.
