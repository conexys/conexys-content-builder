# Pruebas de F7-A — i18n, RTL, autosave y accesibilidad básica

_Actualizada: 29-12-2026_

Guía para probar F7-A en la demo: idioma inglés, dirección RTL, autosave con debounce, foco de modales y atajos.

## 1. Arrancar la demo

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm demo
```

Abre `http://localhost:5173` (o la URL Network). Topbar esperada: «content-builder · **demo F7-A · React**», botones **Deshacer/Rehacer/Exportar HTML**, preview, **Modo edición**, selector **Idioma**, checkbox **RTL** y estado **autosave**.

## 2. Checklist manual

### 2.1 i18n es/en
- [ ] Con **Idioma = Español**, la biblioteca muestra «Biblioteca de bloques», «Buscar bloques…», «Todas las categorías», «★ Favoritos» y nombres de bloque en español.
- [ ] Cambia **Idioma** a **English**: la barra `＋ Bloque` pasa a `＋ Block`, la sección a `＋ Section`, la biblioteca a «Block library», «Search blocks…», «All categories», «★ Favorites» y los bloques a «Text», «Heading», «Image»…
- [ ] Con un bloque de texto vacío, su placeholder es «Write some text…» (en español «Escribe un texto…»); cambia el idioma y el placeholder se actualiza sin remontar el documento.
- [ ] Selecciona un texto: la barra rica muestra «Text formatting», «Bold», «Italic», «Underline», «Bulleted list», «Numbered list», «Block format», «Text color», «Link»…
- [ ] Selecciona una imagen y pulsa ⚙: el modal muestra «Settings · image», «Image URL», «Alternative text», «Caption», «Close settings»; los campos de assets muestran «Upload»/«Library».
- [ ] La biblioteca de medios muestra «Media library», «Search by name or URL…», «No assets available.» y el botón de elegir con el nombre del recurso.
- [ ] El bloque HTML muestra el aviso de saneado en inglés; los formularios de `form`, `table`, `cards`, `stats`, `accordion` y `tabs` muestran sus etiquetas y botones en inglés.
- [ ] Vuelve a **Español**: todos los textos anteriores se muestran de nuevo en español.
- [ ] (Integración) `messages={{ 'toolbar.delete': 'Borrar bloque' }}` sobrescribe solo esa etiqueta (ver tests unitarios y guía de integración).

### 2.2 RTL
- [ ] Activa **RTL**: el documento (`[data-ccb-document]`/`.ccb-document`) y el wrapper tienen `dir="rtl"`.
- [ ] Las columnas de una fila con 2+ columnas se invierten visualmente; las listas y citas alinean su sangría a la derecha; las tablas alinean el texto al inicio lógico.
- [ ] La toolbar sigue apareciendo sobre el nodo seleccionado; el resizer entre columnas y el drag & drop siguen funcionando.
- [ ] Exporta HTML: el archivo contiene `<html ... dir="rtl">` y `<div class="ccb-document" dir="rtl">`.
- [ ] Desactiva **RTL**: vuelve a `ltr`/sin `dir`.
- [ ] (Integración) Un documento con `meta.direction: 'rtl'` activa RTL sin pasar la prop `dir`; `dir="ltr"` la sobrescribe.

### 2.3 Autosave
- [ ] Con la demo recién abierta, el estado muestra `autosave: idle`.
- [ ] Añade un bloque o edita un texto: el estado pasa por `pending` → `saving` → `saved` en ~400 ms (debounce 300 ms + guardado 100 ms).
- [ ] Haz dos cambios seguidos muy rápidos: solo se guarda el último documento (el estado `saved` muestra la revisión final).
- [ ] En DevTools → Application → Local Storage, la clave `ccb-demo-autosave` contiene el documento JSON actualizado.
- [ ] Deshacer/Rehacer disparan también un autosave (los cambios internos se guardan).
- [ ] Cambiar `Idioma` o `RTL` no dispara un guardado por sí solo (no cambia el documento).
- [ ] (Integración) Si `save` falla, el estado pasa a `error` y el error se expone en `onAutosaveStatus`; sin `autosaveAdapter` no hay llamadas ni estados.

### 2.4 Modal, foco y atajos
- [ ] Abre ⚙ en un bloque: el foco entra en el modal (primer control); pulsa `Tab` repetidamente y comprueba que el foco no sale del modal; `Shift+Tab` hace el ciclo inverso.
- [ ] Cierra con ×, `Escape` o clic en el fondo: el foco vuelve al botón ⚙ que abrió el panel.
- [ ] Con el modal de ajustes abierto, abre **Biblioteca** (dentro de un campo de imagen): se apila otro modal; `Escape` cierra **solo** la biblioteca de medios y el panel de ajustes sigue abierto; un segundo `Escape` cierra ajustes.
- [ ] `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`/`Y`, `Ctrl/Cmd+D`, `Delete`/`Backspace` y `Escape` siguen funcionando fuera de inputs.
- [ ] (Integración) Con `shortcuts={{ delete: 'Mod+Backspace', duplicate: 'Mod+Shift+D', undo: null }}`, `Delete` no borra, `Ctrl/Cmd+Backspace` sí, `Ctrl/Cmd+D` no duplica y `Ctrl/Cmd+Z` no deshace.
- [ ] (Integración) `Modal` acepta `closeLabel` traducido y `Escape` solo cierra el modal superior.

### 2.5 Regresión F4–F6.1
- [ ] Toolbar contextual, biblioteca (19 bloques + custom), búsqueda/categorías/favoritos, ajustes declarativos, texto rico, recursos, pickers, drag & drop, resizer, preview, exportación, bloque custom y `＋ Sección` siguen funcionando.

## 3. E2E automático

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm e2e
```

**Esperado:** **8 tests** en verde (Chromium; el 8.º es F7-B, ver [08-f7b-demo.md](08-f7b-demo.md)). El de F7-A cambia a inglés, activa RTL, inserta un bloque y espera `autosave: saved`. Si falta el navegador: `pnpm exec playwright install chromium`.

## 4. Comprobación completa

```bash
pnpm check
pnpm test:coverage
```

**Esperado (29-12-2026):** `typecheck`/`lint` Ok, **271 tests** (25 schema + 86 core + 46 dom + 114 react), build de los 4 paquetes y demo, salida `0`. Cobertura: schema 98,58 % líneas · core 98,32 % · dom 96,93 % · react 92,86 % / 80,22 % ramas.
