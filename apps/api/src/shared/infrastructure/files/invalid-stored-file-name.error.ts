import { DomainError } from '@mf/shared-kernel';

export class InvalidStoredFileNameError extends DomainError {
  constructor(fileName: string) {
    super(
      'FILE_STORAGE_INVALID_NAME',
      `Nome de arquivo inválido: "${fileName}". Renomeie o arquivo, sem pastas no nome, e envie de novo.`,
      { fileName },
    );
  }
}
