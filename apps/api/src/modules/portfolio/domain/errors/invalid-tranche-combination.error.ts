import { DomainError } from '@mf/shared-kernel';

/** PLN-04, livro p. 104: (L − 1) × k passaria de 10 meses. */
export class InvalidTrancheCombinationError extends DomainError {
  constructor(targetPortfolioSize: number, trancheIntervalMonths: number) {
    super(
      'PORTFOLIO_INVALID_COMBINATION',
      'Com 29 ou 30 ações a cada 3 meses, o 5º lote cairia no mês 12. ' +
        'Use intervalo de 2 meses ou até 28 ações (livro p. 104)',
      { targetPortfolioSize, trancheIntervalMonths },
    );
  }
}
