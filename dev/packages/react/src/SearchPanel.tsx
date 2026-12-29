import { useMemo, useState } from 'react';
import type { Document } from '@conexys/content-builder-schema';
import { Modal } from './Modal';
import { findDocumentText } from './search';
import { useT } from './i18n';

export interface SearchPanelProps {
  document: Document;
  onClose: () => void;
  onSelectBlock: (blockId: string) => void;
  onReplaceAll: (query: string, replacement: string) => number;
}

/** Modal de búsqueda y reemplazo de texto en las props de los bloques (F7-C). */
export function SearchPanel({
  document,
  onClose,
  onSelectBlock,
  onReplaceAll,
}: SearchPanelProps) {
  const t = useT();
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const result = useMemo(() => findDocumentText(document, query), [document, query]);

  return (
    <Modal
      title={t('search.title')}
      onClose={onClose}
      variant="dialog"
      className="ccb-search-modal"
      closeLabel={t('search.close')}
    >
      <label>
        {t('search.find')}
        <input
          type="search"
          aria-label={t('search.find')}
          placeholder={t('search.findPlaceholder')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setMessage(null);
          }}
        />
      </label>
      <label>
        {t('search.replace')}
        <input
          type="text"
          aria-label={t('search.replace')}
          placeholder={t('search.replacePlaceholder')}
          value={replacement}
          onChange={(event) => setReplacement(event.target.value)}
        />
      </label>
      <p className="ccb-settings-note" role="status">
        {query
          ? result.total > 0
            ? t('search.results', { total: result.total, blocks: result.blocks.length })
            : t('search.noResults')
          : t('search.hint')}
      </p>
      {message ? <p className="ccb-settings-note">{message}</p> : null}
      <div className="ccb-search-actions">
        <button
          type="button"
          className="ccb-settings-apply"
          disabled={result.blocks.length === 0}
          onClick={() => {
            const first = result.blocks[0];
            if (first) onSelectBlock(first.blockId);
          }}
        >
          {t('search.next')}
        </button>
        <button
          type="button"
          className="ccb-settings-apply ccb-settings-apply--primary"
          disabled={result.total === 0 || query.length === 0}
          onClick={() => {
            const count = onReplaceAll(query, replacement);
            setMessage(t('search.replaced', { count }));
          }}
        >
          {t('search.replaceAll')}
        </button>
      </div>
    </Modal>
  );
}
