# @conexys/content-builder

Editor de contenido HTML con drag & drop (**Documento → Sección → Fila → Columna → Bloque**), escrito desde cero en TypeScript y React, sin jQuery.

> **Estado (29-12-2026):** F0 (investigación) y F1 (motor `schema` + `core` + export HTML) completadas. F2 (renderizador) es el siguiente paso. La capa React y la publicación en npm llegan en F3/F8; el paquete aún **no está en npm**.
>
> Este repositorio es una **reimplementación clean-room** inspirada funcionalmente en un editor comercial de terceros (referencia solo en memoria interna). No se copia código, CSS, iconos ni assets.

## Estructura del repositorio

```
.
├── dev/                  # Desarrollo (monorepo pnpm)
│   ├── packages/
│   │   ├── schema/       # Tipos + Zod + migraciones + registro de bloques
│   │   ├── core/         # Motor puro: comandos, edición, historial, export HTML
│   │   └── react/        # (F3) <ContentBuilder />, hooks y estilos
│   ├── apps/
│   │   └── demo/         # (F2+) playground Vite
│   └── scripts/          # Generador de ejemplos
├── docs/                 # Documentación viva (técnica, usuario, ADRs, pruebas)
└── LICENSE               # MIT
```

## Documentación

- [Índice de documentación](docs/README.md)
- [Roadmap](docs/ROADMAP.md) · [Checklist](docs/CHECKLIST.md)
- [Investigación F0](docs/RESEARCH.md) · [Paridad](docs/PARITY.md)
- [Arquitectura](docs/ARCHITECTURE.md) · [ADRs](docs/ADR/)
- [Documentación técnica](docs/tecnica/core.md) · [Guía de usuario](docs/usuario/guia-usuario.md) · [Guía de integración](docs/usuario/integracion.md)
- [Guía de pruebas locales](docs/pruebas/00-pruebas-locales.md)
- [Ejemplo exportado](docs/ejemplos/export-ejemplo.html) · [JSON de ejemplo](docs/ejemplos/documento-ejemplo.json)

## Requisitos

- Node.js ≥ 20 (probado en v24.22.0)
- pnpm ≥ 9 (probado en 10.33.0)

## Puesta en marcha (desarrollo)

```bash
cd dev
pnpm install
pnpm check      # typecheck + lint + test + build
pnpm ejemplo    # regenera docs/ejemplos/
```

## Licencia

MIT © Conexys. Ver [LICENSE](LICENSE).
