import { DomainError } from '@mf/shared-kernel';

/** UPL-07 e REL-06: a CVM e a B3 publicam em Latin-1; outra codificação estragaria os acentos. */
export class InvalidFileEncodingError extends DomainError {
  constructor(fileName: string) {
    super(
      'MARKET_DATA_INVALID_ENCODING',
      `O arquivo ${fileName} não está em Latin-1, a codificação dos arquivos oficiais. Baixe o arquivo de novo, sem abrir e salvar em outro programa.`,
      { fileName },
    );
  }
}
