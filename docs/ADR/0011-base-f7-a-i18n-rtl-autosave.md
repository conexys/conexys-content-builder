# ADR-0011 — F7-A: i18n, RTL, autosave, foco y atajos

- **Estado:** Aceptado
- **Fecha:** 29-12-2026
- **Decisores:** Ditto (técnica), Braulio (plan F7 por fases)

## Contexto

Braulio aprobó dividir F7 en tres fases: **F7-A** (base de producto), **F7-B** (plantillas y plugins) y **F7-C** (accesibilidad completa y extras). F7-A debía aportar i18n es/en, RTL, autosave con adaptador, modal con gestión de foco y atajos configurables sin tocar aún la API de plugins ni las plantillas.

## Decisión

### 1. i18n es/en

- Nuevo módulo `packages/react/src/i18n.tsx`:
  - `Locale = 'es' | 'en'`; catálogos `esMessages`/`enMessages` con claves planas (`library.title`, `toolbar.moveUp`, `settings.fieldN`, `block.text`…);
  - `createTranslator(locale, overrides)` con interpolación `{nombre}`; `I18nProvider` + `useT()` (contexto; español por defecto si no hay provider);
  - `Messages = Record<MessageKey, string>` y exportación de `esMessages`/`enMessages`.
- `ContentBuilderProps` gana `locale?: Locale` y `messages?: Partial<Messages>` (sobrescritura parcial). El provider envuelve todo el árbol del editor.
- Se traducen todos los textos visibles y `aria-label`/`title`/`placeholder` de: `ContentBuilder`, `SettingsPanel`, `RichTextToolbar`, `AssetField`, `MediaPicker`, `ColorPicker`, `IconPicker`, `Modal`, `dnd` y diálogos de sección/biblioteca. Las etiquetas de los 19 bloques incorporados se traducen con `builtinBlockMessageKeys` (los bloques custom mantienen su `label`).
- Placeholders de edición inline: `DomEditorOptions.placeholders` y `DomEditor.setPlaceholders()`; `ContentBuilder` pasa `t('editor.textPlaceholder')`/`t('editor.headingPlaceholder')`. Al cambiar `locale` se actualizan sin remontar.
- Los valores por defecto de contenido nuevo en formularios/paneles también usan el catálogo (`Nuevo campo`, `Nueva tarjeta`, etc.). Los datos ya guardados no se traducen.

### 2. RTL

- `ContentBuilderProps.dir?: 'ltr' | 'rtl'`; si se omite se usa `document.meta.direction` (nueva propiedad opcional aditiva en `documentMetaSchema`).
- `dir` se aplica al wrapper `.ccb-react-root` y `DomEditor` lo aplica a `.ccb-document` (`DomEditorOptions.dir`, `setDir()`); el export lo emite:
  - `renderDocumentToHtml(..., { dir })` añade `dir` a `.ccb-document` (por defecto `meta.direction`);
  - `renderDocumentToStandaloneHtml` añade `dir` también a `<html>`.
- CSS base pasa a propiedades lógicas donde importa: `padding-inline-start`, `border-inline-start`, `margin-inline`, `text-align: start` en listas, citas, imágenes y tablas. Las columnas/flex ya siguen `dir`; toolbar, resizer y DnD usan coordenadas medidas del DOM (no dependen de `left` lógico).
- La demo añade checkbox RTL y el export respeta la dirección.

### 3. Autosave adapter

- Nuevo módulo `packages/react/src/autosave.ts`: `AutosaveAdapter { save(document, meta); delayMs? }`, `AutosaveMeta { revision, source, command?, signal }`, `AutosaveState { status, revision, error? }`, `DEFAULT_AUTOSAVE_DELAY_MS = 800`.
- Props: `autosaveAdapter?: AutosaveAdapter`, `onAutosaveStatus?: (state) => void`.
- Implementación en `ContentBuilder`: suscripción a `Editor`; debounce por `delayMs`; estados `pending → saving → saved/error`; cambios mientras se guarda quedan pendientes y se programan al terminar; `AbortSignal` al desmontar; no guarda en el montaje inicial ni durante sincronización de `value` externo; undo/redo internos sí guardan.
- Sin adaptador no se hace nada. La demo usa un adaptador de ejemplo con debounce y `localStorage`, y muestra el estado en la topbar.

### 4. Modal, foco y atajos

- `Modal`: guarda el elemento enfocado al abrir, enfoca el primer control, atrapa `Tab`/`Shift+Tab`, restaura el foco al cerrar y usa una pila (`modalStack` + `hasOpenModal()`) para que `Escape` cierre solo el modal superior. `ContentBuilder` consulta `hasOpenModal()` antes de gestionar `Escape` global.
- Nuevo `shortcuts.ts`: `ShortcutsConfig` (`undo`, `redo`, `redoAlt`, `duplicate`, `delete`, `escape`), `resolveShortcuts`, `matchesShortcut` y `DEFAULT_SHORTCUTS` (`Mod+Z`, `Mod+Shift+Z`, `Mod+Y`, `Mod+D`, `Delete|Backspace`, `Escape`).
- `ContentBuilderProps.shortcuts?: ShortcutsConfig`; `null` desactiva un atajo; se puede remapear con `Mod`, `Ctrl`, `Meta`, `Shift`, `Alt` y tecla. La coincidencia es estricta con modificadores. Los atajos se ignoran dentro de inputs/contenteditable.
- Se mantiene `Escape` en `DomEditor` para confirmar/salir de edición inline; el modal superior tiene prioridad.

### 5. API exportada

Desde `@conexys/content-builder`: `I18nProvider`, `createTranslator`, `esMessages`, `enMessages`, `builtinBlockMessageKeys` (interno re-exportado si se necesita), `DEFAULT_AUTOSAVE_DELAY_MS`, `DEFAULT_SHORTCUTS`, `matchesShortcut`, `resolveShortcuts` y los tipos `Locale`, `MessageKey`, `Messages`, `Translate`, `AutosaveAdapter`, `AutosaveMeta`, `AutosaveState`, `AutosaveStatus`, `ShortcutsConfig`, `ResolvedShortcuts`; los props nuevos de `ContentBuilderProps`.

### 6. Pruebas

- **Schema** 25 tests (+1: `meta.direction` válido/inválido).
- **Core** 86 (+2: `dir` en fragmento/standalone y ausencia sin dirección).
- **DOM** 46 (+2: `setDir` y placeholders traducidos/actualizables).
- **React** 101 (+10 en `f7a.test.tsx`): locale en/Catálogo/override, SettingsPanel con provider, RTL por prop y `meta.direction`, autosave (debounce, estados, error, sin adaptador), atajos remapeados/desactivados, Modal con focus trap y restauración.
- **E2E** 7 tests; el nuevo cambia a inglés, activa RTL, inserta un bloque y espera estado `saved` de autosave.
- **Cobertura**: schema 97,94 % statements / 98,58 % líneas; core 96,63 % / 98,32 %; dom 91,6 % / 96,93 %; react 88,63 % / 80,53 % ramas / 95,29 % funciones / 92,72 % líneas. `pnpm check`, `pnpm test:coverage` y `pnpm e2e` en verde.

### 7. Demo y documentación

- Demo **F7-A**: selector de idioma, checkbox RTL, estado de autosave y adaptador de ejemplo; topbar/título actualizados; export con `dir`.
- Documentación: este ADR, `pruebas/07-f7a-demo.md` y actualización de CHECKLIST/ROADMAP/PARITY/ARCHITECTURE, docs técnicas, guías y READMEs.

## Alternativas consideradas

1. **i18n con claves anidadas y librería externa**: se opta por catálogos planos sin dependencias; suficiente para es/en y fácil de sobrescribir.
2. **Traducir solo botones y dejar etiquetas de bloques en español**: incoherente en inglés; se traducen también las 19 etiquetas incorporadas.
3. **RTL solo con `direction: rtl` en el documento**: no llega al `<html>` exportado ni a props; se propaga `dir` por prop/meta/export y se usan propiedades lógicas.
4. **Autosave con `setState` y timeout dentro del componente**: se aísla en interfaces y suscripción al `Editor`; el consumidor decide backend y política.
5. **Modal sin pila**: `Escape` cerraba todos los modales anidados; la pila limita al superior.
6. **Atajos fijos en código**: se parametrizan para integrarlo en apps con sus propios atajos.

## Consecuencias

- **Positivas:** UI en español e inglés sin dependencias; RTL funcional en editor y export; autosave desacoplado con estados; modal accesible con foco gestionado; atajos configurables y documentados; 258 tests y 7 e2e en verde.
- **Límites:** i18n sin pluralización avanzada/fechas; `dir` no reordena columnas por sí solo en diseños con estilos propios; los estilos de padding de sección siguen siendo físicos (top/right/bottom/left); autosave sin reintentos/backoff y no guarda cambios externos de `value`; modal sin `inert` en el fondo; atajos solo combinaciones simples; DnD por teclado y auditoría axe siguen en F7-C.
- **Revisión:** F7-B (plantillas/plugins) y F7-C (accesibilidad completa y extras).
