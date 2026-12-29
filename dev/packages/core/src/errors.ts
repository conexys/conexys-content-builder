export type CommandErrorCode =
  | 'NOT_FOUND'
  | 'INVALID_INDEX'
  | 'INVALID_VALUE'
  | 'ROW_CAPACITY'
  | 'LAST_COLUMN'
  | 'LIMIT';

/** Error de dominio lanzado al aplicar un comando imposible o inválido. */
export class CommandError extends Error {
  readonly code: CommandErrorCode;

  constructor(code: CommandErrorCode, message: string) {
    super(message);
    this.name = 'CommandError';
    this.code = code;
  }
}

export function fail(code: CommandErrorCode, message: string): never {
  throw new CommandError(code, message);
}
