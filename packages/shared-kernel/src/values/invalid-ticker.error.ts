import { DomainError } from '../domain/domain-error.js';

export class InvalidTickerError extends DomainError {
  constructor(input: string) {
    super(
      'TICKER_INVALID',
      `Ticker inválido: "${input}". Informe 4 letras maiúsculas seguidas de 1 ou 2 dígitos (ex.: WEGE3).`,
      { input },
    );
  }
}
