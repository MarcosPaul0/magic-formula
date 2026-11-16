import { DomainError, type LocalDate } from '@mf/shared-kernel';

/** REC-10: sem pregão ≤ a data de cálculo não há ranking para recomendar. */
export class NoQuotesForRecommendationError extends DomainError {
  constructor(date: LocalDate) {
    super('PORTFOLIO_NO_QUOTES', 'Importe as cotações da B3 antes de gerar a recomendação', {
      date: date.toString(),
    });
  }
}
