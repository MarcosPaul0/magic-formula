import { DomainError } from '@mf/shared-kernel';

export class InvalidStatementVersionError extends DomainError {
  constructor(version: number) {
    super(
      'MARKET_DATA_INVALID_STATEMENT_VERSION',
      `Versão de demonstração inválida: ${String(version)}. Use o arquivo oficial da CVM, em que a versão é um inteiro maior que zero.`,
      { version },
    );
  }
}
