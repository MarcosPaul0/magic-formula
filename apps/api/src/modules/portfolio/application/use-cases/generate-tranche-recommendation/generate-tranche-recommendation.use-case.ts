import {
  type Clock,
  err,
  type LocalDate,
  ok,
  type Result,
  type UnitOfWork,
} from '@mf/shared-kernel';

import type { NoQuotesForRecommendationError } from '../../../domain/errors/no-quotes-for-recommendation.error.js';
import { PortfolioPlanNotFoundError } from '../../../domain/errors/portfolio-plan-not-found.error.js';
import { TrancheNotFoundError } from '../../../domain/errors/tranche-not-found.error.js';
import type { RecommendTrancheError } from '../../../domain/model/portfolio-plan.aggregate.js';
import type { PortfolioPlanRepository } from '../../../domain/repositories/portfolio-plan.repository.js';
import type { RankingForSelection } from '../../../domain/value-objects/ranking-for-selection.vo.js';
import type { HolidayCalendarProvider } from '../../ports/holiday-calendar-provider.port.js';
import type { RankingProvider } from '../../ports/ranking-provider.port.js';
import { loadPlanCalendar } from '../../services/plan-calendar.service.js';
import type { GenerateTrancheRecommendationCommand } from './generate-tranche-recommendation.command.js';

export interface GenerateTrancheRecommendationDependencies {
  readonly plans: PortfolioPlanRepository;
  readonly holidays: HolidayCalendarProvider;
  readonly rankings: RankingProvider;
  readonly clock: Clock;
  readonly unitOfWork: UnitOfWork;
}

export interface GeneratedTrancheRecommendation {
  readonly trancheNumber: number;
  readonly snapshotId: string;
}

export type GenerateTrancheRecommendationError =
  PortfolioPlanNotFoundError | NoQuotesForRecommendationError | RecommendTrancheError;

function earlierOf(left: LocalDate, right: LocalDate): LocalDate {
  return right.isBefore(left) ? right : left;
}

/** RF-CAR-03: recomenda o próximo lote pendente, ou gera de novo (REC-13). */
export class GenerateTrancheRecommendationUseCase {
  constructor(private readonly dependencies: GenerateTrancheRecommendationDependencies) {}

  async execute(
    command: GenerateTrancheRecommendationCommand,
  ): Promise<Result<GeneratedTrancheRecommendation, GenerateTrancheRecommendationError>> {
    const ranking = await this.rankingFor(command.trancheNumber);
    if (!ranking.ok) return ranking;
    const { plans, holidays, clock, unitOfWork } = this.dependencies;
    return unitOfWork.run(async () => {
      const plan = await plans.findCurrent();
      if (!plan) return err(new PortfolioPlanNotFoundError());
      const tranche = plan.recommendTranche({
        trancheNumber: command.trancheNumber,
        ranking: ranking.value,
        calendar: await loadPlanCalendar(holidays, plan.settings, clock.today()),
        now: clock.now(),
      });
      if (!tranche.ok) return tranche;
      await plans.save(plan);
      return ok({ trancheNumber: tranche.value.number, snapshotId: ranking.value.snapshotId });
    });
  }

  /**
   * REC-01: ranking no último pregão ≤ min(hoje, data ajustada do lote). Calculado fora da
   * transação do plano, porque o `screening` abre a sua própria.
   */
  private async rankingFor(
    trancheNumber: number,
  ): Promise<
    Result<
      RankingForSelection,
      PortfolioPlanNotFoundError | TrancheNotFoundError | NoQuotesForRecommendationError
    >
  > {
    const { plans, holidays, rankings, clock } = this.dependencies;
    const plan = await plans.findCurrent();
    if (!plan) return err(new PortfolioPlanNotFoundError());
    const tranche = plan.tranche(trancheNumber);
    if (!tranche) return err(new TrancheNotFoundError(trancheNumber));
    const today = clock.today();
    const calendar = await loadPlanCalendar(holidays, plan.settings, today);
    const trancheDate = calendar.nextBusinessDayOnOrAfter(tranche.baseDate);
    return rankings.rankingOnOrBefore(earlierOf(today, trancheDate));
  }
}
