import type { ReactNode } from 'react';
import type { Block } from '@conexys/content-builder-schema';
import { AssetField } from './AssetField';
import type { MediaLibrary, UploadAdapter } from './assets';
import { ColorPicker } from './ColorPicker';
import { IconPicker } from './IconPicker';
import { Modal } from './Modal';
import { useT } from './i18n';
import type { Translate } from './i18n';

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
  const t = useT();
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      {includeEmpty ? <option value="">{t('settings.default')}</option> : null}
      <option value="left">{t('settings.alignLeft')}</option>
      <option value="center">{t('settings.alignCenter')}</option>
      <option value="right">{t('settings.alignRight')}</option>
    </select>
  );
}

interface FieldContext {
  props: Record<string, unknown>;
  onChange: (patch: Record<string, unknown>) => void;
  t: Translate;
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
      {useT()('common.remove')}
    </button>
  );
}

function FormEditor({ props, onChange, t }: FieldContext) {
  const fields = asRecords(props['fields']);
  return (
    <>
      <label>
        {t('settings.formTitle')}
        <input
          type="text"
          value={asText(props['title'])}
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </label>
      {fields.map((field, index) => (
        <div className="ccb-settings-item" key={index}>
          <div className="ccb-settings-item-head">
            <strong>{t('settings.fieldN', { n: index + 1 })}</strong>
            <RemoveButton
              label={t('settings.removeField', { n: index + 1 })}
              disabled={fields.length <= 1}
              onClick={() => onChange({ fields: removeAt(fields, index) })}
            />
          </div>
          <label>
            {t('settings.fieldLabel')}
            <input
              type="text"
              value={asText(field['label'])}
              onChange={(event) =>
                onChange({ fields: replaceAt(fields, index, { label: event.target.value }) })
              }
            />
          </label>
          <label>
            {t('settings.fieldType')}
            <select
              value={asText(field['type']) || 'text'}
              onChange={(event) =>
                onChange({ fields: replaceAt(fields, index, { type: event.target.value }) })
              }
            >
              <option value="text">{t('settings.fieldTypeText')}</option>
              <option value="email">{t('settings.fieldTypeEmail')}</option>
              <option value="tel">{t('settings.fieldTypeTel')}</option>
              <option value="textarea">{t('settings.fieldTypeTextarea')}</option>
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
            {t('settings.required')}
          </label>
        </div>
      ))}
      <AddButton
        label={t('settings.addField')}
        disabled={fields.length >= 12}
        onClick={() => onChange({ fields: [...fields, { label: t('settings.newFieldLabel'), type: 'text' }] })}
      />
      <label>
        {t('settings.submitLabel')}
        <input
          type="text"
          value={asText(props['submitLabel'])}
          onChange={(event) => onChange({ submitLabel: event.target.value })}
        />
      </label>
      <label>
        {t('settings.action')}
        <input
          type="text"
          value={asText(props['action'])}
          placeholder={t('settings.actionPlaceholder')}
          onChange={(event) => onChange({ action: event.target.value })}
        />
      </label>
    </>
  );
}

function TableEditor({ props, onChange, t }: FieldContext) {
  const headers = asStrings(props['headers']);
  const rows = Array.isArray(props['rows'])
    ? props['rows'].map((row) => asStrings(row))
    : [];
  return (
    <>
      <label>
        {t('settings.tableCaption')}
        <input
          type="text"
          value={asText(props['caption'])}
          onChange={(event) => onChange({ caption: event.target.value })}
        />
      </label>
      <div className="ccb-settings-item">
        <div className="ccb-settings-item-head">
          <strong>{t('settings.headers')}</strong>
          <AddButton
            label={t('settings.addColumn')}
            disabled={headers.length >= 10}
            onClick={() =>
              onChange({
                headers: [...headers, t('settings.columnN', { n: headers.length + 1 })],
                rows: rows.map((row) => [...row, '']),
              })
            }
          />
        </div>
        {headers.map((header, columnIndex) => (
          <div className="ccb-settings-row" key={columnIndex}>
            <input
              type="text"
              aria-label={t('settings.headerAria', { n: columnIndex + 1 })}
              value={header}
              onChange={(event) => {
                const next = [...headers];
                next[columnIndex] = event.target.value;
                onChange({ headers: next });
              }}
            />
            <RemoveButton
              label={t('settings.removeColumn', { n: columnIndex + 1 })}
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
            <strong>{t('settings.rowN', { n: rowIndex + 1 })}</strong>
            <RemoveButton
              label={t('settings.removeRow', { n: rowIndex + 1 })}
              disabled={rows.length <= 1}
              onClick={() => onChange({ rows: removeAt(rows, rowIndex) })}
            />
          </div>
          {headers.map((_, columnIndex) => (
            <input
              key={columnIndex}
              type="text"
              aria-label={t('settings.cellAria', { r: rowIndex + 1, c: columnIndex + 1 })}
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
        label={t('settings.addRow')}
        onClick={() => onChange({ rows: [...rows, headers.map(() => '')] })}
      />
    </>
  );
}

function CardsEditor({ props, onChange, t, uploadAdapter, mediaLibrary }: FieldContext) {
  const items = asRecords(props['items']);
  return (
    <>
      <label>
        {t('settings.columns')}
        <select
          value={String(asNumber(props['columns'], 3))}
          onChange={(event) => onChange({ columns: Number(event.target.value) })}
        >
          <option value="2">{t('settings.columnsOption', { n: 2 })}</option>
          <option value="3">{t('settings.columnsOption', { n: 3 })}</option>
          <option value="4">{t('settings.columnsOption', { n: 4 })}</option>
        </select>
      </label>
      {items.map((item, index) => (
        <div className="ccb-settings-item" key={index}>
          <div className="ccb-settings-item-head">
            <strong>{t('settings.cardN', { n: index + 1 })}</strong>
            <RemoveButton
              label={t('settings.removeCard', { n: index + 1 })}
              disabled={items.length <= 1}
              onClick={() => onChange({ items: removeAt(items, index) })}
            />
          </div>
          <label>
            {t('settings.cardTitle')}
            <input
              type="text"
              value={asText(item['title'])}
              onChange={(event) =>
                onChange({ items: replaceAt(items, index, { title: event.target.value }) })
              }
            />
          </label>
          <label>
            {t('settings.cardText')}
            <textarea
              value={asText(item['text'])}
              onChange={(event) =>
                onChange({ items: replaceAt(items, index, { text: event.target.value }) })
              }
            />
          </label>
          <AssetField
            label={t('settings.cardImage', { n: index + 1 })}
            kind="image"
            value={asText(item['image'])}
            uploadAdapter={uploadAdapter}
            mediaLibrary={mediaLibrary}
            onChange={(value) => onChange({ items: replaceAt(items, index, { image: value }) })}
          />
          <label>
            {t('settings.cardHref')}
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
        label={t('settings.addCard')}
        disabled={items.length >= 12}
        onClick={() =>
          onChange({ items: [...items, { title: t('settings.newCardTitle'), text: t('settings.newCardText') }] })
        }
      />
    </>
  );
}

function StatsEditor({ props, onChange, t }: FieldContext) {
  const items = asRecords(props['items']);
  return (
    <>
      {items.map((item, index) => (
        <div className="ccb-settings-item" key={index}>
          <div className="ccb-settings-item-head">
            <strong>{t('settings.statN', { n: index + 1 })}</strong>
            <RemoveButton
              label={t('settings.removeStat', { n: index + 1 })}
              disabled={items.length <= 1}
              onClick={() => onChange({ items: removeAt(items, index) })}
            />
          </div>
          <label>
            {t('settings.value')}
            <input
              type="text"
              value={asText(item['value'])}
              onChange={(event) =>
                onChange({ items: replaceAt(items, index, { value: event.target.value }) })
              }
            />
          </label>
          <label>
            {t('settings.labelField')}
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
        label={t('settings.addStat')}
        disabled={items.length >= 8}
        onClick={() => onChange({ items: [...items, { value: '0', label: t('settings.newStatLabel') }] })}
      />
    </>
  );
}

function AccordionEditor({ props, onChange, t }: FieldContext) {
  const items = asRecords(props['items']);
  return (
    <>
      {items.map((item, index) => (
        <div className="ccb-settings-item" key={index}>
          <div className="ccb-settings-item-head">
            <strong>{t('settings.accordionItemN', { n: index + 1 })}</strong>
            <RemoveButton
              label={t('settings.removeAccordionItem', { n: index + 1 })}
              disabled={items.length <= 1}
              onClick={() => onChange({ items: removeAt(items, index) })}
            />
          </div>
          <label>
            {t('settings.accordionTitle')}
            <input
              type="text"
              value={asText(item['title'])}
              onChange={(event) =>
                onChange({ items: replaceAt(items, index, { title: event.target.value }) })
              }
            />
          </label>
          <label>
            {t('settings.accordionContent')}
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
        label={t('settings.addAccordionItem')}
        disabled={items.length >= 12}
        onClick={() =>
          onChange({ items: [...items, { title: t('settings.newAccordionTitle'), content: t('settings.defaultContent') }] })
        }
      />
    </>
  );
}

function TabsEditor({ props, onChange, t }: FieldContext) {
  const tabs = asRecords(props['tabs']);
  return (
    <>
      {tabs.map((tab, index) => (
        <div className="ccb-settings-item" key={index}>
          <div className="ccb-settings-item-head">
            <strong>{t('settings.tabN', { n: index + 1 })}</strong>
            <RemoveButton
              label={t('settings.removeTab', { n: index + 1 })}
              disabled={tabs.length <= 1}
              onClick={() => onChange({ tabs: removeAt(tabs, index) })}
            />
          </div>
          <label>
            {t('settings.tabTitle')}
            <input
              type="text"
              value={asText(tab['title'])}
              onChange={(event) =>
                onChange({ tabs: replaceAt(tabs, index, { title: event.target.value }) })
              }
            />
          </label>
          <label>
            {t('settings.tabContent')}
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
        label={t('settings.addTab')}
        disabled={tabs.length >= 8}
        onClick={() =>
          onChange({ tabs: [...tabs, { title: t('settings.newTabTitle'), content: t('settings.defaultContent') }] })
        }
      />
    </>
  );
}

function fieldsFor(block: Block, ctx: FieldContext): ReactNode {
  const props = ctx.props;
  const { onChange, t, uploadAdapter, mediaLibrary } = ctx;

  switch (block.type) {
    case 'text':
      return (
        <>
          <p className="ccb-settings-note">{t('settings.textNote')}</p>
          <label>
            {t('settings.align')}
            <AlignSelect
              value={asText(props['align']) || 'left'}
              includeEmpty
              onChange={(value) => onChange({ align: value === '' ? undefined : value })}
            />
          </label>
          <label>
            {t('settings.fontSizePx')}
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
            {t('settings.lineHeight')}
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
            {t('settings.letterSpacingPx')}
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
            {t('settings.text')}
            <input
              type="text"
              value={asText(props['text'])}
              onChange={(event) => onChange({ text: event.target.value })}
            />
          </label>
          <label>
            {t('settings.level')}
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
            {t('settings.align')}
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
            label={t('settings.imageUrl')}
            kind="image"
            value={asText(props['src'])}
            placeholder={t('settings.imagePlaceholder')}
            uploadAdapter={uploadAdapter}
            mediaLibrary={mediaLibrary}
            onChange={(value) => onChange({ src: value })}
          />
          <label>
            {t('settings.alt')}
            <input
              type="text"
              value={asText(props['alt'])}
              onChange={(event) => onChange({ alt: event.target.value })}
            />
          </label>
          <label>
            {t('settings.caption')}
            <input
              type="text"
              value={asText(props['caption'])}
              onChange={(event) => onChange({ caption: event.target.value })}
            />
          </label>
          <label>
            {t('settings.link')}
            <input
              type="text"
              value={asText(props['href'])}
              placeholder={t('settings.urlPlaceholder')}
              onChange={(event) => onChange({ href: event.target.value })}
            />
          </label>
          <label>
            {t('settings.align')}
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
            {t('settings.label')}
            <input
              type="text"
              value={asText(props['label'])}
              onChange={(event) => onChange({ label: event.target.value })}
            />
          </label>
          <label>
            {t('settings.link')}
            <input
              type="text"
              value={asText(props['href'])}
              onChange={(event) => onChange({ href: event.target.value })}
            />
          </label>
          <label>
            {t('settings.variant')}
            <select
              value={asText(props['variant']) || 'primary'}
              onChange={(event) => onChange({ variant: event.target.value })}
            >
              <option value="primary">{t('settings.variantPrimary')}</option>
              <option value="secondary">{t('settings.variantSecondary')}</option>
              <option value="outline">{t('settings.variantOutline')}</option>
            </select>
          </label>
          <label>
            {t('settings.align')}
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
            {t('settings.newTab')}
          </label>
        </>
      );

    case 'divider':
      return (
        <>
          <label>
            {t('settings.style')}
            <select
              value={asText(props['style']) || 'solid'}
              onChange={(event) => onChange({ style: event.target.value })}
            >
              <option value="solid">{t('settings.styleSolid')}</option>
              <option value="dashed">{t('settings.styleDashed')}</option>
              <option value="dotted">{t('settings.styleDotted')}</option>
            </select>
          </label>
          <ColorPicker
            label={t('settings.color')}
            value={asHexColor(props['color'])}
            onChange={(value) => onChange({ color: value })}
          />
        </>
      );

    case 'spacer':
      return (
        <label>
          {t('settings.heightPx')}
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
            {t('settings.itemsPerLine')}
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
            {t('settings.ordered')}
          </label>
          <label>
            {t('settings.align')}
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
            {t('settings.quoteText')}
            <textarea
              value={asText(props['text'])}
              onChange={(event) => onChange({ text: event.target.value })}
            />
          </label>
          <label>
            {t('settings.authorOptional')}
            <input
              type="text"
              value={asText(props['cite'])}
              onChange={(event) => onChange({ cite: event.target.value })}
            />
          </label>
          <label>
            {t('settings.align')}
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
            {t('settings.title')}
            <input
              type="text"
              value={asText(props['title'])}
              onChange={(event) => onChange({ title: event.target.value })}
            />
          </label>
          <label>
            {t('settings.subtitle')}
            <input
              type="text"
              value={asText(props['subtitle'])}
              onChange={(event) => onChange({ subtitle: event.target.value })}
            />
          </label>
          <label>
            {t('settings.align')}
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
            label={t('settings.videoUrl')}
            kind="video"
            value={asText(props['src'])}
            placeholder={t('settings.videoPlaceholder')}
            uploadAdapter={uploadAdapter}
            mediaLibrary={mediaLibrary}
            onChange={(value) => onChange({ src: value })}
          />
          <label>
            {t('settings.videoTitle')}
            <input
              type="text"
              value={asText(props['title'])}
              onChange={(event) => onChange({ title: event.target.value })}
            />
          </label>
          <label>
            {t('settings.videoCaption')}
            <input
              type="text"
              value={asText(props['caption'])}
              onChange={(event) => onChange({ caption: event.target.value })}
            />
          </label>
          <label>
            {t('settings.aspectRatio')}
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
            label={t('settings.audioUrl')}
            kind="audio"
            value={asText(props['src'])}
            placeholder={t('settings.audioPlaceholder')}
            uploadAdapter={uploadAdapter}
            mediaLibrary={mediaLibrary}
            onChange={(value) => onChange({ src: value })}
          />
          <label>
            {t('settings.title')}
            <input
              type="text"
              value={asText(props['title'])}
              onChange={(event) => onChange({ title: event.target.value })}
            />
          </label>
          <label>
            {t('settings.audioCaption')}
            <input
              type="text"
              value={asText(props['caption'])}
              onChange={(event) => onChange({ caption: event.target.value })}
            />
          </label>
        </>
      );

    case 'embed':
      return (
        <>
          <AssetField
            label={t('settings.embedUrl')}
            kind="video"
            value={asText(props['src'])}
            placeholder={t('settings.embedPlaceholder')}
            uploadAdapter={uploadAdapter}
            mediaLibrary={mediaLibrary}
            onChange={(value) => onChange({ src: value })}
          />
          <label>
            {t('settings.embedTitle')}
            <input
              type="text"
              value={asText(props['title'])}
              onChange={(event) => onChange({ title: event.target.value })}
            />
          </label>
          <label>
            {t('settings.aspectRatio')}
            <select
              value={asText(props['aspectRatio']) || '16:9'}
              onChange={(event) => onChange({ aspectRatio: event.target.value })}
            >
              <option value="16:9">16:9</option>
              <option value="4:3">4:3</option>
              <option value="1:1">1:1</option>
              <option value="21:9">21:9</option>
            </select>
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
          <AssetField
            label={t('settings.iconSvg')}
            kind="image"
            accept=".svg,image/svg+xml"
            value={asText(props['src'])}
            placeholder={t('settings.iconSvgPlaceholder')}
            uploadAdapter={uploadAdapter}
            mediaLibrary={mediaLibrary}
            onChange={(value) => onChange({ src: value })}
          />
          <label>
            {t('settings.sizePx')}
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
            label={t('settings.color')}
            value={asHexColor(props['color'] ?? '#0f766e')}
            onChange={(value) => onChange({ color: value })}
          />
          <label>
            {t('settings.align')}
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
            {t('settings.html')}
            <textarea
              value={asText(props['html'])}
              spellCheck={false}
              onChange={(event) => onChange({ html: event.target.value })}
            />
          </label>
          <p className="ccb-settings-warning">{t('settings.htmlWarning')}</p>
        </>
      );

    default:
      return (
        <p className="ccb-settings-note">{t('settings.unknown', { type: block.type })}</p>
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
  const t = useT();
  return (
    <Modal
      title={t('settings.panelTitle', { type: block.type })}
      onClose={onClose}
      variant="panel"
      className="ccb-settings-panel"
      ariaLabel={t('settings.aria', { type: block.type })}
      closeLabel={t('settings.close')}
    >
      {fieldsFor(block, {
        props: block.props,
        onChange,
        t,
        uploadAdapter,
        mediaLibrary,
      })}
    </Modal>
  );
}
