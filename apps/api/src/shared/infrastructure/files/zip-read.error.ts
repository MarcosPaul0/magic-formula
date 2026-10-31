import { DomainError } from '@mf/shared-kernel';

/** UPL-07, UPL-09, UPL-10: cada motivo tem código e mensagem próprios, mostrados ao usuário. */
export class ZipReadError extends DomainError {
  static corrupted(fileName: string): ZipReadError {
    return new ZipReadError(
      'ZIP_CORRUPTED',
      `O arquivo ${fileName} está corrompido ou não é um ZIP. Baixe o arquivo de novo.`,
    );
  }

  /** UPL-07: o ZIP abriu, mas os bytes da entrada não conferem com o CRC-32 ou o tamanho declarados. */
  static damagedEntry(fileName: string, entryName: string): ZipReadError {
    return new ZipReadError(
      'ZIP_CORRUPTED',
      `A entrada "${entryName}" do arquivo ${fileName} está corrompida: o conteúdo não confere com o CRC-32 e o tamanho declarados no ZIP. Baixe o arquivo de novo.`,
    );
  }

  static unsafePath(fileName: string, entryName: string): ZipReadError {
    return new ZipReadError(
      'ZIP_UNSAFE_PATH',
      `O arquivo ${fileName} foi rejeitado: a entrada "${entryName}" aponta para fora da pasta do ZIP. Use o arquivo oficial da fonte.`,
    );
  }

  static bomb(fileName: string, reason: string): ZipReadError {
    return new ZipReadError(
      'ZIP_BOMB',
      `O arquivo ${fileName} foi rejeitado: ${reason}. Use o arquivo oficial da fonte.`,
    );
  }

  static entryNotFound(fileName: string, entryName: string): ZipReadError {
    return new ZipReadError(
      'ZIP_ENTRY_NOT_FOUND',
      `O arquivo ${fileName} não contém a entrada "${entryName}". Use o arquivo oficial da fonte.`,
    );
  }
}
