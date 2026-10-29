import { DomainError } from '../domain/domain-error.js';

export class DivisionByZeroError extends DomainError {
  constructor() {
    super(
      'DECIMAL_DIVISION_BY_ZERO',
      'Divisão por zero. Confira os dados de entrada e use um divisor diferente de zero.',
    );
  }
}
