import type { ReactNode } from 'react';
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
