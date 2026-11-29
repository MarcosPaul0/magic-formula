import { DomainError } from '@mf/shared-kernel';

/** REL-01: falha inesperada depois do parse; a transação já desfez a escrita. */
export class ImportWriteFailedError extends DomainError {
  constructor(fileName: string, reason: string) {
    super(
      'MARKET_DATA_IMPORT_WRITE_FAILED',
      `Não foi possível gravar o arquivo ${fileName}. Os dados anteriores foram mantidos. Tente importar de novo.`,
      { fileName, reason },
    );
  }
}
