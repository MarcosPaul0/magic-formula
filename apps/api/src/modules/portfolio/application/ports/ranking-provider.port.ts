import type { LocalDate, Result } from '@mf/shared-kernel';

import type { NoQuotesForRecommendationError } from '../../domain/errors/no-quotes-for-recommendation.error.js';
import type { RankingForSelection } from '../../domain/value-objects/ranking-for-selection.vo.js';

/** RF-CAR-03: ranking do `screening`, traduzido pelo ACL para a linguagem do `portfolio`. */
export interface RankingProvider {
  /** REC-01: ranking no último pregão ≤ `date`, reaproveitando o snapshot de mesmo hash. */
  rankingOnOrBefore(
    date: LocalDate,
  ): Promise<Result<RankingForSelection, NoQuotesForRecommendationError>>;
  /** DEV-02, DEV-04: o ranking do snapshot já vinculado à recomendação do lote. */
  rankingOf(
    snapshotId: string,
  ): Promise<Result<RankingForSelection, NoQuotesForRecommendationError>>;
}
