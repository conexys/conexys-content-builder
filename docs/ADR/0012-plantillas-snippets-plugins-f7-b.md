# ADR-0012 — F7-B: plantillas, snippets y API de plugins

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Ditto (técnica), Braulio (plan F7 por fases)

## Contexto

Tras F7-A, F7-B debía cubrir la reutilización de contenido (plantillas de página, plantillas propias y snippets) y abrir el editor a extensiones de terceros mediante una API de plugins (`registerBlock`, `registerAction`, hooks y eventos públicos), con guía y ejemplo en la demo.

## Decisión

### 1. Plantillas de página y propias (`templates.ts`)

- **`TemplateDefinition`** `{ id, name, description?, document }` y **`TemplateAdapter`** `{ list(), save?(template), remove?(id) }`.
- **`BUILTIN_TEMPLATES`** incluye dos plantillas listas para usar:
  - **Landing básica**: hero (título, texto, botón) + tres columnas de beneficios.
  - **Página de contacto**: texto de presentación + formulario de contacto.
- **`createLocalTemplateAdapter(storageKey = 'ccb-user-templates-v1')`** guarda las plantillas propias en `localStorage` y mantiene un array en memoria si el almacenamiento no está disponible. Al leer valida cada documento con `validateDocument`; las entradas corruptas se descartan.
- **`cloneDocument(document)`** hace una copia profunda para que aplicar/guardar no comparta referencias mutables.
- `ContentBuilderProps.templateAdapter` permite inyectar otro backend; si falta se usa el adaptador local.

### 2. Snippets (`snippets.ts`)

- **`SnippetDefinition`** `{ id, name, description?, block }`: un snippet es un bloque con props reutilizables.
- **`SnippetAdapter`** `{ list(), save?(snippet), remove?(id) }`; `createLocalSnippetAdapter(storageKey = 'ccb-user-snippets-v1')` con el mismo patrón `localStorage` + memoria.
- **`loadSnippets(source)`** acepta:
  - array de snippets, texto JSON, o URL `http(s)://` que devuelva JSON;
  - forma raíz `[...]` o `{ snippets: [...] }`;
  - valida cada bloque con `blockSchema` y descarta entradas inválidas.
- Al insertar un snippet se usa `editor.insertBlock(columnId, block.type, { props, meta })`: el motor genera IDs nuevos y valida props contra el registro. El bloque insertado queda seleccionado.

### 3. UI de plantillas y snippets (`TemplatesModal.tsx`)

- Botón **Plantillas** en `.ccb-add-actions` (junto a `＋ Bloque` y `＋ Sección`); abre un `Modal` con pestañas **Plantillas** / **Snippets**.
- **Plantillas**:
  - lista de incorporadas y propias; selección con vista previa (`renderDocumentToHtml` con el saneador configurado, renderizada con `dangerouslySetInnerHTML` solo tras sanear);
  - **Aplicar plantilla**: `editor.replaceDocument(cloneDocument(template.document))`, limpia selección y cierra el modal; es un único `document/replace`, por lo que **deshacer** restaura el documento anterior;
  - **Guardar documento actual**: guarda una plantilla propia con nombre; **Eliminar plantilla** solo para plantillas propias;
  - errores de adaptadores o de aplicación se muestran en el modal (`role="alert"`).
- **Snippets**:
  - lista de snippets guardados con **Insertar {nombre}** y **Eliminar {nombre}**;
  - **Guardar bloque seleccionado**: usa el bloque seleccionado (si no hay, el aviso «Selecciona un bloque…» y el botón queda deshabilitado);
  - al guardar/insertar se refresca la lista; insertar cierra el modal y selecciona el bloque nuevo.
- Todos los textos y aria-labels pasan por i18n (es/en).

### 4. API de plugins (`plugins.ts`)

- **`PluginDefinition`** `{ id, blocks?, components?, actions? }`; `definePlugin` solo da tipado.
- **`PluginAction`** `{ id, label, title?, icon?, isEnabled?, run(context) }`; `PluginActionContext` `{ editor, document, selection }`.
- **`PluginRegistry`**: `registerBlock(definition, component?)`, `registerComponent(type, component)`, `registerAction(action)`, `apply(plugin)`, getters `blocks`/`components`/`actions` y `clear()`; rechaza bloques/acciones duplicados.
- **Registro global**: `defaultPluginRegistry`, `registerBlock`, `registerAction`, `registerPlugin`, `resetPlugins`.
- `ContentBuilderProps.plugins` acepta plugins declarativos; se combinan con el registro global (sin duplicar tipos/acciones). Los bloques de plugin se añaden al `BlockRegistry` si no existen en el registro base; los componentes se mezclan con `components` (prop gana) y las acciones aparecen en la toolbar contextual cuando hay selección.
- **Hooks/eventos**: se mantienen `onChange`/`onSelect` de `ContentBuilderProps` y `editor.subscribe` del `Editor`; los plugins reciben `editor`, `document` y `selection` en sus acciones.
- La demo registra `demoPlugin` con la acción **Insertar aviso plugin** que inserta un bloque HTML en la primera columna.

### 5. Pruebas

- **React** 114 tests (+13 en `f7b.test.tsx`):
  - utilidades: plantillas incorporadas/clonado, adaptador local de plantillas y snippets (upsert, lectura corrupta), `loadSnippets` (array, JSON, `{snippets}`, URL, error HTTP);
  - UI plantillas: aplicar plantilla + vista previa + undo; guardar/eliminar plantilla propia; error de adaptador;
  - UI snippets: guardar/insertar/eliminar; deshabilitado sin selección;
  - plugins: plugin por prop (bloque + componente + acción + contexto), registro global con `registerBlock`/`registerAction`/`resetPlugins`, `PluginRegistry` completo (duplicados, `apply`, `clear`).
- **Resto**: schema 25, core 86, dom 46; total **271** tests. **E2E** 8 tests (nuevo F7-B: plantilla, snapshots/undo, snippet y acción de plugin).
- **Cobertura**: schema 97,94 % / 98,58 % líneas; core 96,63 % / 98,32 %; dom 91,6 % / 96,93 %; react 88,45 % statements / 80,22 % ramas / 95,52 % funciones / 92,86 % líneas. `pnpm check`, `pnpm test:coverage` y `pnpm e2e` en verde.

### 6. Demo y documentación

- Demo **F7-B**: botón `Plantillas` (modal con pestañas), `demoPlugin` en la toolbar y textos actualizados.
- Documentación: este ADR, `pruebas/08-f7b-demo.md`, actualización de CHECKLIST/ROADMAP/PARITY/ARCHITECTURE, docs técnicas, guías, READMEs y memoria.

## Alternativas consideradas

1. **Plantillas solo como JSON estático en el consumidor**: se incluyen dos plantillas válidas de serie y un adaptador local; el consumidor puede sustituir el adaptador por su backend.
2. **Aplicar plantilla insertando comandos bloque a bloque**: genera muchos pasos de historial y validaciones parciales; `document/replace` es atómico y deshacible.
3. **Snippets multi-bloque/sección**: se limita a un bloque por snippet en F7-B; las plantillas cubren páginas completas y las secciones se pueden guardar como plantilla propia.
4. **Cargar snippets solo desde archivo**: `loadSnippets` acepta array/JSON/URL y el adaptador local cubre persistencia; sin input de archivo en la UI.
5. **Plugins como estado React local**: el registro global + `plugins` prop permite `registerBlock`/`registerAction` con los nombres pedidos y también composición declarativa.
6. **Acciones de plugin fuera de la toolbar**: se integran en la toolbar contextual con `isEnabled` y contexto de documento/selección; acciones globales sin selección quedan para una futura barra de aplicación.

## Consecuencias

- **Positivas:** plantillas listas y propias con vista previa, snippets reutilizables, API de plugins con registro global/declarativo, ejemplo funcional, 271 tests y 8 e2e verdes.
- **Límites:** snippets de un solo bloque; sin miniaturas de plantilla; sin control de versiones de plantillas/snippets; `loadSnippets` descarta entradas inválidas en silencio; plugins y componentes se fijan al montar (registro global debe poblarse antes de renderizar o usar `plugins`); acciones de plugin solo visibles con selección; sin `registerHook` adicional (se usan `onChange`/`onSelect` y `editor.subscribe`); sin carga desde fichero en UI.
- **Revisión:** F7-C (accesibilidad completa, teclado/axe y extras de contenido) y F8 (npm/CI).
