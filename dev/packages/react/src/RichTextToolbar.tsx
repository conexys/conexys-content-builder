import { useRef, useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent } from 'react';
import { sanitizeUrl } from '@conexys/content-builder-core';
import type { Block } from '@conexys/content-builder-schema';
import { useT } from './i18n';

export interface RichTextToolbarProps {
  block: Block;
  /** Patch de props del bloque (p. ej. alineación, tamaño base, interlineado). */
  onChange: (patch: Record<string, unknown>) => void;
  /** Devuelve el bloque editable actual del DOM. */
  getEditable: () => HTMLElement | null;
  /** Confirma el HTML editado en el documento (lo hace `DomEditor`). */
  onCommit: () => void;
  style?: CSSProperties;
}

function propString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function propNumber(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
}

function parseOptionalNumber(value: string): number | undefined {
  if (value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Toolbar de formato para el bloque `text` seleccionado. */
export function RichTextToolbar({
  block,
  onChange,
  getEditable,
  onCommit,
  style,
}: RichTextToolbarProps) {
  const t = useT();
  const savedRange = useRef<Range | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const props = block.props;

  function captureSelection(): void {
    const editable = getEditable();
    if (!editable || typeof window === 'undefined') return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (editable.contains(range.commonAncestorContainer)) {
      savedRange.current = range.cloneRange();
    }
  }

  function restoreSelection(): void {
    const editable = getEditable();
    if (!editable || typeof window === 'undefined') return;
    editable.focus();
    const selection = window.getSelection();
    if (!selection) return;
    const saved = savedRange.current;
    if (saved && editable.contains(saved.commonAncestorContainer)) {
      selection.removeAllRanges();
      selection.addRange(saved);
      return;
    }
    if (selection.rangeCount === 0) {
      const range = document.createRange();
      range.selectNodeContents(editable);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }

  function exec(command: string, value?: string): void {
    const editable = getEditable();
    if (!editable || typeof document === 'undefined') return;
    restoreSelection();
    if (typeof document.execCommand === 'function') {
      try {
        document.execCommand('styleWithCSS', false, 'true');
      } catch {
        // algunos motores no implementan styleWithCSS
      }
      try {
        document.execCommand(command, false, value);
      } catch {
        // sin soporte de execCommand: no hay cambio que confirmar
      }
    }
    captureSelection();
    onCommit();
  }

  function handleMouseDown(event: ReactMouseEvent<HTMLDivElement>): void {
    const target = event.target as HTMLElement;
    if (!target.closest('input, select, textarea')) event.preventDefault();
    captureSelection();
  }

  function applyLink(): void {
    const safe = sanitizeUrl(linkUrl.trim());
    if (!safe) {
      setLinkError(t('rich.linkError'));
      return;
    }
    setLinkError(null);
    exec('createLink', safe);
    setLinkOpen(false);
  }

  const align = propString(props['align']) || 'left';
  const fontSize = propNumber(props['fontSize']);
  const lineHeight = propNumber(props['lineHeight']);
  const letterSpacing = propNumber(props['letterSpacing']);

  return (
    <div
      className="ccb-rich-toolbar"
      role="toolbar"
      aria-label={t('rich.aria')}
      style={style}
      onMouseDown={handleMouseDown}
    >
      <div className="ccb-rich-row">
        <button
          type="button"
          className="ccb-toolbar-btn"
          aria-label={t('rich.bold')}
          title={t('rich.bold')}
          onClick={() => exec('bold')}
        >
          <strong>N</strong>
        </button>
        <button
          type="button"
          className="ccb-toolbar-btn"
          aria-label={t('rich.italic')}
          title={t('rich.italic')}
          onClick={() => exec('italic')}
        >
          <em>C</em>
        </button>
        <button
          type="button"
          className="ccb-toolbar-btn"
          aria-label={t('rich.underline')}
          title={t('rich.underline')}
          onClick={() => exec('underline')}
        >
          <u>S</u>
        </button>
        <span className="ccb-toolbar-sep" />
        <button
          type="button"
          className="ccb-toolbar-btn"
          aria-label={t('rich.bulletList')}
          title={t('rich.bulletList')}
          onClick={() => exec('insertUnorderedList')}
        >
          ••
        </button>
        <button
          type="button"
          className="ccb-toolbar-btn"
          aria-label={t('rich.numberedList')}
          title={t('rich.numberedList')}
          onClick={() => exec('insertOrderedList')}
        >
          1.
        </button>
        <select
          className="ccb-rich-select"
          aria-label={t('rich.blockFormat')}
          title={t('rich.blockFormat')}
          defaultValue="p"
          onChange={(event) => exec('formatBlock', `<${event.target.value}>`)}
        >
          <option value="p">{t('rich.paragraph')}</option>
          <option value="h2">{t('rich.h2')}</option>
          <option value="h3">{t('rich.h3')}</option>
        </select>
        <span className="ccb-toolbar-sep" />
        <button
          type="button"
          className={align === 'left' ? 'ccb-toolbar-btn ccb-toolbar-btn--active' : 'ccb-toolbar-btn'}
          aria-label={t('rich.alignLeft')}
          title={t('rich.alignLeft')}
          aria-pressed={align === 'left'}
          onClick={() => onChange({ align: 'left' })}
        >
          ⟸
        </button>
        <button
          type="button"
          className={align === 'center' ? 'ccb-toolbar-btn ccb-toolbar-btn--active' : 'ccb-toolbar-btn'}
          aria-label={t('rich.alignCenter')}
          title={t('rich.alignCenter')}
          aria-pressed={align === 'center'}
          onClick={() => onChange({ align: 'center' })}
        >
          ↔
        </button>
        <button
          type="button"
          className={align === 'right' ? 'ccb-toolbar-btn ccb-toolbar-btn--active' : 'ccb-toolbar-btn'}
          aria-label={t('rich.alignRight')}
          title={t('rich.alignRight')}
          aria-pressed={align === 'right'}
          onClick={() => onChange({ align: 'right' })}
        >
          ⟹
        </button>
        <label className="ccb-rich-color">
          {t('rich.colorLabel')}
          <input
            type="color"
            aria-label={t('rich.textColor')}
            defaultValue="#0f172a"
            onChange={(event) => exec('foreColor', event.target.value)}
          />
        </label>
      </div>

      <div className="ccb-rich-row">
        <select
          className="ccb-rich-select"
          aria-label={t('rich.fontSize')}
          title={t('rich.fontSize')}
          value={fontSize}
          onChange={(event) => {
            const next = parseOptionalNumber(event.target.value);
            onChange({ fontSize: next });
          }}
        >
          <option value="">{t('rich.sizePlaceholder')}</option>
          {[12, 14, 16, 18, 20, 24, 28, 32, 40].map((size) => (
            <option key={size} value={size}>
              {t('rich.px', { value: size })}
            </option>
          ))}
        </select>
        <select
          className="ccb-rich-select"
          aria-label={t('rich.lineHeight')}
          title={t('rich.lineHeight')}
          value={lineHeight}
          onChange={(event) => onChange({ lineHeight: parseOptionalNumber(event.target.value) })}
        >
          <option value="">{t('rich.lineHeightPlaceholder')}</option>
          {[1, 1.2, 1.4, 1.5, 1.8, 2, 2.4].map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <select
          className="ccb-rich-select"
          aria-label={t('rich.letterSpacing')}
          title={t('rich.letterSpacing')}
          value={letterSpacing}
          onChange={(event) => {
            const next = parseOptionalNumber(event.target.value);
            onChange({ letterSpacing: next });
          }}
        >
          <option value="">{t('rich.letterSpacingPlaceholder')}</option>
          {[-0.5, 0, 0.5, 1, 2, 4].map((value) => (
            <option key={value} value={value}>
              {t('rich.px', { value })}
            </option>
          ))}
        </select>
        <span className="ccb-toolbar-sep" />
        <button
          type="button"
          className={linkOpen ? 'ccb-toolbar-btn ccb-toolbar-btn--active' : 'ccb-toolbar-btn'}
          aria-label={t('rich.link')}
          title={t('rich.linkTitle')}
          aria-pressed={linkOpen}
          onClick={() => {
            captureSelection();
            setLinkError(null);
            setLinkOpen((open) => !open);
          }}
        >
          🔗
        </button>
      </div>

      {linkOpen ? (
        <div className="ccb-rich-link-panel">
          <input
            type="url"
            aria-label={t('rich.linkUrl')}
            placeholder="https://…"
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
          />
          <button
            type="button"
            className="ccb-toolbar-btn"
            aria-label={t('rich.applyLink')}
            onClick={applyLink}
          >
            {t('rich.apply')}
          </button>
          <button
            type="button"
            className="ccb-toolbar-btn"
            aria-label={t('rich.removeLink')}
            onClick={() => exec('unlink')}
          >
            {t('rich.remove')}
          </button>
        </div>
      ) : null}
      {linkError ? (
        <p className="ccb-rich-error" role="alert">
          {linkError}
        </p>
      ) : null}
    </div>
  );
}
