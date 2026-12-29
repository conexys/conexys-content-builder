# @conexys/content-builder

Editor de contenido HTML con drag & drop (**Documento → Sección → Fila → Columna → Bloque**), escrito desde cero en TypeScript y React, sin jQuery.

> **Estado (29-12-2026):** F0 (investigación), F1 (motor `schema` + `core` + export HTML) y F2 (renderizador DOM vanilla + demo) completadas. F3 (capa React) es el siguiente paso. El paquete aún **no está en npm**.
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
│   │   └── react/             # (F3) <ContentBuilder />, hooks y estilos
│   ├── apps/
│   │   └── demo/              # Demo Vite (sin React todavía)
│   └── scripts/               # Generador de ejemplos
├── docs/                      # Documentación viva (técnica, usuario, ADRs, pruebas)
└── LICENSE                    # MIT
```

## Documentación

- [Índice de documentación](docs/README.md)
- [Roadmap](docs/ROADMAP.md) · [Checklist](docs/CHECKLIST.md)
- [Investigación F0](docs/RESEARCH.md) · [Paridad](docs/PARITY.md)
- [Arquitectura](docs/ARCHITECTURE.md) · [ADRs](docs/ADR/)
- [Documentación técnica](docs/tecnica/core.md) · [Renderizador DOM](docs/tecnica/dom.md)
- [Guía de usuario](docs/usuario/guia-usuario.md) · [Guía de integración](docs/usuario/integracion.md)
- [Pruebas F0/F1](docs/pruebas/00-pruebas-locales.md) · [Pruebas F2 (demo)](docs/pruebas/01-f2-demo.md)
- [Ejemplo exportado](docs/ejemplos/export-ejemplo.html) · [JSON de ejemplo](docs/ejemplos/documento-ejemplo.json)

## Requisitos

- Node.js ≥ 20 (probado en v24.22.0)
- pnpm ≥ 9 (probado en 10.33.0)

## Puesta en marcha

```bash
cd dev
pnpm install
pnpm demo       # abre la demo Vite (por defecto http://localhost:5173)
pnpm check      # typecheck + lint + test + build
pnpm ejemplo    # regenera docs/ejemplos/
```

## Licencia

MIT © Conexys. Ver [LICENSE](LICENSE).
