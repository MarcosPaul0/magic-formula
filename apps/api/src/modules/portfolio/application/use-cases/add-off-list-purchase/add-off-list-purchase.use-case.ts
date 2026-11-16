import {
  type Clock,
  type DomainEventPublisher,
  err,
  ok,
  type Result,
  type UnitOfWork,
} from '@mf/shared-kernel';

import { PortfolioPlanNotFoundError } from '../../../domain/errors/portfolio-plan-not-found.error.js';
import type { AddOffListPurchaseError } from '../../../domain/model/portfolio-plan.aggregate.js';
import type { PortfolioPlanRepository } from '../../../domain/repositories/portfolio-plan.repository.js';
import type { HolidayCalendarProvider } from '../../ports/holiday-calendar-provider.port.js';
import type { IdGenerator } from '../../ports/id-generator.port.js';
import type { RankingProvider } from '../../ports/ranking-provider.port.js';
import {
  type PositionReadModel,
  toPositionReadModel,
} from '../../read-models/position.read-model.js';
import { loadPlanCalendar } from '../../services/plan-calendar.service.js';
import {
  loadTrancheRanking,
  type TrancheRankingError,
} from '../../services/tranche-ranking.service.js';
import type { AddOffListPurchaseCommand } from './add-off-list-purchase.command.js';

export interface AddOffListPurchaseDependencies {
  readonly plans: PortfolioPlanRepository;
  readonly holidays: HolidayCalendarProvider;
  readonly rankings: RankingProvider;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  readonly unitOfWork: UnitOfWork;
  readonly events: DomainEventPublisher;
}

/** RF-CAR-07: compra fora da recomendação, com desvio registrado (DEV-04, DEV-05). */
export class AddOffListPurchaseUseCase {
  constructor(private readonly dependencies: AddOffListPurchaseDependencies) {}

  async execute(
    command: AddOffListPurchaseCommand,
  ): Promise<
    Result<
      PositionReadModel,
      PortfolioPlanNotFoundError | TrancheRankingError | AddOffListPurchaseError
    >
  > {
    const { plans, holidays, rankings, ids, clock, unitOfWork, events } = this.dependencies;
    const added = await unitOfWork.run(async () => {
      const plan = await plans.findCurrent();
      if (!plan) return err(new PortfolioPlanNotFoundError());
      const ranking = await loadTrancheRanking(rankings, plan, command.trancheNumber);
      if (!ranking.ok) return ranking;
      const today = clock.today();
      const { trancheNumber, ticker, ...purchase } = command;
      const position = plan.addOffListPurchase({
        trancheNumber,
        ticker,
        positionId: ids.next(),
        purchase,
        calendar: await loadPlanCalendar(holidays, plan.settings, today),
        today,
        deviationId: ids.next(),
        ranking: ranking.value,
        now: clock.now(),
      });
      if (!position.ok) return position;
      await plans.save(plan);
      return ok({ plan, position: position.value });
    });
    if (!added.ok) return added;
    // BUY-10, DEV-07: só depois do commit.
    await events.publishAll(added.value.plan.pullEvents());
    return ok(toPositionReadModel(added.value.position));
  }
}
