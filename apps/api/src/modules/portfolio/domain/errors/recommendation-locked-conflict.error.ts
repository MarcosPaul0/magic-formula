import { DomainError } from '@mf/shared-kernel';

/** REC-13: depois da primeira compra ou "Não comprei", a recomendação fica. */
export class RecommendationLockedConflictError extends DomainError {
  constructor(trancheNumber: number) {
    super(
      'PORTFOLIO_RECOMMENDATION_LOCKED_CONFLICT',
      `O lote ${String(trancheNumber)} já tem compra confirmada ou ação marcada "Não comprei"; ` +
        'a recomendação não pode ser gerada de novo',
      { trancheNumber },
    );
  }
}
