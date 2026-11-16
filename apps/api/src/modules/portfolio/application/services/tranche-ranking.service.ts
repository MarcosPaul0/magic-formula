import { err, type Result } from '@mf/shared-kernel';

import type { NoQuotesForRecommendationError } from '../../domain/errors/no-quotes-for-recommendation.error.js';
import { RecommendationNotFoundError } from '../../domain/errors/recommendation-not-found.error.js';
import { TrancheNotFoundError } from '../../domain/errors/tranche-not-found.error.js';
import type { PortfolioPlan } from '../../domain/model/portfolio-plan.aggregate.js';
import type { RankingForSelection } from '../../domain/value-objects/ranking-for-selection.vo.js';
import type { RankingProvider } from '../ports/ranking-provider.port.js';

export type TrancheRankingError =
  TrancheNotFoundError | RecommendationNotFoundError | NoQuotesForRecommendationError;

/** DEV-02, DEV-05: substitutas e compras fora da lista vêm do snapshot da recomendação do lote. */
export function loadTrancheRanking(
  rankings: RankingProvider,
  plan: PortfolioPlan,
  trancheNumber: number,
): Promise<Result<RankingForSelection, TrancheRankingError>> {
  const tranche = plan.tranche(trancheNumber);
  if (!tranche) return Promise.resolve(err(new TrancheNotFoundError(trancheNumber)));
  if (!tranche.recommendation) {
    return Promise.resolve(err(RecommendationNotFoundError.forTranche(trancheNumber)));
  }
  return rankings.rankingOf(tranche.recommendation.snapshotId);
}
