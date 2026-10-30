import { DomainError } from '@mf/shared-kernel';

/** RNF-CON-03: layout diferente do esperado nunca chega ao banco. */
export class FileLayoutChangedError extends DomainError {
  static missingColumn(fileName: string, column: string): FileLayoutChangedError {
    return new FileLayoutChangedError(
      `Layout do arquivo ${fileName} mudou: coluna ${column} ausente`,
      { fileName, column },
    );
  }

  static invalidField(fileName: string, field: string): FileLayoutChangedError {
    return new FileLayoutChangedError(
      `Layout do arquivo ${fileName} mudou: campo ${field} inválido`,
      { fileName, field },
    );
  }

  private constructor(message: string, details: Readonly<Record<string, string>>) {
    super('MARKET_DATA_LAYOUT_CHANGED', message, details);
  }
}
