import { DomainError } from '@mf/shared-kernel';

/** RNF-PRE-03: linha sem documento no índice não tem `DT_RECEB`, e sem ele não há point-in-time. */
export class StatementNotInIndexError extends DomainError {
  constructor(fileName: string, document: string) {
    super(
      'MARKET_DATA_DOCUMENT_NOT_IN_INDEX',
      `O arquivo ${fileName} cita o documento ${document}, que não está no índice. Nada foi importado; baixe o arquivo de novo.`,
      { fileName, document },
    );
  }
}
