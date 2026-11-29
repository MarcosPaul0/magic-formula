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
import type { ConfirmTrancheAsSuggestedCommand } from './confirm-tranche-as-suggested.command.js';

export interface ConfirmTrancheAsSuggestedDependencies {
  readonly plans: PortfolioPlanRepository;
  readonly holidays: HolidayCalendarProvider;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  readonly unitOfWork: UnitOfWork;
  readonly events: DomainEventPublisher;
}

/** BUY-03: "Confirmar lote com os valores sugeridos". */
export class ConfirmTrancheAsSuggestedUseCase {
  constructor(private readonly dependencies: ConfirmTrancheAsSuggestedDependencies) {}

  async execute(
    command: ConfirmTrancheAsSuggestedCommand,
  ): Promise<
    Result<readonly PositionReadModel[], PortfolioPlanNotFoundError | ConfirmPurchaseError>
  > {
    const { plans, holidays, ids, clock, unitOfWork, events } = this.dependencies;
    const confirmed = await unitOfWork.run(async () => {
      const plan = await plans.findCurrent();
      if (!plan) return err(new PortfolioPlanNotFoundError());
      const today = clock.today();
      const positions = plan.confirmTrancheAsSuggested({
        trancheNumber: command.trancheNumber,
        newPositionId: () => ids.next(),
        calendar: await loadPlanCalendar(holidays, plan.settings, today),
        today,
      });
      if (!positions.ok) return positions;
      await plans.save(plan);
      return ok({ plan, positions: positions.value });
    });
    if (!confirmed.ok) return confirmed;
    // BUY-10: só depois do commit.
    await events.publishAll(confirmed.value.plan.pullEvents());
    return ok(confirmed.value.positions.map(toPositionReadModel));
  }
}
