import { DomainError } from '@mf/shared-kernel';

/** UPL-07. */
export class UnknownFileLayoutError extends DomainError {
  constructor(fileName: string) {
    super(
      'MARKET_DATA_UNKNOWN_FILE_LAYOUT',
      `O conteúdo do arquivo ${fileName} não corresponde a nenhum arquivo oficial aceito. Use os arquivos indicados no passo a passo.`,
      { fileName },
    );
  }
}
