/** Tipo de recurso que se puede subir o elegir de una biblioteca de medios. */
export type AssetKind = 'image' | 'video' | 'audio' | 'file';

/** Recurso devuelto por `UploadAdapter` o `MediaLibrary`. */
export interface AssetItem {
  /** Identificador opcional en el sistema del consumidor. */
  id?: string;
  /** URL pública o ruta del recurso. */
  url: string;
  name?: string;
  alt?: string;
  mime?: string;
  width?: number;
  height?: number;
  size?: number;
}

/** Contexto que recibe el adaptador de subida. */
export interface UploadContext {
  kind: AssetKind;
  signal?: AbortSignal;
}

/**
 * Adaptador de subida inyectado por el consumidor.
 *
 * El editor no conoce el backend: llama a `upload(file)` y usa la URL
 * devuelta. Puede devolver una URL o un `AssetItem`.
 */
export interface UploadAdapter {
  upload(file: File, context?: UploadContext): Promise<string | AssetItem>;
  /** Atributo `accept` del selector de archivos (p. ej. `image/*`). */
  accept?: string;
  /** Límite opcional en bytes; si se supera se muestra un error y no se sube. */
  maxSizeBytes?: number;
}

/** Consulta opcional para la biblioteca de medios. */
export interface MediaLibraryQuery {
  query?: string;
  kind?: AssetKind;
}

/** Biblioteca de medios inyectada por el consumidor. */
export interface MediaLibrary {
  list(query?: MediaLibraryQuery): Promise<AssetItem[]>;
}

/** Aceptador por defecto del selector de archivos según el tipo de recurso. */
export function defaultAssetAccept(kind: AssetKind): string {
  switch (kind) {
    case 'image':
      return 'image/*';
    case 'video':
      return 'video/*';
    case 'audio':
      return 'audio/*';
    default:
      return '';
  }
}

/** Normaliza el resultado de una subida; rechaza URLs vacías. */
export function normalizeUploadResult(result: string | AssetItem): AssetItem | null {
  if (typeof result === 'string') {
    const url = result.trim();
    return url ? { url } : null;
  }
  if (!result || typeof result.url !== 'string') return null;
  const url = result.url.trim();
  if (!url) return null;
  return { ...result, url };
}
