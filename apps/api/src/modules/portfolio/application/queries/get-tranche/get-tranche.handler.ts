import { type Clock, err, ok, type Result } from '@mf/shared-kernel';

import type { NoQuotesForRecommendationError } from '../../../domain/errors/no-quotes-for-recommendation.error.js';
import { PortfolioPlanNotFoundError } from '../../../domain/errors/portfolio-plan-not-found.error.js';
import type { RecommendationNotFoundError } from '../../../domain/errors/recommendation-not-found.error.js';
import { TrancheNotFoundError } from '../../../domain/errors/tranche-not-found.error.js';
import type {
  PortfolioPlan,
  ScheduledTranche,
} from '../../../domain/model/portfolio-plan.aggregate.js';
import type { PortfolioPlanRepository } from '../../../domain/repositories/portfolio-plan.repository.js';
import type { TrancheRecommendation } from '../../../domain/value-objects/tranche-recommendation.vo.js';
import type { HolidayCalendarProvider } from '../../ports/holiday-calendar-provider.port.js';
import type { RankingProvider } from '../../ports/ranking-provider.port.js';
import { toPositionReadModel } from '../../read-models/position.read-model.js';
import {
  type RecommendationItemReadModel,
  toRecommendationItemReadModel,
} from '../../read-models/recommendation-item.read-model.js';
import type {
  TrancheReadModel,
  TrancheRecommendationReadModel,
} from '../../read-models/tranche.read-model.js';
import { loadPlanCalendar } from '../../services/plan-calendar.service.js';
import type { GetTrancheQuery } from './get-tranche.query.js';

export interface GetTrancheDependencies {
  readonly plans: PortfolioPlanRepository;
  readonly holidays: HolidayCalendarProvider;
  readonly rankings: RankingProvider;
  readonly clock: Clock;
}

export type GetTrancheError =
  | PortfolioPlanNotFoundError
  | TrancheNotFoundError
  | RecommendationNotFoundError
  | NoQuotesForRecommendationError;

function recommendationReadModel(
  recommendation: TrancheRecommendation,
  tranche: ScheduledTranche,
): TrancheRecommendationReadModel {
  return {
    snapshotId: recommendation.snapshotId,
    rankingAsOf: recommendation.rankingAsOf.toString(),
    recommendedAt: recommendation.recommendedAt.toISOString(),
    isLocked: recommendation.isLocked,
    items: recommendation.items.map(toRecommendationItemReadModel),
    total: recommendation.total.toString(),
    leftover: recommendation.leftover(tranche.capital).toString(),
  };
}

/** DEV-02: a primeira ação pulada que ainda não ganhou substituta. */
function unreplacedSkippedTicker(recommendation: TrancheRecommendation): string | undefined {
  const replaced = new Set(recommendation.items.map((item) => item.substituteFor));
  return recommendation.items.find(
    (item) => item.status === 'NOT_BOUGHT' && !replaced.has(item.ticker),
  )?.ticker;
}

/** RF-CAR-03: o lote com a recomendação, o total, a sobra e o aviso de antecipação (REC-12). */
export class GetTrancheHandler {
  constructor(private readonly dependencies: GetTrancheDependencies) {}

  async execute(query: GetTrancheQuery): Promise<Result<TrancheReadModel, GetTrancheError>> {
    const { plans, holidays, clock } = this.dependencies;
    const plan = await plans.findCurrent();
    if (!plan) return err(new PortfolioPlanNotFoundError());
    const today = clock.today();
    const calendar = await loadPlanCalendar(holidays, plan.settings, today);
    const tranche = plan
      .scheduledTranches(calendar)
      .find((candidate) => candidate.number === query.trancheNumber);
    if (!tranche) return err(new TrancheNotFoundError(query.trancheNumber));
    const substituteOffer = await this.substituteOffer(plan, tranche);
    if (!substituteOffer.ok) return substituteOffer;
    return ok({
      number: tranche.number,
      size: tranche.size,
      capital: tranche.capital.toString(),
      scheduledDate: tranche.scheduledDate.toString(),
      status: tranche.status,
      isBeforeScheduledDate: today.isBefore(tranche.scheduledDate),
      recommendation:
        tranche.recommendation && recommendationReadModel(tranche.recommendation, tranche),
      substituteOffer: substituteOffer.value,
      positions: plan.activePositions
        .filter((position) => position.trancheNumber === tranche.number)
        .map(toPositionReadModel),
    });
  }

  private async substituteOffer(
    plan: PortfolioPlan,
    tranche: ScheduledTranche,
  ): Promise<Result<RecommendationItemReadModel | undefined, GetTrancheError>> {
    const { recommendation } = tranche;
    const skippedTicker = recommendation && unreplacedSkippedTicker(recommendation);
    if (!recommendation || !skippedTicker) return ok(undefined);
    const ranking = await this.dependencies.rankings.rankingOf(recommendation.snapshotId);
    if (!ranking.ok) return ranking;
    const offer = plan.substituteOffer(tranche.number, ranking.value);
    if (!offer.ok) return offer;
    return ok(
      offer.value && toRecommendationItemReadModel(offer.value.withSubstituteFor(skippedTicker)),
    );
  }
}
