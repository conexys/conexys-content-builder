import { useEffect, useMemo, useState } from 'react';
import type { AssetItem, AssetKind, MediaLibrary } from './assets';
import { Modal } from './Modal';
import { useT } from './i18n';

export interface MediaPickerProps {
  kind: AssetKind;
  mediaLibrary: MediaLibrary;
  onSelect: (asset: AssetItem) => void;
  onClose: () => void;
}

/** Selector de recursos de la biblioteca de medios inyectada. */
export function MediaPicker({ kind, mediaLibrary, onSelect, onClose }: MediaPickerProps) {
  const t = useT();
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    mediaLibrary
      .list({ kind })
      .then((items) => {
        if (!active) return;
        setAssets(items.filter((item) => typeof item.url === 'string' && item.url.length > 0));
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(t('media.error'));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mediaLibrary, kind]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return assets;
    return assets.filter((asset) => {
      const haystack = `${asset.name ?? ''} ${asset.url} ${asset.alt ?? ''}`.toLowerCase();
      return haystack.includes(normalized);
    });
  }, [assets, query]);

  return (
    <Modal
      title={t('media.title')}
      onClose={onClose}
      variant="dialog"
      className="ccb-media-modal"
      closeLabel={t('media.close')}
    >
      <input
        type="search"
        className="ccb-media-search"
        aria-label={t('media.searchAria')}
        placeholder={t('media.searchPlaceholder')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {loading ? <p className="ccb-settings-note">{t('media.loading')}</p> : null}
      {error ? (
        <p className="ccb-settings-warning" role="alert">
          {error}
        </p>
      ) : null}
      {!loading && !error && filtered.length === 0 ? (
        <p className="ccb-settings-note">{t('media.empty')}</p>
      ) : null}
      {!loading && !error && filtered.length > 0 ? (
        <ul className="ccb-media-list">
          {filtered.map((asset, index) => (
            <li key={asset.id ?? `${asset.url}:${index}`}>
              <button
                type="button"
                className="ccb-media-item"
                aria-label={t('media.choose', { name: asset.name ?? asset.url })}
                onClick={() => onSelect(asset)}
              >
                {kind === 'image' ? (
                  <img className="ccb-media-thumb" src={asset.url} alt="" loading="lazy" />
                ) : (
                  <span className="ccb-media-kind">{kind.toUpperCase()}</span>
                )}
                <span className="ccb-media-meta">
                  <strong>{asset.name ?? asset.url}</strong>
                  <small>{asset.url}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </Modal>
  );
}
