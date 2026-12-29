import { useT } from './i18n';

export interface ColorPickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  palette?: readonly string[];
}

export const DEFAULT_COLOR_PALETTE: readonly string[] = [
  '#0f172a',
  '#475569',
  '#e5e7eb',
  '#ffffff',
  '#0f766e',
  '#2563eb',
  '#7c3aed',
  '#dc2626',
  '#ea580c',
  '#ca8a04',
  '#16a34a',
];

/** Selector de color nativo con paleta de atajos. */
export function ColorPicker({
  label,
  value,
  onChange,
  palette = DEFAULT_COLOR_PALETTE,
}: ColorPickerProps) {
  const t = useT();
  return (
    <div className="ccb-color-picker">
      <label>
        {label}
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
      </label>
      <div className="ccb-color-swatches" role="group" aria-label={t('color.palette', { label })}>
        {palette.map((color) => (
          <button
            key={color}
            type="button"
            className="ccb-color-swatch"
            style={{ background: color }}
            aria-label={t('color.swatch', { color })}
            aria-pressed={value.toLowerCase() === color.toLowerCase()}
            onClick={() => onChange(color)}
          />
        ))}
      </div>
    </div>
  );
}
