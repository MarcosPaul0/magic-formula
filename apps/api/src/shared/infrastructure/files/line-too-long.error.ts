import { DomainError } from '@mf/shared-kernel';

export class LineTooLongError extends DomainError {
  constructor(maxLineLength: number) {
    super(
      'FILE_LINE_TOO_LONG',
      `O arquivo tem uma linha com mais de ${String(maxLineLength)} caracteres e não parece ser um arquivo oficial. Baixe o arquivo de novo.`,
      { maxLineLength },
    );
  }
}
