# @conexys/content-builder

Editor de contenido HTML con bloques y **drag & drop** para React. Construye y edita páginas o secciones como un árbol **Documento → Sección → Fila → Columna → Bloque**, guarda el documento como JSON y exporta HTML limpio y autocontenido.

- TypeScript estricto, ESM, React 19+.
- Sin jQuery. Solo dependencias ligeras (`@dnd-kit/core`, `dompurify`, `zod`).
- 20 bloques incorporados (texto, títulos, imagen, botón, lista, cita, vídeo, audio, embed, icono/SVG, formulario, tabla, tarjetas, cifras, acordeón, pestañas, HTML…).
- Texto rico, gestión de recursos desacoplada, plantillas y snippets, plugins, i18n es/en, RTL, autosave, accesibilidad con teclado/ARIA y auditoría axe en la demo.

## Instalación

```bash
npm install @conexys/content-builder react react-dom
# solo si vas a declarar bloques custom con Zod:
npm install zod
```

Peer dependencies: `react >= 19` y `react-dom >= 19`.

## Uso mínimo

```tsx
import { useState } from 'react';
import { ContentBuilder, createDocument } from '@conexys/content-builder';
import type { Document } from '@conexys/content-builder';

export function App() {
  const [document, setDocument] = useState<Document>(() => createDocument());
  return <ContentBuilder value={document} onChange={setDocument} />;
}
```

- `value` / `onChange` es el modo controlado; `defaultValue` existe para uso no controlado.
- `editable` (por defecto `true`) alterna edición/presentación; con `false` es **modo solo lectura**.
- `preview` acepta `'desktop' | 'tablet' | 'mobile'`.
- `theme` aplica variables CSS al documento; `className` / `style` van al wrapper.
- `locale` (`'es' | 'en'`) y `messages` traducen o sobrescriben la UI.
- `dir` (`'ltr' | 'rtl'`) o `document.meta.direction` activan RTL.
- `autosaveAdapter` + `onAutosaveStatus` añaden autoguardado con debounce.
- `uploadAdapter` / `mediaLibrary` conectan subida y biblioteca de medios.
- `templateAdapter` / `snippetAdapter` sustituyen el almacenamiento local por tu backend.
- `shortcuts` permite remapear o desactivar atajos.

## Exportar HTML

```ts
import {
  defaultSanitizeHtml,
  renderDocumentToStandaloneHtml,
} from '@conexys/content-builder';

const html = renderDocumentToStandaloneHtml(document, {
  sanitizeHtml: defaultSanitizeHtml,
  title: 'Mi página',
});
```

El HTML de bloques de texto se sanea con DOMPurify por defecto; puedes sustituirlo con `sanitizeHtml`.

## Bloques custom

```tsx
import { z } from 'zod';
import {
  ContentBuilder,
  builtinBlocks,
  createBlockRegistry,
  defineBlock,
} from '@conexys/content-builder';
import type { BlockComponentProps } from '@conexys/content-builder';

const notice = defineBlock({
  type: 'notice',
  label: 'Aviso',
  category: 'advanced',
  propsSchema: z.strictObject({ tone: z.enum(['info', 'warn']).optional(), text: z.string() }),
  defaultProps: { tone: 'info', text: '' },
});

function Notice({ block, updateProps, selected, editable }: BlockComponentProps) {
  const text = typeof block.props.text === 'string' ? block.props.text : '';
  return (
    <aside className={selected ? 'notice is-selected' : 'notice'}>
      {text}
      <button disabled={!editable} onClick={() => updateProps({ tone: 'warn' })}>
        Cambiar tono
      </button>
    </aside>
  );
}

const registry = createBlockRegistry(...builtinBlocks, notice);
<ContentBuilder value={document} onChange={setDocument} registry={registry} components={{ notice: Notice }} />;
```

Los componentes custom se renderizan por portal dentro del bloque, con error boundary aislado. El export HTML usa el renderer que pases a `renderDocumentToHtml` (o un placeholder si no hay renderer).

## Plugins

```ts
import { definePlugin, registerAction, registerBlock } from '@conexys/content-builder';

registerAction({
  id: 'count-sections',
  label: 'Contar secciones',
  icon: '★',
  run: ({ document }) => console.log(document.sections.length),
});

// También: registerBlock(definición, componente), plugins={[definePlugin(...)]},
// PluginRegistry, registerPlugin y resetPlugins.
```

Las acciones reciben `{ editor, document, selection }` y aparecen en la toolbar contextual cuando hay selección. Ver la guía de plugins en el repositorio.

## Recursos, plantillas y snippets

- `uploadAdapter: { upload(file, { kind }) => Promise<string | AssetItem>; accept?; maxSizeBytes? }`
- `mediaLibrary: { list({ kind }?) => Promise<AssetItem[]> }`
- Plantillas incorporadas (`BUILTIN_TEMPLATES`) y propias con `templateAdapter`; por defecto `localStorage` (`ccb-user-templates-v1`).
- Snippets con `snippetAdapter` (`ccb-user-snippets-v1`); `loadSnippets` acepta array, JSON o URL.
- El botón **Plantillas** abre el modal de plantillas y snippets; **Buscar** abre búsqueda/reemplazo.

## Documentación

- [Repositorio y guías](https://github.com/conexys/conexys-content-builder)
- [Guía de integración](https://github.com/conexys/conexys-content-builder/blob/main/docs/usuario/integracion.md)
- [Guía de plugins](https://github.com/conexys/conexys-content-builder/blob/main/docs/tecnica/plugins.md)
- [Accesibilidad](https://github.com/conexys/conexys-content-builder/blob/main/docs/tecnica/accesibilidad.md)
- [Roadmap](https://github.com/conexys/conexys-content-builder/blob/main/docs/ROADMAP.md)

## Licencia

MIT © Conexys.
