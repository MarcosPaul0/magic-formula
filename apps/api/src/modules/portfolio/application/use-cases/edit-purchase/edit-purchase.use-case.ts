import { type Clock, err, ok, type Result, type UnitOfWork } from '@mf/shared-kernel';

import type { InvalidPurchaseError } from '../../../domain/errors/invalid-purchase.error.js';
import { PortfolioPlanNotFoundError } from '../../../domain/errors/portfolio-plan-not-found.error.js';
import type { PositionNotFoundError } from '../../../domain/errors/position-not-found.error.js';
import type { PortfolioPlanRepository } from '../../../domain/repositories/portfolio-plan.repository.js';
import type { HolidayCalendarProvider } from '../../ports/holiday-calendar-provider.port.js';
import {
  type PositionReadModel,
  toPositionReadModel,
} from '../../read-models/position.read-model.js';
import { loadPlanCalendar } from '../../services/plan-calendar.service.js';
import type { EditPurchaseCommand } from './edit-purchase.command.js';

export interface EditPurchaseDependencies {
  readonly plans: PortfolioPlanRepository;
  readonly holidays: HolidayCalendarProvider;
  readonly clock: Clock;
  readonly unitOfWork: UnitOfWork;
}

export type EditPurchaseError =
  PortfolioPlanNotFoundError | PositionNotFoundError | InvalidPurchaseError;

/** BUY-04: guarda os novos valores e recalcula a data de venda prevista. */
export class EditPurchaseUseCase {
  constructor(private readonly dependencies: EditPurchaseDependencies) {}

  execute(command: EditPurchaseCommand): Promise<Result<PositionReadModel, EditPurchaseError>> {
    const { plans, holidays, clock, unitOfWork } = this.dependencies;
    return unitOfWork.run(async () => {
      const plan = await plans.findCurrent();
      if (!plan) return err(new PortfolioPlanNotFoundError());
      const today = clock.today();
      const { positionId, ...purchase } = command;
      const position = plan.editPurchase({
        positionId,
        purchase,
        calendar: await loadPlanCalendar(holidays, plan.settings, today),
        today,
      });
      if (!position.ok) return position;
      await plans.save(plan);
      return ok(toPositionReadModel(position.value));
    });
  }
}
