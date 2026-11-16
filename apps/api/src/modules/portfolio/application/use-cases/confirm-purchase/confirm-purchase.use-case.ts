import {
  type Clock,
  type DomainEventPublisher,
  err,
  ok,
  type Result,
  type UnitOfWork,
} from '@mf/shared-kernel';

import { PortfolioPlanNotFoundError } from '../../../domain/errors/portfolio-plan-not-found.error.js';
import type { ConfirmPurchaseError } from '../../../domain/model/portfolio-plan.aggregate.js';
import type { PortfolioPlanRepository } from '../../../domain/repositories/portfolio-plan.repository.js';
import type { HolidayCalendarProvider } from '../../ports/holiday-calendar-provider.port.js';
import type { IdGenerator } from '../../ports/id-generator.port.js';
import {
  type PositionReadModel,
  toPositionReadModel,
} from '../../read-models/position.read-model.js';
import { loadPlanCalendar } from '../../services/plan-calendar.service.js';
import type { ConfirmPurchaseCommand } from './confirm-purchase.command.js';

export interface ConfirmPurchaseDependencies {
  readonly plans: PortfolioPlanRepository;
  readonly holidays: HolidayCalendarProvider;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  readonly unitOfWork: UnitOfWork;
  readonly events: DomainEventPublisher;
}

/** RF-CAR-04: confirma a compra de uma ação aberta da recomendação (BUY-01, BUY-02, BUY-08). */
export class ConfirmPurchaseUseCase {
  constructor(private readonly dependencies: ConfirmPurchaseDependencies) {}

  async execute(
    command: ConfirmPurchaseCommand,
  ): Promise<Result<PositionReadModel, PortfolioPlanNotFoundError | ConfirmPurchaseError>> {
    const { plans, holidays, ids, clock, unitOfWork, events } = this.dependencies;
    const confirmed = await unitOfWork.run(async () => {
      const plan = await plans.findCurrent();
      if (!plan) return err(new PortfolioPlanNotFoundError());
      const today = clock.today();
      const { trancheNumber, ticker, ...purchase } = command;
      const position = plan.confirmPurchase({
        trancheNumber,
        ticker,
        positionId: ids.next(),
        purchase,
        calendar: await loadPlanCalendar(holidays, plan.settings, today),
        today,
      });
      if (!position.ok) return position;
      await plans.save(plan);
      return ok({ plan, position: position.value });
    });
    if (!confirmed.ok) return confirmed;
    // BUY-10: só depois do commit.
    await events.publishAll(confirmed.value.plan.pullEvents());
    return ok(toPositionReadModel(confirmed.value.position));
  }
}
