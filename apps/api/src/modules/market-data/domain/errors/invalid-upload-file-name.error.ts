import { DomainError } from '@mf/shared-kernel';

/** UPL-14. */
export class InvalidUploadFileNameError extends DomainError {
  constructor(reason: string) {
    super(
      'MARKET_DATA_INVALID_FILE_NAME',
      `Nome de arquivo inválido: ${reason}. Renomeie o arquivo e envie de novo.`,
    );
  }
}
