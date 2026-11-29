import { DomainError } from '@mf/shared-kernel';

/** UPL-06. */
export class FileTypeMismatchError extends DomainError {
  constructor(fileName: string, typeFromName: string, typeFromContent: string) {
    super(
      'MARKET_DATA_FILE_TYPE_MISMATCH',
      `O nome do arquivo ${fileName} indica ${typeFromName}, mas o conteúdo é de ${typeFromContent}. Confira se enviou o arquivo certo.`,
      { fileName, typeFromName, typeFromContent },
    );
  }
}
