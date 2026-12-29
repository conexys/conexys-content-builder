# Calidad, tooling y métricas

_Última medición: 29-12-2026 (tras F1)_

## 1. Puerta de calidad

Antes de dar una tarea por hecha, desde `dev/`:

```bash
pnpm check   # typecheck && lint && test && build
```

| Comando | Qué hace | Estado F1 |
| --- | --- | --- |
| `pnpm typecheck` | `tsc --noEmit` en cada paquete | ✅ |
| `pnpm lint` | ESLint 10 sobre el monorepo | ✅ |
| `pnpm test` | Vitest en schema y core | ✅ 90 tests |
| `pnpm build` | tsup ESM + `.d.ts` + sourcemaps | ✅ |
| `pnpm test:coverage` | Cobertura v8 con umbrales | ✅ |
| `pnpm ejemplo` | Regenera `docs/ejemplos/` | ✅ |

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
- `noUncheckedIndexedAccess` obliga a comprobar accesos a arrays; los tests usan `!` en fixtures (permitido por ESLint solo en tests).
- No hay `any` explícito ni `@ts-ignore` en `src/`.

## 4. ESLint

Configuración: `dev/eslint.config.js` (flat config).

- Base `js.configs.recommended` + `tseslint.configs.strict`.
- Reglas extra: `consistent-type-imports`, `no-unused-vars` con `^_` permitido en args/vars.
- **Ignorados**: `**/dist/**`, `**/coverage/**`, `**/node_modules/**`, `**/.tmp/**`, `ref/**`.
- **Excepción documentada**: en `**/test/**/*.ts` y `**/*.test.ts` se desactiva `@typescript-eslint/no-non-null-assertion`. Motivo: los fixtures tienen forma conocida y los `!` en rutas anidadas (`sections[0]!.rows[0]!…`) no aportan seguridad, solo ruido. En `src/` sigue prohibido.
- No se usa Prettier; el estilo se mantiene a mano (comillas simples, punto y coma, 2 espacios, ancho ~100). Reevaluar si el equipo lo pide.

## 5. Tests y cobertura

Configuración por paquete (`vitest.config.ts`):

- `environment: 'node'`, `include: ['test/**/*.test.ts']`.
- Cobertura v8 sobre `src/**/*.ts`, reporters `text` y `html`.
- Umbrales: **85 %** statements/funciones/líneas y **80 %** ramas.

### Resultados (29-12-2026)

| Paquete | Tests | Archivos | Statements | Ramas | Funciones | Líneas |
| --- | --- | --- | --- | --- | --- | --- |
| `schema` | 21 | 1 | 97,32 % | 91,66 % | 100 % | 98,13 % |
| `core` | 69 | 5 | 96,62 % | 93,95 % | 98,41 % | 97,95 % |

Desglose relevante en `core`: `commands.ts` 99,6 % líneas, `editor.ts` 98,5 %, `html/export.ts` 100 %, `html/blocks.ts` 100 %, `css.ts` 100 %.

Cobertura funcional por archivo de test:

| Archivo | Nº | Qué cubre |
| --- | --- | --- |
| `schema/test/schema.test.ts` | 21 | Modelo, validación, registro, migraciones/errores de versión |
| `core/test/factories.test.ts` | 19 | Factories, defaults, validaciones, límites |
| `core/test/commands.test.ts` | 22 | Todos los comandos, errores, no-ops, límites, inmutabilidad |
| `core/test/editor.test.ts` | 12 | Dispatch, historial, límite, eventos, suscripción, registro custom |
| `core/test/escape.test.ts` | 5 | Escape HTML, `sanitizeUrl`, `styleString` |
| `core/test/html-export.test.ts` | 11 | Render, seguridad, URLs, renderers custom, standalone |

**Brechas conocidas:** la rama de migración exitosa (`documentMigrations[1]`) no está cubierta hasta que exista la primera migración real; el fallback de `createId` sin `crypto.randomUUID` no se ejecuta en Node; las líneas `index.ts` aparecen al 0 % porque son re-exports.

## 6. Build

- `pnpm --filter @conexys/content-builder-schema build` → `dist/index.js` (~12,6 KB), `dist/index.d.ts` (~21 KB), sourcemap.
- `pnpm --filter @conexys/content-builder-core build` → `dist/index.js` (~46,9 KB), `dist/index.d.ts` (~14,9 KB), sourcemap.
- `core` deja `@conexys/content-builder-schema` como dependencia externa en el bundle (se resolverá/empaquetará en F8).
- `src/index.ts` de ambos paquetes es re-export puro (sin lógica; por eso aparece 0 % en cobertura).
- Los tamaños **no** son los finales del paquete público: el bundle incluirá schema + core (y, en F3, React será peer).

## 7. Dependencias y clean-room

- `schema`: dependencia `zod`.
- `core`: dependencia `@conexys/content-builder-schema`; `zod` como devDependency (solo tests).
- Raíz `dev`: TypeScript, ESLint, typescript-eslint, Vitest, coverage, tsup, `@types/node`, `@eslint/js`, `zod` (para el script de ejemplo).
- **Prohibido**: jQuery, librerías de UI pesadas, CSS de la referencia. Cualquier dependencia nueva se justifica en el PR/ADR y se mide su impacto.
- Convención de nombres: clases `ccb-*`; variables CSS `--ccb-*`; IDs de bloque `[a-z][a-z0-9-]*`.
- `ref/` está ignorado por git; nunca se copian archivos de la referencia a `src/`, `docs/` ni `docs/ejemplos/`.

## 8. Lo que aún no hay

- CI (GitHub Actions) → F8.
- Playwright/e2e → F4 (primero) y F8 (CI).
- Presupuesto de bundle → F8.
- Changesets → F8.
- Auditoría de accesibilidad → F7.
- Tests de componentes React → F3.
- Tests de render DOM vanilla → F2.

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
