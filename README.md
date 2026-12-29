# @conexys/content-builder

Editor de contenido HTML con drag & drop (**Documento → Sección → Fila → Columna → Bloque**), escrito desde cero en TypeScript y React, sin jQuery.

> **Estado (29-12-2026):** F0 (investigación), F1 (motor `schema` + `core` + export HTML), F2 (renderizador DOM vanilla), F3 (capa React), F4 (UX de edición), F5 (biblioteca de 19 bloques), F6 (recursos, texto rico, pickers, modal, formularios declarativos), F6.1 (nueva sección), F7-A (i18n, RTL, autosave, foco y atajos), F7-B (plantillas, snippets, plugins) y F7-C (accesibilidad, pegado HTML limpio, SVG, embed y búsqueda/reemplazo) completadas. **F8 completada**: `@conexys/content-builder@0.1.0` publicada en npm (`latest`) y verificada con un consumidor externo; CI/release/changesets y presupuesto de bundle listos. La demo pública queda pospuesta por decisión de Braulio.
>
> Este repositorio es una **reimplementación clean-room** inspirada funcionalmente en un editor comercial de terceros (referencia solo en memoria interna). No se copia código, CSS, iconos ni assets.

## Estructura del repositorio

```
.
├── dev/                       # Desarrollo (monorepo pnpm)
│   ├── packages/
│   │   ├── schema/            # Tipos + Zod + migraciones + registro de bloques
│   │   ├── core/              # Motor puro: comandos, edición, historial, export HTML
│   │   ├── dom/               # Renderizador DOM vanilla + edición inline (F2)
│   │   └── react/             # @conexys/content-builder: <ContentBuilder />, hooks, i18n, RTL, autosave, plantillas, plugins, búsqueda y accesibilidad (F3–F7-C)
│   ├── apps/
│   │   └── demo/              # Demo Vite + React F7-C (accesibilidad, búsqueda, axe + e2e Playwright)
│   └── scripts/               # Generador de ejemplos
├── docs/                      # Documentación viva (técnica, usuario, ADRs, pruebas)
└── LICENSE                    # MIT
```

## Documentación

- [Índice de documentación](docs/README.md)
- [Roadmap](docs/ROADMAP.md) · [Checklist](docs/CHECKLIST.md) · [Paridad](docs/PARITY.md)
- [Arquitectura](docs/ARCHITECTURE.md) · [ADRs](docs/ADR/)
- [Modelo y bloques](docs/tecnica/schema.md) · [Motor](docs/tecnica/core.md) · [Renderizador DOM](docs/tecnica/dom.md) · [Capa React](docs/tecnica/react.md)
- [Guía de usuario](docs/usuario/guia-usuario.md) · [Guía de integración](docs/usuario/integracion.md)
- [Pruebas base](docs/pruebas/00-pruebas-locales.md) · [Demo F2](docs/pruebas/01-f2-demo.md) · [Demo F3](docs/pruebas/02-f3-demo.md) · [Demo F4](docs/pruebas/03-f4-demo.md) · [Demo F5](docs/pruebas/04-f5-demo.md) · [Demo F6](docs/pruebas/05-f6-demo.md) · [Nueva sección](docs/pruebas/06-nueva-seccion.md) · [Demo F7-A](docs/pruebas/07-f7a-demo.md) · [Demo F7-B](docs/pruebas/08-f7b-demo.md) · [Demo F7-C](docs/pruebas/09-f7c-demo.md)
- [Ejemplo exportado](docs/ejemplos/export-ejemplo.html) · [JSON de ejemplo](docs/ejemplos/documento-ejemplo.json)

## Requisitos

- Node.js ≥ 20 (probado en v24.22.0)
- pnpm ≥ 9 (probado en 10.33.0)

## Puesta en marcha

```bash
cd dev
pnpm install
pnpm demo       # demo Vite + React (por defecto http://localhost:5173)
pnpm check      # typecheck + lint + test + build
pnpm e2e        # Playwright (Chromium) — instala el navegador con: pnpm exec playwright install chromium
pnpm ejemplo    # regenera docs/ejemplos/
```

## Uso mínimo en React (monorepo)

```tsx
import { useState } from 'react';
import { ContentBuilder, createDocument } from '@conexys/content-builder';
import type { Document } from '@conexys/content-builder';

export function App() {
  const [document, setDocument] = useState<Document>(() => createDocument());
  return <ContentBuilder value={document} onChange={setDocument} />;
}
```

> Ejemplo completo con bloques, bloque custom y toolbar en `apps/demo/src/main.tsx`. El paquete todavía no está en npm (F8).

## Publicación npm

```bash
npm install @conexys/content-builder react react-dom
```

El paquete público se construye con `pnpm --filter @conexys/content-builder build` y se empaqueta con `pnpm --filter @conexys/content-builder pack`. Incluye `core`, `dom` y `schema` dentro del bundle; las declaraciones internas se copian a `dist/internal/`. Versión publicada: **0.1.0**; `npm publish` se ejecuta solo con OK explícito de Braulio.

## Licencia

MIT © Conexys. Ver [LICENSE](LICENSE).
