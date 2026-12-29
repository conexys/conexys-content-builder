import { useRef, useState } from 'react';
import type { AssetKind, MediaLibrary, UploadAdapter } from './assets';
import { defaultAssetAccept, normalizeUploadResult } from './assets';
import { MediaPicker } from './MediaPicker';
import { useT } from './i18n';

export interface AssetFieldProps {
  label: string;
  value: string;
  kind: AssetKind;
  onChange: (url: string) => void;
  uploadAdapter?: UploadAdapter;
  mediaLibrary?: MediaLibrary;
  placeholder?: string;
  accept?: string;
}

/**
 * Campo URL + selector de recursos. Sin adaptadores sigue siendo un input de
 * URL manual; con `uploadAdapter` permite subir y con `mediaLibrary` elegir.
 */
export function AssetField({
  label,
  value,
  kind,
  onChange,
  uploadAdapter,
  mediaLibrary,
  placeholder,
  accept: acceptOverride,
}: AssetFieldProps) {
  const t = useT();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  async function handleFile(file: File | undefined): Promise<void> {
    if (!file || !uploadAdapter || uploading) return;
    if (uploadAdapter.maxSizeBytes !== undefined && file.size > uploadAdapter.maxSizeBytes) {
      setStatus(t('asset.tooLarge'));
      return;
    }
    setUploading(true);
    setStatus(t('asset.uploading'));
    try {
      const result = await uploadAdapter.upload(file, { kind });
      const asset = normalizeUploadResult(result);
      if (!asset) {
        setStatus(t('asset.invalidResult'));
        return;
      }
      setStatus(null);
      onChange(asset.url);
    } catch {
      setStatus(t('asset.uploadError'));
    } finally {
      setUploading(false);
    }
  }

  const accept = acceptOverride ?? uploadAdapter?.accept ?? defaultAssetAccept(kind);

  return (
    <div className="ccb-asset-field">
      <label>
        {label}
        <input
          type="text"
          value={value}
          placeholder={placeholder ?? 'https://…'}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      {uploadAdapter || mediaLibrary ? (
        <div className="ccb-asset-actions">
          {uploadAdapter ? (
            <>
              <input
                ref={fileRef}
                type="file"
                accept={accept}
                className="ccb-asset-file"
                aria-label={t('asset.fileAria', { label })}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  void handleFile(file);
                }}
              />
              <button
                type="button"
                className="ccb-settings-apply"
                aria-label={t('asset.uploadAria', { label })}
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? t('common.uploading') : t('asset.upload')}
              </button>
            </>
          ) : null}
          {mediaLibrary ? (
            <button
              type="button"
              className="ccb-settings-apply"
              aria-label={t('asset.libraryAria', { label })}
              onClick={() => setPickerOpen(true)}
            >
              {t('asset.library')}
            </button>
          ) : null}
        </div>
      ) : (
        <p className="ccb-settings-note">{t('asset.noManager')}</p>
      )}
      {status ? (
        <p className="ccb-asset-status" role="status">
          {status}
        </p>
      ) : null}
      {pickerOpen && mediaLibrary ? (
        <MediaPicker
          kind={kind}
          mediaLibrary={mediaLibrary}
          onClose={() => setPickerOpen(false)}
          onSelect={(asset) => {
            onChange(asset.url);
            setPickerOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
