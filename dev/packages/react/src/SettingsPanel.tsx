import type { ReactNode } from 'react';
import type { Block } from '@conexys/content-builder-schema';
import { AssetField } from './AssetField';
import type { MediaLibrary, UploadAdapter } from './assets';
import { ColorPicker } from './ColorPicker';
import { IconPicker } from './IconPicker';
import { Modal } from './Modal';

export interface SettingsPanelProps {
  block: Block;
  onChange: (patch: Record<string, unknown>) => void;
  onClose: () => void;
  uploadAdapter?: UploadAdapter;
  mediaLibrary?: MediaLibrary;
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asHexColor(value: unknown): string {
  const text = asText(value);
  return /^#[0-9a-f]{6}$/i.test(text) ? text : '#e5e7eb';
}

function asRecords(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is Record<string, unknown> =>
      typeof item === 'object' && item !== null && !Array.isArray(item),
  );
}

function asStrings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function replaceAt<T>(items: readonly T[], index: number, patch: Partial<T>): T[] {
  return items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item));
}

function removeAt<T>(items: readonly T[], index: number): T[] {
  return items.filter((_, itemIndex) => itemIndex !== index);
}

function AlignSelect({
  value,
  includeEmpty = false,
  onChange,
}: {
  value: string;
  includeEmpty?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      {includeEmpty ? <option value="">Por defecto</option> : null}
      <option value="left">Izquierda</option>
      <option value="center">Centro</option>
      <option value="right">Derecha</option>
    </select>
  );
}

interface FieldContext {
  props: Record<string, unknown>;
  onChange: (patch: Record<string, unknown>) => void;
  uploadAdapter?: UploadAdapter;
  mediaLibrary?: MediaLibrary;
}

function AddButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="ccb-settings-apply ccb-settings-add"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      + {label}
    </button>
  );
}

function RemoveButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="ccb-settings-apply ccb-settings-remove"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      Quitar
    </button>
  );
}

function FormEditor({ props, onChange }: FieldContext) {
  const fields = asRecords(props['fields']);
  return (
    <>
      <label>
        Título
        <input
          type="text"
          value={asText(props['title'])}
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </label>
      {fields.map((field, index) => (
        <div className="ccb-settings-item" key={index}>
          <div className="ccb-settings-item-head">
            <strong>Campo {index + 1}</strong>
            <RemoveButton
              label={`Quitar campo ${index + 1}`}
              disabled={fields.length <= 1}
              onClick={() => onChange({ fields: removeAt(fields, index) })}
            />
          </div>
          <label>
            Etiqueta del campo
            <input
              type="text"
              value={asText(field['label'])}
              onChange={(event) =>
                onChange({ fields: replaceAt(fields, index, { label: event.target.value }) })
              }
            />
          </label>
          <label>
            Tipo del campo
            <select
              value={asText(field['type']) || 'text'}
              onChange={(event) =>
                onChange({ fields: replaceAt(fields, index, { type: event.target.value }) })
              }
            >
              <option value="text">Texto</option>
              <option value="email">Email</option>
              <option value="tel">Teléfono</option>
              <option value="textarea">Área de texto</option>
            </select>
          </label>
          <label className="ccb-settings-check">
            <input
              type="checkbox"
              checked={field['required'] === true}
              onChange={(event) =>
                onChange({
                  fields: replaceAt(fields, index, { required: event.target.checked }),
                })
              }
            />
            Obligatorio
          </label>
        </div>
      ))}
      <AddButton
        label="Añadir campo"
        disabled={fields.length >= 12}
        onClick={() => onChange({ fields: [...fields, { label: 'Nuevo campo', type: 'text' }] })}
      />
      <label>
        Texto del botón
        <input
          type="text"
          value={asText(props['submitLabel'])}
          onChange={(event) => onChange({ submitLabel: event.target.value })}
        />
      </label>
      <label>
        Acción (URL opcional)
        <input
          type="text"
          value={asText(props['action'])}
          placeholder="https://… o /enviar"
          onChange={(event) => onChange({ action: event.target.value })}
        />
      </label>
    </>
  );
}

function TableEditor({ props, onChange }: FieldContext) {
  const headers = asStrings(props['headers']);
  const rows = Array.isArray(props['rows'])
    ? props['rows'].map((row) => asStrings(row))
    : [];
  return (
    <>
      <label>
        Pie de tabla
        <input
          type="text"
          value={asText(props['caption'])}
          onChange={(event) => onChange({ caption: event.target.value })}
        />
      </label>
      <div className="ccb-settings-item">
        <div className="ccb-settings-item-head">
          <strong>Cabeceras</strong>
          <AddButton
            label="Añadir columna"
            disabled={headers.length >= 10}
            onClick={() =>
              onChange({
                headers: [...headers, `Columna ${headers.length + 1}`],
                rows: rows.map((row) => [...row, '']),
              })
            }
          />
        </div>
        {headers.map((header, columnIndex) => (
          <div className="ccb-settings-row" key={columnIndex}>
            <input
              type="text"
              aria-label={`Cabecera ${columnIndex + 1}`}
              value={header}
              onChange={(event) => {
                const next = [...headers];
                next[columnIndex] = event.target.value;
                onChange({ headers: next });
              }}
            />
            <RemoveButton
              label={`Quitar columna ${columnIndex + 1}`}
              disabled={headers.length <= 1}
              onClick={() =>
                onChange({
                  headers: removeAt(headers, columnIndex),
                  rows: rows.map((row) => removeAt(row, columnIndex)),
                })
              }
            />
          </div>
        ))}
      </div>
      {rows.map((row, rowIndex) => (
        <div className="ccb-settings-item" key={rowIndex}>
          <div className="ccb-settings-item-head">
            <strong>Fila {rowIndex + 1}</strong>
            <RemoveButton
              label={`Quitar fila ${rowIndex + 1}`}
              disabled={rows.length <= 1}
              onClick={() => onChange({ rows: removeAt(rows, rowIndex) })}
            />
          </div>
          {headers.map((_, columnIndex) => (
            <input
              key={columnIndex}
              type="text"
              aria-label={`Fila ${rowIndex + 1}, celda ${columnIndex + 1}`}
              value={row[columnIndex] ?? ''}
              onChange={(event) => {
                const nextRow = [...(rows[rowIndex] ?? [])];
                nextRow[columnIndex] = event.target.value;
                const nextRows = [...rows];
                nextRows[rowIndex] = nextRow;
                onChange({ rows: nextRows });
              }}
            />
          ))}
        </div>
      ))}
      <AddButton
        label="Añadir fila"
        onClick={() => onChange({ rows: [...rows, headers.map(() => '')] })}
      />
    </>
  );
}

function CardsEditor({ props, onChange, uploadAdapter, mediaLibrary }: FieldContext) {
  const items = asRecords(props['items']);
  return (
    <>
      <label>
        Columnas
        <select
          value={String(asNumber(props['columns'], 3))}
          onChange={(event) => onChange({ columns: Number(event.target.value) })}
        >
          <option value="2">2 columnas</option>
          <option value="3">3 columnas</option>
          <option value="4">4 columnas</option>
        </select>
      </label>
      {items.map((item, index) => (
        <div className="ccb-settings-item" key={index}>
          <div className="ccb-settings-item-head">
            <strong>Tarjeta {index + 1}</strong>
            <RemoveButton
              label={`Quitar tarjeta ${index + 1}`}
              disabled={items.length <= 1}
              onClick={() => onChange({ items: removeAt(items, index) })}
            />
          </div>
          <label>
            Título de la tarjeta
            <input
              type="text"
              value={asText(item['title'])}
              onChange={(event) =>
                onChange({ items: replaceAt(items, index, { title: event.target.value }) })
              }
            />
          </label>
          <label>
            Texto de la tarjeta
            <textarea
              value={asText(item['text'])}
              onChange={(event) =>
                onChange({ items: replaceAt(items, index, { text: event.target.value }) })
              }
            />
          </label>
          <AssetField
            label={`Imagen de tarjeta ${index + 1}`}
            kind="image"
            value={asText(item['image'])}
            uploadAdapter={uploadAdapter}
            mediaLibrary={mediaLibrary}
            onChange={(value) => onChange({ items: replaceAt(items, index, { image: value }) })}
          />
          <label>
            Enlace de la tarjeta
            <input
              type="text"
              value={asText(item['href'])}
              onChange={(event) =>
                onChange({ items: replaceAt(items, index, { href: event.target.value }) })
              }
            />
          </label>
        </div>
      ))}
      <AddButton
        label="Añadir tarjeta"
        disabled={items.length >= 12}
        onClick={() =>
          onChange({ items: [...items, { title: 'Nueva tarjeta', text: 'Describe la tarjeta.' }] })
        }
      />
    </>
  );
}

function StatsEditor({ props, onChange }: FieldContext) {
  const items = asRecords(props['items']);
  return (
    <>
      {items.map((item, index) => (
        <div className="ccb-settings-item" key={index}>
          <div className="ccb-settings-item-head">
            <strong>Cifra {index + 1}</strong>
            <RemoveButton
              label={`Quitar cifra ${index + 1}`}
              disabled={items.length <= 1}
              onClick={() => onChange({ items: removeAt(items, index) })}
            />
          </div>
          <label>
            Valor
            <input
              type="text"
              value={asText(item['value'])}
              onChange={(event) =>
                onChange({ items: replaceAt(items, index, { value: event.target.value }) })
              }
            />
          </label>
          <label>
            Etiqueta
            <input
              type="text"
              value={asText(item['label'])}
              onChange={(event) =>
                onChange({ items: replaceAt(items, index, { label: event.target.value }) })
              }
            />
          </label>
        </div>
      ))}
      <AddButton
        label="Añadir cifra"
        disabled={items.length >= 8}
        onClick={() => onChange({ items: [...items, { value: '0', label: 'Nueva cifra' }] })}
      />
    </>
  );
}

function AccordionEditor({ props, onChange }: FieldContext) {
  const items = asRecords(props['items']);
  return (
    <>
      {items.map((item, index) => (
        <div className="ccb-settings-item" key={index}>
          <div className="ccb-settings-item-head">
            <strong>Elemento {index + 1}</strong>
            <RemoveButton
              label={`Quitar elemento ${index + 1}`}
              disabled={items.length <= 1}
              onClick={() => onChange({ items: removeAt(items, index) })}
            />
          </div>
          <label>
            Título del elemento
            <input
              type="text"
              value={asText(item['title'])}
              onChange={(event) =>
                onChange({ items: replaceAt(items, index, { title: event.target.value }) })
              }
            />
          </label>
          <label>
            Contenido del elemento
            <textarea
              value={asText(item['content'])}
              onChange={(event) =>
                onChange({ items: replaceAt(items, index, { content: event.target.value }) })
              }
            />
          </label>
        </div>
      ))}
      <AddButton
        label="Añadir elemento"
        disabled={items.length >= 12}
        onClick={() =>
          onChange({ items: [...items, { title: 'Nuevo elemento', content: 'Contenido.' }] })
        }
      />
    </>
  );
}

function TabsEditor({ props, onChange }: FieldContext) {
  const tabs = asRecords(props['tabs']);
  return (
    <>
      {tabs.map((tab, index) => (
        <div className="ccb-settings-item" key={index}>
          <div className="ccb-settings-item-head">
            <strong>Pestaña {index + 1}</strong>
            <RemoveButton
              label={`Quitar pestaña ${index + 1}`}
              disabled={tabs.length <= 1}
              onClick={() => onChange({ tabs: removeAt(tabs, index) })}
            />
          </div>
          <label>
            Título de la pestaña
            <input
              type="text"
              value={asText(tab['title'])}
              onChange={(event) =>
                onChange({ tabs: replaceAt(tabs, index, { title: event.target.value }) })
              }
            />
          </label>
          <label>
            Contenido de la pestaña
            <textarea
              value={asText(tab['content'])}
              onChange={(event) =>
                onChange({ tabs: replaceAt(tabs, index, { content: event.target.value }) })
              }
            />
          </label>
        </div>
      ))}
      <AddButton
        label="Añadir pestaña"
        disabled={tabs.length >= 8}
        onClick={() =>
          onChange({ tabs: [...tabs, { title: 'Nueva pestaña', content: 'Contenido.' }] })
        }
      />
    </>
  );
}

function fieldsFor(block: Block, ctx: FieldContext): ReactNode {
  const props = ctx.props;
  const { onChange, uploadAdapter, mediaLibrary } = ctx;

  switch (block.type) {
    case 'text':
      return (
        <>
          <p className="ccb-settings-note">
            El texto enriquecido se edita directamente en el lienzo. Selecciona texto y usa la
            barra de formato.
          </p>
          <label>
            Alineación
            <AlignSelect
              value={asText(props['align']) || 'left'}
              includeEmpty
              onChange={(value) => onChange({ align: value === '' ? undefined : value })}
            />
          </label>
          <label>
            Tamaño de letra (px)
            <input
              type="number"
              min={10}
              max={96}
              value={asNumber(props['fontSize'], 16)}
              onChange={(event) => {
                const value = Number(event.target.value);
                if (Number.isFinite(value)) onChange({ fontSize: event.target.value === '' ? undefined : Math.min(96, Math.max(10, Math.round(value))) });
              }}
            />
          </label>
          <label>
            Interlineado
            <input
              type="number"
              min={0.8}
              max={4}
              step={0.05}
              value={asNumber(props['lineHeight'], 1.5)}
              onChange={(event) => {
                const value = Number(event.target.value);
                if (Number.isFinite(value)) onChange({ lineHeight: event.target.value === '' ? undefined : Math.min(4, Math.max(0.8, value)) });
              }}
            />
          </label>
          <label>
            Espaciado entre letras (px)
            <input
              type="number"
              min={-2}
              max={20}
              step={0.5}
              value={asNumber(props['letterSpacing'], 0)}
              onChange={(event) => {
                const value = Number(event.target.value);
                if (Number.isFinite(value)) onChange({ letterSpacing: event.target.value === '' ? undefined : Math.min(20, Math.max(-2, value)) });
              }}
            />
          </label>
        </>
      );

    case 'heading':
      return (
        <>
          <label>
            Texto
            <input
              type="text"
              value={asText(props['text'])}
              onChange={(event) => onChange({ text: event.target.value })}
            />
          </label>
          <label>
            Nivel
            <select
              value={String(asNumber(props['level'], 2))}
              onChange={(event) => onChange({ level: Number(event.target.value) })}
            >
              {[1, 2, 3, 4, 5, 6].map((level) => (
                <option key={level} value={level}>
                  H{level}
                </option>
              ))}
            </select>
          </label>
          <label>
            Alineación
            <AlignSelect
              value={asText(props['align']) || 'left'}
              includeEmpty
              onChange={(value) => onChange({ align: value === '' ? undefined : value })}
            />
          </label>
        </>
      );

    case 'image':
      return (
        <>
          <AssetField
            label="URL de imagen"
            kind="image"
            value={asText(props['src'])}
            placeholder="https://… o /ruta.png"
            uploadAdapter={uploadAdapter}
            mediaLibrary={mediaLibrary}
            onChange={(value) => onChange({ src: value })}
          />
          <label>
            Texto alternativo
            <input
              type="text"
              value={asText(props['alt'])}
              onChange={(event) => onChange({ alt: event.target.value })}
            />
          </label>
          <label>
            Pie de foto
            <input
              type="text"
              value={asText(props['caption'])}
              onChange={(event) => onChange({ caption: event.target.value })}
            />
          </label>
          <label>
            Enlace
            <input
              type="text"
              value={asText(props['href'])}
              placeholder="https://…"
              onChange={(event) => onChange({ href: event.target.value })}
            />
          </label>
          <label>
            Alineación
            <AlignSelect
              value={asText(props['align']) || 'center'}
              onChange={(value) => onChange({ align: value })}
            />
          </label>
        </>
      );

    case 'button':
      return (
        <>
          <label>
            Etiqueta
            <input
              type="text"
              value={asText(props['label'])}
              onChange={(event) => onChange({ label: event.target.value })}
            />
          </label>
          <label>
            Enlace
            <input
              type="text"
              value={asText(props['href'])}
              onChange={(event) => onChange({ href: event.target.value })}
            />
          </label>
          <label>
            Variante
            <select
              value={asText(props['variant']) || 'primary'}
              onChange={(event) => onChange({ variant: event.target.value })}
            >
              <option value="primary">Primario</option>
              <option value="secondary">Secundario</option>
              <option value="outline">Contorno</option>
            </select>
          </label>
          <label>
            Alineación
            <AlignSelect
              value={asText(props['align']) || 'left'}
              onChange={(value) => onChange({ align: value })}
            />
          </label>
          <label className="ccb-settings-check">
            <input
              type="checkbox"
              checked={props['newTab'] === true}
              onChange={(event) => onChange({ newTab: event.target.checked })}
            />
            Abrir en pestaña nueva
          </label>
        </>
      );

    case 'divider':
      return (
        <>
          <label>
            Estilo
            <select
              value={asText(props['style']) || 'solid'}
              onChange={(event) => onChange({ style: event.target.value })}
            >
              <option value="solid">Sólido</option>
              <option value="dashed">Discontinuo</option>
              <option value="dotted">Punteado</option>
            </select>
          </label>
          <ColorPicker
            label="Color"
            value={asHexColor(props['color'])}
            onChange={(value) => onChange({ color: value })}
          />
        </>
      );

    case 'spacer':
      return (
        <label>
          Altura (px)
          <input
            type="number"
            min={0}
            max={500}
            value={asNumber(props['height'], 32)}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (Number.isFinite(value)) {
                onChange({ height: Math.min(500, Math.max(0, Math.round(value))) });
              }
            }}
          />
        </label>
      );

    case 'list':
      return (
        <>
          <label>
            Elementos (uno por línea)
            <textarea
              value={asStrings(props['items']).join('\n')}
              onChange={(event) =>
                onChange({
                  items: event.target.value
                    .split(/\r?\n/)
                    .map((line) => line.trim())
                    .filter((line) => line.length > 0),
                })
              }
            />
          </label>
          <label className="ccb-settings-check">
            <input
              type="checkbox"
              checked={props['ordered'] === true}
              onChange={(event) => onChange({ ordered: event.target.checked })}
            />
            Lista numerada
          </label>
          <label>
            Alineación
            <AlignSelect
              value={asText(props['align']) || 'left'}
              onChange={(value) => onChange({ align: value })}
            />
          </label>
        </>
      );

    case 'quote':
      return (
        <>
          <label>
            Texto
            <textarea
              value={asText(props['text'])}
              onChange={(event) => onChange({ text: event.target.value })}
            />
          </label>
          <label>
            Autor (opcional)
            <input
              type="text"
              value={asText(props['cite'])}
              onChange={(event) => onChange({ cite: event.target.value })}
            />
          </label>
          <label>
            Alineación
            <AlignSelect
              value={asText(props['align']) || 'left'}
              onChange={(value) => onChange({ align: value })}
            />
          </label>
        </>
      );

    case 'subtitle':
      return (
        <>
          <label>
            Título
            <input
              type="text"
              value={asText(props['title'])}
              onChange={(event) => onChange({ title: event.target.value })}
            />
          </label>
          <label>
            Subtítulo
            <input
              type="text"
              value={asText(props['subtitle'])}
              onChange={(event) => onChange({ subtitle: event.target.value })}
            />
          </label>
          <label>
            Alineación
            <AlignSelect
              value={asText(props['align']) || 'left'}
              onChange={(value) => onChange({ align: value })}
            />
          </label>
        </>
      );

    case 'video':
      return (
        <>
          <AssetField
            label="URL del vídeo"
            kind="video"
            value={asText(props['src'])}
            placeholder="YouTube, Vimeo o .mp4"
            uploadAdapter={uploadAdapter}
            mediaLibrary={mediaLibrary}
            onChange={(value) => onChange({ src: value })}
          />
          <label>
            Título (accesibilidad)
            <input
              type="text"
              value={asText(props['title'])}
              onChange={(event) => onChange({ title: event.target.value })}
            />
          </label>
          <label>
            Pie de vídeo
            <input
              type="text"
              value={asText(props['caption'])}
              onChange={(event) => onChange({ caption: event.target.value })}
            />
          </label>
          <label>
            Proporción
            <select
              value={asText(props['aspectRatio']) || '16:9'}
              onChange={(event) => onChange({ aspectRatio: event.target.value })}
            >
              <option value="16:9">16:9</option>
              <option value="4:3">4:3</option>
              <option value="1:1">1:1</option>
            </select>
          </label>
        </>
      );

    case 'audio':
      return (
        <>
          <AssetField
            label="URL del audio"
            kind="audio"
            value={asText(props['src'])}
            placeholder="https://…/audio.mp3"
            uploadAdapter={uploadAdapter}
            mediaLibrary={mediaLibrary}
            onChange={(value) => onChange({ src: value })}
          />
          <label>
            Título
            <input
              type="text"
              value={asText(props['title'])}
              onChange={(event) => onChange({ title: event.target.value })}
            />
          </label>
          <label>
            Pie
            <input
              type="text"
              value={asText(props['caption'])}
              onChange={(event) => onChange({ caption: event.target.value })}
            />
          </label>
        </>
      );

    case 'icon':
      return (
        <>
          <IconPicker
            value={asText(props['name']) || 'star'}
            onChange={(value) => onChange({ name: value })}
          />
          <label>
            Tamaño (px)
            <input
              type="number"
              min={16}
              max={128}
              value={asNumber(props['size'], 48)}
              onChange={(event) => {
                const value = Number(event.target.value);
                if (Number.isFinite(value)) {
                  onChange({ size: Math.min(128, Math.max(16, Math.round(value))) });
                }
              }}
            />
          </label>
          <ColorPicker
            label="Color"
            value={asHexColor(props['color'] ?? '#0f766e')}
            onChange={(value) => onChange({ color: value })}
          />
          <label>
            Alineación
            <AlignSelect
              value={asText(props['align']) || 'left'}
              onChange={(value) => onChange({ align: value })}
            />
          </label>
        </>
      );

    case 'form':
      return <FormEditor {...ctx} />;
    case 'table':
      return <TableEditor {...ctx} />;
    case 'cards':
      return <CardsEditor {...ctx} />;
    case 'stats':
      return <StatsEditor {...ctx} />;
    case 'accordion':
      return <AccordionEditor {...ctx} />;
    case 'tabs':
      return <TabsEditor {...ctx} />;

    case 'html':
      return (
        <>
          <label>
            HTML
            <textarea
              value={asText(props['html'])}
              spellCheck={false}
              onChange={(event) => onChange({ html: event.target.value })}
            />
          </label>
          <p className="ccb-settings-warning">
            El HTML se sanea con el saneador configurado (DOMPurify en navegador). No pegues
            código de fuentes no confiables.
          </p>
        </>
      );

    default:
      return (
        <p className="ccb-settings-note">
          Bloque «{block.type}»: las props se editan desde su componente React o desde la API.
        </p>
      );
  }
}

/** Panel de ajustes de las props del bloque seleccionado. */
export function SettingsPanel({
  block,
  onChange,
  onClose,
  uploadAdapter,
  mediaLibrary,
}: SettingsPanelProps) {
  return (
    <Modal
      title={`Ajustes · ${block.type}`}
      onClose={onClose}
      variant="panel"
      className="ccb-settings-panel"
      ariaLabel={`Ajustes del bloque ${block.type}`}
      closeLabel="Cerrar ajustes"
    >
      {fieldsFor(block, {
        props: block.props,
        onChange,
        uploadAdapter,
        mediaLibrary,
      })}
    </Modal>
  );
}
