# Pruebas de F7-B — Plantillas, snippets y plugins

_Actualizada: 29-12-2026_

Guía para probar las plantillas de página, las plantillas propias, los snippets y la API de plugins en la demo.

## 1. Arrancar la demo

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm demo
```

Abre `http://localhost:5173` (o la URL Network). Topbar esperada: «content-builder · **demo F7-B · React**». En el lienzo aparecen **`＋ Bloque`**, **`＋ Sección`** y **`Plantillas`**.

## 2. Checklist manual

### 2.1 Plantillas de página
- [ ] Pulsa **Plantillas**: se abre el modal «Plantillas y snippets» con las pestañas **Plantillas** y **Snippets**.
- [ ] En Plantillas aparecen **Landing básica** (Incorporada) y **Página de contacto** (Incorporada).
- [ ] Selecciona **Página de contacto**: la vista previa muestra el contenido de la plantilla (título «Hablemos», formulario…).
- [ ] Pulsa **Aplicar plantilla**: el modal se cierra, el documento pasa a la página de contacto (id `tpl-contact`) y la selección se limpia.
- [ ] Pulsa **Deshacer** (`Ctrl/Cmd+Z` o botón de la demo): vuelve el documento anterior **en un solo paso** (id `demo-document`).
- [ ] Vuelve a **Plantillas**, escribe un nombre en **Nombre de la plantilla** (p. ej. «Mi landing») y pulsa **Guardar documento actual**: la plantilla aparece en la lista marcada como **Propia** y en `localStorage` (`ccb-user-templates-v1`).
- [ ] Selecciona esa plantilla propia: aparece **Eliminar plantilla**; pulsa y comprueba que desaparece de la lista y de `localStorage`.
- [ ] Con **Idioma = English**, el modal muestra «Templates and snippets», «Templates», «Snippets», «Apply template», «Save current document», etc.

### 2.2 Snippets
- [ ] Selecciona un bloque (p. ej. el texto del hero) y abre **Plantillas** → pestaña **Snippets**.
- [ ] Sin bloque seleccionado, el aviso «Selecciona un bloque para guardarlo como snippet» y el botón **Guardar bloque seleccionado** están deshabilitados.
- [ ] Con un bloque seleccionado, escribe un nombre (p. ej. «Mi texto»), pulsa **Guardar bloque seleccionado**: aparece en la lista y en `localStorage` (`ccb-user-snippets-v1`).
- [ ] Pulsa **Insertar Mi texto**: el modal se cierra, se inserta una copia del bloque (con **ID nuevo**) en la columna destino y el bloque nuevo queda seleccionado.
- [ ] **Deshacer** elimina el bloque insertado en un solo paso.
- [ ] Vuelve a Snippets y pulsa **Eliminar Mi texto**: desaparece de la lista y de `localStorage`.
- [ ] Vuelve a insertar un snippet con un tipo de bloque no disponible en el registro (si se edita `localStorage` a mano): el modal muestra el error de `CommandError` y no se inserta nada.

### 2.3 API de plugins (ejemplo de la demo)
- [ ] Selecciona un bloque cualquiera: en la toolbar contextual aparece el botón **★** con `aria-label="Insertar aviso plugin"` (acción del `demoPlugin`).
- [ ] Púlsalo: se inserta un bloque HTML con el texto «Acción de plugin: bloque insertado mediante una acción registrada.» en la primera columna; el bloque aparece en el JSON.
- [ ] **Deshacer** revierte la inserción en un paso.
- [ ] (Integración) Un bloque declarado con `definePlugin({ blocks, components })` o `registerBlock(definición, componente)` aparece en la biblioteca y se renderiza con su componente React.
- [ ] (Integración) Una acción con `isEnabled: () => false` aparece deshabilitada en la toolbar; `registerAction` global se ve en instancias nuevas.
- [ ] (Integración) `resetPlugins()` vacía el registro global.

### 2.4 Regresión F4–F7-A
- [ ] Biblioteca, búsqueda/categorías/favoritos, nueva sección, ajustes declarativos, texto rico, recursos, pickers, DnD, resizer, preview, exportación, i18n, RTL, autosave, focus trap y atajos siguen funcionando.

## 3. E2E automático

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm e2e
```

**Esperado:** **9 tests** en verde (Chromium; el 9.º es F7-C, ver [09-f7c-demo.md](09-f7c-demo.md)). El de F7-B ejecuta la acción de plugin, aplica la plantilla «Página de contacto», deshace, guarda un snippet y lo inserta. Si falta el navegador: `pnpm exec playwright install chromium`.

## 4. Comprobación completa

```bash
pnpm check
pnpm test:coverage
```

**Esperado (29-12-2026):** `typecheck`/`lint` Ok, **289 tests** (26 schema + 88 core + 48 dom + 127 react), build de los 4 paquetes y la demo, salida `0`. Cobertura: schema 98,6 % líneas · core 98,34 % · dom 94,88 % · react 92,89 % / 80,89 % ramas.
