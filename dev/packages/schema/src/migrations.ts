import { DOCUMENT_SCHEMA_VERSION } from './primitives.js';

/** Transforma un documento de la versión N a la N+1. */
export type DocumentMigration = (input: Record<string, unknown>) => Record<string, unknown>;

/**
 * Tabla de migraciones. La clave es la versión de origen; la migración debe
 * devolver el documento con `version` incrementada en uno.
 *
 * Vacía por ahora: la versión 1 es la primera del formato. Al añadir la
 * versión 2 se registrará aquí `1: migrarV1aV2`.
 */
export const documentMigrations: Readonly<Record<number, DocumentMigration>> = {};

export class DocumentVersionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DocumentVersionError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Aplica las migraciones necesarias hasta la versión actual.
 * Deja el objeto tal cual si no tiene una versión reconocible (la validación
 * estructural se encargará de rechazarlo). Lanza `DocumentVersionError` si el
 * documento es de una versión futura o no existe la migración necesaria.
 */
export function migrateDocument(input: unknown): unknown {
  if (!isRecord(input)) return input;

  const rawVersion = input.version;
  let version: number;
  if (typeof rawVersion === 'number' && Number.isInteger(rawVersion) && rawVersion >= 1) {
    if (rawVersion > DOCUMENT_SCHEMA_VERSION) {
      throw new DocumentVersionError(
        `El documento usa la versión ${rawVersion}, más nueva que la soportada (${DOCUMENT_SCHEMA_VERSION})`,
      );
    }
    version = rawVersion;
  } else {
    // Sin versión válida se trata como versión 0 y se exige migración.
    version = 0;
  }

  let current: Record<string, unknown> = input;

  while (version < DOCUMENT_SCHEMA_VERSION) {
    const migration = documentMigrations[version];
    if (!migration) {
      throw new DocumentVersionError(`No hay migración disponible para la versión ${version}`);
    }
    current = migration(current);
    version += 1;
  }

  return current;
}
