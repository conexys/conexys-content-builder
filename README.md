# @conexys/content-builder

Editor de contenido HTML con drag & drop (**Documento → Sección → Fila → Columna → Bloque**), escrito desde cero en TypeScript y React, sin jQuery.

> **Estado (29-12-2026):** F0 (investigación), F1 (motor `schema` + `core` + export HTML), F2 (renderizador DOM vanilla + demo) y **F3 (capa React)** completadas. F4 (UX de edición: drag & drop, toolbar, resizer, preview) es el siguiente paso. El paquete aún **no está en npm**; se usa desde el monorepo.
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
│   │   └── react/             # @conexys/content-builder: <ContentBuilder />, hooks (F3)
│   ├── apps/
│   │   └── demo/              # Demo Vite + React con bloque custom
│   └── scripts/               # Generador de ejemplos
├── docs/                      # Documentación viva (técnica, usuario, ADRs, pruebas)
└── LICENSE                    # MIT
```

## Documentación

- [Índice de documentación](docs/README.md)
- [Roadmap](docs/ROADMAP.md) · [Checklist](docs/CHECKLIST.md) · [Paridad](docs/PARITY.md)
- [Arquitectura](docs/ARCHITECTURE.md) · [ADRs](docs/ADR/)
- [Documentación técnica](docs/tecnica/core.md) · [Renderizador DOM](docs/tecnica/dom.md) · [Capa React](docs/tecnica/react.md)
- [Guía de usuario](docs/usuario/guia-usuario.md) · [Guía de integración](docs/usuario/integracion.md)
- [Pruebas base](docs/pruebas/00-pruebas-locales.md) · [Demo F2](docs/pruebas/01-f2-demo.md) · [Demo React F3](docs/pruebas/02-f3-demo.md)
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

## Licencia

MIT © Conexys. Ver [LICENSE](LICENSE).
