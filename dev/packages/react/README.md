# packages/react — `@conexys/content-builder` (F3)

Capa React del editor: componente controlado, hooks y bloques custom con componentes React. Paquete **privado** hasta F8 (npm).

## API principal

```tsx
import { ContentBuilder } from '@conexys/content-builder';

<ContentBuilder
  value={document}
  onChange={setDocument}
  editable
  theme={{ '--ccb-color-accent': '#0f766e' }}
/>;
```

- `ContentBuilder` (controlado con `value` / `onChange`; `defaultValue` opcional).
- Hooks: `useContentBuilder`, `useEditorState`, `useEditorSnapshot`.
- Bloques custom: `components={{ notice: NoticeBlock }}` + `registry` con la definición.
- Saneado por defecto con **DOMPurify** (navegador); `sanitizeHtml` sustituible.
- Estilos: inyecta `EDITOR_CSS` una vez (`injectStyles`, por defecto `true`).
- Handle por `ref`: `{ editor, domEditor, getSelection(), select() }`.
- Re-exporta utilidades de `core` y `schema` (`Editor`, factories, `defineBlock`, `createBlockRegistry`, `builtinBlocks`, tipos `Document`, `Block`, etc.).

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

## Documentación

- [docs/tecnica/react.md](../../../docs/tecnica/react.md) — API, valor controlado, portales custom, límites.
- [docs/ADR/0006-capa-react.md](../../../docs/ADR/0006-capa-react.md) — decisión de arquitectura.
- [docs/usuario/integracion.md](../../../docs/usuario/integracion.md) — guía de uso.
- [docs/pruebas/02-f3-demo.md](../../../docs/pruebas/02-f3-demo.md) — prueba manual de la demo.
