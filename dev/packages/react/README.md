# packages/react — `@conexys/content-builder` (F3–F4)

Capa React del editor: componente controlado, hooks, bloques custom React y UX de edición (toolbar, biblioteca, ajustes, resizer, preview, atajos, drag & drop). Paquete **privado** hasta F8 (npm).

## API principal

```tsx
import { ContentBuilder } from '@conexys/content-builder';

<ContentBuilder
  value={document}
  onChange={setDocument}
  editable
  preview="desktop"
  theme={{ '--ccb-color-accent': '#0f766e' }}
  registry={registry}
  components={{ notice: NoticeBlock }}
/>;
```

- `ContentBuilder` controlado (`value` / `onChange`; `defaultValue` opcional).
- `preview`: `'desktop' | 'tablet' | 'mobile'` (ancho simulado + apilado móvil).
- Hooks: `useContentBuilder`, `useEditorState`, `useEditorSnapshot`.
- Bloques custom: `components` + `registry` (portales React + error boundary).
- Saneado por defecto con **DOMPurify** (navegador); `sanitizeHtml` sustituible.
- Estilos: inyecta `CONTENT_BUILDER_CSS` (`EDITOR_CSS` + `REACT_UI_CSS`) con `injectStyles`.
- Handle por `ref`: `{ editor, domEditor, getSelection(), select() }`.
- Re-exporta utilidades de `core`/`schema`/`dom` (`Editor`, factories, `defineBlock`, `createBlockRegistry`, `renderDocumentToStandaloneHtml`, `defaultSanitizeHtml`, tipos `Document`, `Block`, `PreviewMode`…).
- UX F4: toolbar flotante (mover, duplicar, eliminar, ajustes, asa de arrastre), biblioteca (`＋ Bloque`), panel de ajustes por bloque, resizer de columnas, preview, atajos y drag & drop con `@dnd-kit/core`.

## Peer dependencies

- `react >= 19.0.0`
- `react-dom >= 19.0.0`

## Scripts

```bash
pnpm --filter @conexys/content-builder typecheck
pnpm --filter @conexys/content-builder test
pnpm --filter @conexys/content-builder test:coverage
pnpm --filter @conexys/content-builder build
```

E2E (desde `dev/`): `pnpm e2e` (Playwright/Chromium, 3 tests).

## Documentación

- [docs/tecnica/react.md](../../../docs/tecnica/react.md) — API, valor controlado, UX F4, portales custom, límites.
- [docs/ADR/0006-capa-react.md](../../../docs/ADR/0006-capa-react.md) y [ADR-0007](../../../docs/ADR/0007-ux-edicion-f4.md).
- [docs/usuario/integracion.md](../../../docs/usuario/integracion.md) — guía de uso.
- [docs/pruebas/03-f4-demo.md](../../../docs/pruebas/03-f4-demo.md) — prueba manual y e2e.
