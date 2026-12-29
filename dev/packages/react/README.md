# packages/react — `@conexys/content-builder` (F3–F7-C)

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
- UX F4/F5: toolbar flotante, biblioteca (`＋ Bloque`, 19 bloques, búsqueda/categorías/favoritos), panel de ajustes, resizer, preview, atajos y drag & drop con `@dnd-kit/core`.
- F6: `uploadAdapter`/`mediaLibrary` (interfaces `UploadAdapter`, `MediaLibrary`, `AssetItem`), toolbar de texto rico (`RichTextToolbar`), pickers de color/icono, `Modal` reutilizable, formularios declarativos y saneado DOMPurify con tests XSS.
- F7-A: `locale`/`messages` (i18n es/en), `dir` RTL, `autosaveAdapter`/`onAutosaveStatus`, `Modal` con focus trap y `shortcuts` configurables.
- F7-B: plantillas (`BUILTIN_TEMPLATES`, `templateAdapter`), snippets (`snippetAdapter`, `loadSnippets`), modal `Plantillas` y API de plugins (`definePlugin`, `PluginRegistry`, `registerBlock`/`registerAction`/`registerPlugin`/`resetPlugins`, `plugins`).
- F7-C: `KeyboardSensor`/navegación por teclado, `aria-live`, búsqueda/reemplazo (`findDocumentText`/`replaceDocumentText`), bloque `embed`, `icon.src`, pegado HTML limpio (en `dom`) y auditoría axe en e2e.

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

E2E (desde `dev/`): `pnpm e2e` (Playwright/Chromium, 9 tests, incluida auditoría axe).

## Documentación

- [docs/tecnica/react.md](../../../docs/tecnica/react.md) — API, valor controlado, UX F4/F5/F6, assets, texto rico, portales custom y límites.
- [docs/ADR/0006-capa-react.md](../../../docs/ADR/0006-capa-react.md), [ADR-0007](../../../docs/ADR/0007-ux-edicion-f4.md), [ADR-0008](../../../docs/ADR/0008-biblioteca-bloques-f5.md) y [ADR-0009](../../../docs/ADR/0009-recursos-texto-rico-f6.md).
- [docs/usuario/integracion.md](../../../docs/usuario/integracion.md) — guía de uso.
- [docs/pruebas/09-f7c-demo.md](../../../docs/pruebas/09-f7c-demo.md) — prueba manual y e2e (F7-B en [08-f7b-demo.md](../../../docs/pruebas/08-f7b-demo.md); F4 en [03-f4-demo.md](../../../docs/pruebas/03-f4-demo.md)).
