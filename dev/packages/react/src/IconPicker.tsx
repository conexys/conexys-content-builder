import { ICON_NAMES } from '@conexys/content-builder-schema';
import { useT } from './i18n';

export interface IconPickerProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
}

/** Selector de iconos integrados: desplegable + rejilla clicable. */
export function IconPicker({ label, value, onChange }: IconPickerProps) {
  const t = useT();
  const resolvedLabel = label ?? t('settings.icon');
  const selected = ICON_NAMES.includes(value as (typeof ICON_NAMES)[number]) ? value : 'star';
  return (
    <div className="ccb-icon-picker">
      <label>
        {resolvedLabel}
        <select value={selected} onChange={(event) => onChange(event.target.value)}>
          {ICON_NAMES.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <div className="ccb-icon-grid" role="group" aria-label={t('icon.selector')}>
        {ICON_NAMES.map((name) => (
          <button
            key={name}
            type="button"
            className="ccb-icon-btn"
            aria-label={t('icon.button', { name })}
            aria-pressed={selected === name}
            title={name}
            onClick={() => onChange(name)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
