import { DomainError } from '@mf/shared-kernel';

/** STM-11: moeda ou escala desconhecida daria um valor errado sem nenhum sinal. */
export class UnsupportedStatementValueError extends DomainError {
  constructor(fileName: string, column: string, value: string) {
    super(
      'MARKET_DATA_UNSUPPORTED_VALUE',
      `O arquivo ${fileName} traz ${column} = "${value}", que o sistema não sabe converter. Nada foi importado; verifique o arquivo na fonte.`,
      { fileName, column, value },
    );
  }
}
