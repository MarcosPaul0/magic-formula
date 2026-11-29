import { err, type LocalDate, ok, type Result } from '@mf/shared-kernel';

import type { RankingProvider } from '../../src/modules/portfolio/application/ports/ranking-provider.port.js';
import { NoQuotesForRecommendationError } from '../../src/modules/portfolio/domain/errors/no-quotes-for-recommendation.error.js';
import type { RankingForSelection } from '../../src/modules/portfolio/domain/value-objects/ranking-for-selection.vo.js';

/** Rankings já calculados; guarda as datas pedidas para conferir REC-01. */
export class FakeRankingProvider implements RankingProvider {
  private readonly dates: LocalDate[] = [];

  constructor(private readonly rankings: readonly RankingForSelection[] = []) {}

  get requestedDates(): readonly string[] {
    return this.dates.map((date) => date.toString());
  }

  /** O de data-base mais recente ≤ `date`, como o último pregão faria. */
  rankingOnOrBefore(
    date: LocalDate,
  ): Promise<Result<RankingForSelection, NoQuotesForRecommendationError>> {
    this.dates.push(date);
    const latest = this.rankings
      .filter((ranking) => !ranking.asOf.isAfter(date))
      .reduce<RankingForSelection | undefined>(
        (best, ranking) => (best && !ranking.asOf.isAfter(best.asOf) ? best : ranking),
        undefined,
      );
    return Promise.resolve(latest ? ok(latest) : err(new NoQuotesForRecommendationError(date)));
  }

  rankingOf(
    snapshotId: string,
  ): Promise<Result<RankingForSelection, NoQuotesForRecommendationError>> {
    const found = this.rankings.find((ranking) => ranking.snapshotId === snapshotId);
    if (found) return Promise.resolve(ok(found));
    // Snapshot é imutável e nunca apagado: pedir um que não existe é erro do próprio teste.
    throw new Error(`snapshot ${snapshotId} não cadastrado no fake`);
  }
}
