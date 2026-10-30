import { DomainError } from '../domain/domain-error.js';

export class InvalidDecimalError extends DomainError {
  constructor(input: string) {
    super(
      'DECIMAL_INVALID',
      `Valor decimal inválido: "${input}". Informe um número como "1234.56", com ponto como separador decimal.`,
      { input },
    );
  }
}
