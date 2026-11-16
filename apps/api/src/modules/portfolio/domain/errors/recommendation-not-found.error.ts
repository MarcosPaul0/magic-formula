import { DomainError } from '@mf/shared-kernel';

/** EXP-04: lote sem recomendação, ou ação que não está aberta nela. */
export class RecommendationNotFoundError extends DomainError {
  private constructor(message: string, trancheNumber: number) {
    super('PORTFOLIO_RECOMMENDATION_NOT_FOUND', message, { trancheNumber });
  }

  static forTranche(trancheNumber: number): RecommendationNotFoundError {
    return new RecommendationNotFoundError(
      `O lote ${String(trancheNumber)} ainda não tem recomendação. Gere a recomendação primeiro`,
      trancheNumber,
    );
  }

  static forItem(trancheNumber: number, ticker: string): RecommendationNotFoundError {
    return new RecommendationNotFoundError(
      `${ticker} não está aberta na recomendação do lote ${String(trancheNumber)}`,
      trancheNumber,
    );
  }

  static forSubstitute(trancheNumber: number, ticker: string): RecommendationNotFoundError {
    return new RecommendationNotFoundError(
      `Não há substituta para ${ticker} no ranking do lote ${String(trancheNumber)}`,
      trancheNumber,
    );
  }
}
