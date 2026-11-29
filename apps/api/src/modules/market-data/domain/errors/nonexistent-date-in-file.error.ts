import { DomainError } from '@mf/shared-kernel';

/** BEN-06: um valor num dia que não existe mostra que o arquivo está errado. */
export class NonexistentDateInFileError extends DomainError {
  constructor(fileName: string, day: number, month: number) {
    const date = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}`;
    super(
      'MARKET_DATA_NONEXISTENT_DATE',
      `O arquivo ${fileName} traz valor na data ${date}, que não existe nesse ano. Nada foi importado; baixe o arquivo de novo.`,
      { fileName, day, month },
    );
  }
}
