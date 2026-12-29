# Pruebas — Crear una sección nueva con columnas (F6.1)

_Actualizada: 29-12-2026_

Guía para comprobar la acción **`＋ Sección`**: crear secciones nuevas eligiendo el número de columnas desde la interfaz.

## 1. Arrancar la demo

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm demo
```

Abre `http://localhost:5173` (o la URL Network).

## 2. Checklist manual

- [ ] En la esquina superior izquierda del lienzo aparecen **`＋ Bloque`** y **`＋ Sección`** (en modo edición).
- [ ] Sin seleccionar nada, pulsa **`＋ Sección`**: se abre el modal «Nueva sección» con el aviso de que se insertará al final del documento.
- [ ] Cambia «Número de columnas» a **3** y pulsa **Crear sección**: el modal se cierra y aparece una sección nueva al final con **3 columnas** vacías; el JSON muestra 3 columnas con `span: 4`.
- [ ] La sección nueva queda **seleccionada** (borde azul y toolbar con etiqueta «sección»).
- [ ] Selecciona una sección intermedia y pulsa `＋ Sección`: el aviso dice que se insertará **después de la sección seleccionada**; al crearla con **5 columnas**, queda entre la seleccionada y la siguiente, con `span` `3, 3, 2, 2, 2` (suman 12).
- [ ] Con **2 columnas** (valor por defecto) la nueva sección tiene `span` `6, 6`; con **1** tiene `12`; con **12** tiene doce columnas de `1`.
- [ ] Tras crear la sección, pulsa `＋ Bloque` o arrastra un bloque a una de sus columnas: se puede editar y añadir contenido con normalidad.
- [ ] **Deshacer** (`Ctrl/Cmd+Z` o botón de la demo) elimina la sección completa en **un solo paso**; **Rehacer** la restaura.
- [ ] Pulsa `Escape`, la × o el fondo del modal: se cierra sin crear nada.
- [ ] Con `Modo edición` desactivado, `＋ Sección` no aparece.
- [ ] Si el documento ya tiene 1000 secciones, el diálogo muestra el error de límite y no se cierra.

## 3. E2E automático

```bash
cd /home/brauliorg/conexys-content-builder/dev
pnpm e2e
```

**Esperado:** **8 tests** en verde (el 7.º es F7-A y el 8.º F7-B, ver [07-f7a-demo.md](07-f7a-demo.md) y [08-f7b-demo.md](08-f7b-demo.md)). El de nueva sección abre `＋ Sección`, elige 3 columnas, crea y comprueba 3 columnas con `data-ccb-span="4"` y la sección seleccionada.

## 4. Comprobación completa

```bash
pnpm check        # 271 tests: 25 schema + 86 core + 46 dom + 114 react
pnpm test:coverage
```

**Esperado (29-12-2026):** todo en verde; cobertura react 88,45 % statements / 80,22 % ramas / 95,52 % funciones / 92,86 % líneas.

## 5. Si algo falla

- **No aparece el botón**: confirma que estás en modo edición y en la rama/commit con la mejora F6.1.
- **La sección se inserta en otro sitio**: si hay una sección seleccionada se inserta después de ella; sin selección va al final. Pulsa `Escape` para deseleccionar antes de crearla si la quieres al final.
- **El ancho no suma 12**: es un error de validación del motor; revisa la consola y el JSON. La suma de `span` debe ser siempre 12.
