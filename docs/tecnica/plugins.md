# Guía de plugins — `@conexys/content-builder` (F7-B)

_Actualizada: 29-12-2026_

Guía para extender el editor con bloques, componentes, acciones de toolbar y hooks.

## 1. Registro global

Registra antes de montar `<ContentBuilder />`:

```tsx
import { z } from 'zod';
import {
  ContentBuilder,
  builtinBlocks,
  createBlockRegistry,
  defineBlock,
  definePlugin,
  registerAction,
  registerBlock,
  resetPlugins,
} from '@conexys/content-builder';
import type { BlockComponentProps, PluginActionContext } from '@conexys/content-builder';

const badge = defineBlock({
  type: 'badge',
  label: 'Insignia',
  category: 'basic',
  description: 'Etiqueta reutilizable',
  propsSchema: z.strictObject({ text: z.string() }),
  defaultProps: { text: 'Nuevo' },
});

function Badge({ block }: BlockComponentProps) {
  return <span className="badge">{String(block.props.text)}</span>;
}

registerBlock(badge, Badge);
registerAction({
  id: 'count-sections',
  label: 'Contar secciones',
  title: 'Muestra el número de secciones',
  icon: '★',
  run: ({ document }: PluginActionContext) => {
    console.log(`Secciones: ${document.sections.length}`);
  },
});

<ContentBuilder value={document} onChange={setDocument} />;
```

- `registerBlock(definición, componente?)` añade el bloque (y opcionalmente su componente React) al registro global; aparece en la biblioteca y en el export con su renderer/placeholder.
- `registerAction(acción)` añade un botón a la toolbar contextual cuando hay selección; `isEnabled(context)` decide si está habilitado.
- `resetPlugins()` vacía el registro global (útil en tests/remontajes).
- El registro global se lee al montar `ContentBuilder`; para cambios en caliente usa `plugins` (abajo) o remonta con `key`.

## 2. Plugins declarativos (`plugins` prop)

```tsx
import { definePlugin, builtinBlocks, createBlockRegistry } from '@conexys/content-builder';

const plugin = definePlugin({
  id: 'mi-plugin',
  blocks: [badge],
  components: { badge: Badge },
  actions: [
    {
      id: 'insert-note',
      label: 'Insertar aviso',
      icon: '✦',
      run: ({ editor, document }) => {
        const column = document.sections[0]?.rows[0]?.columns[0];
        if (!column) return;
        editor.insertBlock(column.id, 'html', {
          props: { html: '<aside class="aviso">Aviso del plugin</aside>' },
        });
      },
    },
  ],
});

const registry = createBlockRegistry(...builtinBlocks, badge);
<ContentBuilder value={document} registry={registry} components={{ badge: Badge }} plugins={[plugin]} />;
```

- `blocks` se añaden al registro base si su tipo no existe; `components` se mezclan con `components` prop (la prop gana); `actions` se añaden a la toolbar.
- Puedes usar `PluginRegistry` directamente como registro propio (`pluginRegistry`/`registry`) o como contenedor de plugins.
- `PluginActionContext` entrega `{ editor, document, selection }`; `selection` es `DomSelection | null`. Lanza errores solo si son de dominio (`CommandError` se ignoran en la toolbar).
- Los plugins se fijan al montar: cambia `plugins` y remonta si necesitas re-registrar (los componentes custom se renderizan con portales y error boundary).

## 3. Hooks y eventos

- `onChange(document, event)` y `onSelect(selection)` en `ContentBuilderProps`.
- `editor.subscribe(listener)` en el `Editor` recibe `EditorChangeEvent` (`source`, `command`, `revision`, `canUndo`, `canRedo`, `previousDocument`).
- `useContentBuilder({ initialDocument, registry })` para uso headless.
- `onEditorReady(editor, domEditor)` al montar el adaptador DOM.

## 4. Límites conocidos

- Sin `registerHook` adicional: usa `onChange`/`onSelect` o `editor.subscribe`.
- Las acciones solo aparecen cuando hay una selección; no hay barra global de aplicación.
- Los bloques de plugin usan el placeholder `ccb-react-block-root` en el export salvo que se pase un renderer HTML a `renderDocumentToHtml`.
- Sin carga dinámica de plugins ni sandbox de código de terceros.
