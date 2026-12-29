import { useState } from 'react';
import type { ReactNode } from 'react';
import { ICON_NAMES } from '@conexys/content-builder-schema';
import type { Block } from '@conexys/content-builder-schema';

export interface SettingsPanelProps {
  block: Block;
  onChange: (patch: Record<string, unknown>) => void;
  onClose: () => void;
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

function fieldsFor(block: Block, onChange: (patch: Record<string, unknown>) => void): ReactNode {
  const props = block.props;

  switch (block.type) {
    case 'text':
      return (
        <p className="ccb-settings-note">
          El texto enriquecido se edita directamente en el lienzo. Haz clic en el bloque y
          escribe.
        </p>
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
          <label>
            URL de imagen
            <input
              type="text"
              value={asText(props['src'])}
              placeholder="https://… o /ruta.png"
              onChange={(event) => onChange({ src: event.target.value })}
            />
          </label>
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
          <label>
            Color
            <input
              type="color"
              value={asHexColor(props['color'])}
              onChange={(event) => onChange({ color: event.target.value })}
            />
          </label>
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
              value={(Array.isArray(props['items']) ? (props['items'] as string[]) : []).join('\n')}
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
          <label>
            URL del vídeo
            <input
              type="text"
              value={asText(props['src'])}
              placeholder="YouTube, Vimeo o .mp4"
              onChange={(event) => onChange({ src: event.target.value })}
            />
          </label>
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
          <label>
            URL del audio
            <input
              type="text"
              value={asText(props['src'])}
              placeholder="https://…/audio.mp3"
              onChange={(event) => onChange({ src: event.target.value })}
            />
          </label>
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
          <label>
            Icono
            <select
              value={asText(props['name']) || 'star'}
              onChange={(event) => onChange({ name: event.target.value })}
            >
              {ICON_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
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
          <label>
            Color
            <input
              type="color"
              value={asHexColor(props['color'] ?? '#0f766e')}
              onChange={(event) => onChange({ color: event.target.value })}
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

    case 'form':
    case 'table':
    case 'cards':
    case 'stats':
    case 'accordion':
    case 'tabs':
      return <JsonPropsEditor key={block.id} block={block} onChange={onChange} />;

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

function JsonPropsEditor({
  block,
  onChange,
}: {
  block: Block;
  onChange: (patch: Record<string, unknown>) => void;
}) {
  const [draft, setDraft] = useState(() => JSON.stringify(block.props, null, 2));
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="ccb-settings-json-editor">
      <label>
        Props (JSON)
        <textarea
          value={draft}
          spellCheck={false}
          onChange={(event) => setDraft(event.target.value)}
        />
      </label>
      {error ? (
        <p className="ccb-settings-warning" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        className="ccb-settings-apply"
        onClick={() => {
          try {
            const parsed: unknown = JSON.parse(draft);
            if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
              setError('Las props deben ser un objeto JSON.');
              return;
            }
            setError(null);
            onChange(parsed as Record<string, unknown>);
          } catch {
            setError('JSON no válido.');
          }
        }}
      >
        Aplicar JSON
      </button>
    </div>
  );
}

/** Panel de ajustes de las props del bloque seleccionado. */
export function SettingsPanel({ block, onChange, onClose }: SettingsPanelProps) {
  return (
    <aside
      className="ccb-settings-panel"
      role="dialog"
      aria-label={`Ajustes del bloque ${block.type}`}
    >
      <div className="ccb-panel-head">
        <h3 className="ccb-panel-title">Ajustes · {block.type}</h3>
        <button
          type="button"
          className="ccb-panel-close"
          aria-label="Cerrar ajustes"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      {fieldsFor(block, onChange)}
    </aside>
  );
}
