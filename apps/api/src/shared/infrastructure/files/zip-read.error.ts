import { DomainError } from '@mf/shared-kernel';

/** UPL-07, UPL-09, UPL-10: cada motivo tem código e mensagem próprios, mostrados ao usuário. */
export class ZipReadError extends DomainError {
  static corrupted(fileName: string): ZipReadError {
    return new ZipReadError(
      'ZIP_CORRUPTED',
      `O arquivo ${fileName} está corrompido ou não é um ZIP. Baixe o arquivo de novo.`,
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
