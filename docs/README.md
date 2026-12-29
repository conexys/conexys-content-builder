# Documentación — @conexys/content-builder

_Actualizada: 29-12-2026 · estado: F0 ✅ · F1 ✅ · F2 ✅ · F3 ✅ · F4 ✅ · F5 ✅ · F6 ✅ · F6.1 ✅ · F7-A ✅ · F7-B ✅ · F7-C ✅ · F8 ✅ (0.1.0 publicada; demo pública pospuesta)_

Este directorio es la documentación viva del proyecto. El código de desarrollo está en [`../dev/`](../dev/).

## Índice

### Producto y planificación

| Documento | Para qué sirve |
| --- | --- |
| [ROADMAP.md](ROADMAP.md) | Fases F0–F8, decisiones de arranque, criterios de cierre y fuera de alcance |
| [F8-PREP.md](F8-PREP.md) | Preparación de F8: verificación de accesos, huecos de empaquetado, plan y necesidades |
| [CHECKLIST.md](CHECKLIST.md) | Seguimiento operativo casilla a casilla; evidencia de lo completado |
| [RESEARCH.md](RESEARCH.md) | F0 — inventario funcional de la referencia comercial desde fuentes públicas (clean-room; identidad solo en memoria interna) |
| [PARITY.md](PARITY.md) | Matriz de paridad funcional con prioridad, fase y estado |

### Arquitectura

| Documento | Para qué sirve |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Principios, capas, flujo de datos, seguridad y límites actuales |
| [ADR/0001](ADR/0001-estructura-monorepo-y-stack.md) | Estructura del repo, stack, versiones, empaquetado y licencia |
| [ADR/0002](ADR/0002-modelo-del-documento.md) | Modelo Documento → Sección → Fila → Columna → Bloque, 12 columnas, migraciones |
| [ADR/0003](ADR/0003-comandos-e-historial.md) | Comandos puros, inmutabilidad, Editor, historial y eventos |
| [ADR/0004](ADR/0004-export-html-y-sanitizacion.md) | Export HTML, CSS propio, puerto de saneamiento y URLs seguras |
| [ADR/0005](ADR/0005-renderizador-dom.md) | Renderizador DOM vanilla: HTML canónico, reconciliación por `data-ccb-id`, edición inline |
| [ADR/0006](ADR/0006-capa-react.md) | Capa React: `ContentBuilder` controlado, hooks, portales para bloques custom, DOMPurify |
| [ADR/0007](ADR/0007-ux-edicion-f4.md) | UX F4: toolbar, biblioteca, ajustes, resizer, preview, atajos y drag & drop con dnd-kit |
| [ADR/0008](ADR/0008-biblioteca-bloques-f5.md) | Biblioteca F5: 19 bloques, búsqueda/categorías/favoritos (editor JSON sustituido en F6) |
| [ADR/0009](ADR/0009-recursos-texto-rico-f6.md) | Recursos y texto rico F6: `uploadAdapter`/`mediaLibrary`, toolbar rica, pickers, modal y saneado |
| [ADR/0010](ADR/0010-nueva-seccion-columnas.md) | Nueva sección F6.1: botón `＋ Sección`, diálogo 1–12 columnas y reparto igualitario |
| [ADR/0011](ADR/0011-base-f7-a-i18n-rtl-autosave.md) | F7-A: i18n es/en, RTL, autosave adapter, foco en modales y atajos configurables |
| [ADR/0012](ADR/0012-plantillas-snippets-plugins-f7-b.md) | F7-B: plantillas de página/propias, snippets, API de plugins y `loadSnippets` |
| [ADR/0013](ADR/0013-f7-c-accesibilidad-extras.md) | F7-C: teclado/ARIA/axe, pegado HTML limpio, SVG, embed, búsqueda/reemplazo y grid diferido |
| [ADR/0014](ADR/0014-paquete-npm-f8.md) | F8: paquete único `@conexys/content-builder`, declaraciones internas, changesets, CI/release y bundle |

### Documentación técnica (para desarrollar)

| Documento | Para qué sirve |
| --- | --- |
| [tecnica/schema.md](tecnica/schema.md) | Referencia completa del modelo Zod, bloques, registro, validación y migraciones |
| [tecnica/core.md](tecnica/core.md) | Factories, comandos, `Editor`, historial, export HTML, renderers y recetas |
| [tecnica/dom.md](tecnica/dom.md) | `DomEditor`: API, DOM contract, reconciliación, edición inline, selección, CSS y límites |
| [tecnica/react.md](tecnica/react.md) | `@conexys/content-builder`: `ContentBuilder`, props, handle, valor controlado, hooks, bloques custom, UX F4/F5/F6, texto rico, assets, saneado y límites |
| [tecnica/calidad.md](tecnica/calidad.md) | Tooling, versiones, reglas, cobertura, build y definición de "hecho" |
| [tecnica/plugins.md](tecnica/plugins.md) | Guía de plugins F7-B: `registerBlock`, `registerAction`, `definePlugin`, hooks y límites |
| [tecnica/accesibilidad.md](tecnica/accesibilidad.md) | Guía de accesibilidad F7-C: teclado, DnD, ARIA, foco, modo lectura y auditoría axe |

### Documentación de usuario y desarrollador consumidor

| Documento | Para quién |
| --- | --- |
| [usuario/guia-usuario.md](usuario/guia-usuario.md) | Para editores de contenido y para entender el producto (estado y flujos previstos) |
| [usuario/integracion.md](usuario/integracion.md) | Para desarrolladores que integran el motor/paquete en su proyecto |

### Pruebas y ejemplos

| Documento / archivo | Para qué sirve |
| --- | --- |
| [pruebas/00-pruebas-locales.md](pruebas/00-pruebas-locales.md) | Instrucciones paso a paso para reproducir el estado verde y probar el ejemplo |
| [pruebas/01-f2-demo.md](pruebas/01-f2-demo.md) | Instrucciones para probar la demo F2 en el navegador (edición inline, JSON, undo/redo) |
| [pruebas/02-f3-demo.md](pruebas/02-f3-demo.md) | Instrucciones para probar la demo React F3 (controlado, bloque custom, handle) |
| [pruebas/03-f4-demo.md](pruebas/03-f4-demo.md) | Instrucciones para probar la UX F4 (toolbar, biblioteca, ajustes, DnD, resizer, preview, e2e) |
| [pruebas/04-f5-demo.md](pruebas/04-f5-demo.md) | Instrucciones para probar F5 (19 bloques, búsqueda, categorías, favoritos y ajustes) |
| [pruebas/05-f6-demo.md](pruebas/05-f6-demo.md) | Instrucciones para probar F6 (texto rico, assets, pickers, modal, formularios declarativos y XSS) |
| [pruebas/06-nueva-seccion.md](pruebas/06-nueva-seccion.md) | Instrucciones para probar la creación de secciones nuevas y el número de columnas |
| [pruebas/07-f7a-demo.md](pruebas/07-f7a-demo.md) | Instrucciones para probar F7-A (i18n inglés, RTL, autosave y foco) |
| [pruebas/08-f7b-demo.md](pruebas/08-f7b-demo.md) | Instrucciones para probar F7-B (plantillas, snippets y plugins) |
| [pruebas/09-f7c-demo.md](pruebas/09-f7c-demo.md) | Instrucciones para probar F7-C (teclado, pegado, embed, SVG, búsqueda y axe) |
| [ejemplos/documento-ejemplo.json](ejemplos/documento-ejemplo.json) | Documento JSON de ejemplo con los bloques base |
| [ejemplos/export-ejemplo.html](ejemplos/export-ejemplo.html) | Export standalone real del motor, con CSS y tema embebidos |

## Cómo se documenta el proyecto

1. **Idioma**: documentación en español; identificadores y API en inglés.
2. **Fuente de verdad**: lo que dice el código y los tests. Si un doc y el código difieren, gana el código y se corrige el doc.
3. **Al cerrar una funcionalidad**:
   - actualizar `CHECKLIST.md` y `PARITY.md`;
   - actualizar la doc técnica que corresponda (`tecnica/schema.md`, `tecnica/core.md`);
   - actualizar la guía de usuario si cambia la experiencia;
   - añadir o actualizar instrucciones de prueba en `pruebas/`;
   - si hay decisión de arquitectura, nuevo ADR en `ADR/NNNN-titulo.md`;
   - al final de la sesión: `CONTEXT.md` y `memory/YYYY-MM-DD.md`.
4. **ADRs**: numerados correlativamente, fecha, estado y alternativas consideradas. No se reescriben decisiones pasadas: si cambian, se añade un ADR nuevo que sustituye al anterior.
5. **Ejemplos**: los de `docs/ejemplos/` se regeneran con `pnpm ejemplo` desde `dev/`; no se editan a mano.
6. **Clean-room**: no se copian fragmentos de código, CSS, iconos ni textos extensos de la referencia comercial. Las referencias se describen con nuestras palabras y su identidad se mantiene en memoria interna.

## Convenciones de estado

- ✅ Hecho y verificado con tests/comando.
- 🟡 Parcial (motor sí, UI pendiente, etc.).
- ⬜ Pendiente.
- ❌ Fuera de alcance v1.

Los números de versión de herramientas, recuentos de tests y porcentajes de cobertura tienen fecha de medición; si cambian, se actualizan.

## Siguientes pasos (post-F8)

- [ ] Demo pública de Vite (pospuesta por decisión de Braulio; hosting a decidir).
- [ ] Configurar `NPM_TOKEN` en GitHub Actions si se usa `release.yml` en lugar de publicar desde el entorno local.
- [ ] Mantenimiento: futuras versiones con `pnpm changeset` y `CHANGELOG`; vigilar presupuesto de bundle.
- [ ] Mejoras opcionales: grid/columnas anidadas reales, plantillas/snippets multi-bloque, más idiomas.
