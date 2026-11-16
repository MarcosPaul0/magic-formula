import { type Clock, err, ok, type Result, type UnitOfWork } from '@mf/shared-kernel';

import type { AcknowledgementRequiredError } from '../../../domain/errors/acknowledgement-required.error.js';
import { PortfolioPlanExistsConflictError } from '../../../domain/errors/portfolio-plan-exists-conflict.error.js';
import { PortfolioPlan } from '../../../domain/model/portfolio-plan.aggregate.js';
import type { PortfolioPlanRepository } from '../../../domain/repositories/portfolio-plan.repository.js';
import {
  PlanSettings,
  type PlanSettingsError,
} from '../../../domain/value-objects/plan-settings.vo.js';
import type { IdGenerator } from '../../ports/id-generator.port.js';
import type { CreatePortfolioPlanCommand } from './create-portfolio-plan.command.js';

export interface CreatePortfolioPlanDependencies {
  readonly plans: PortfolioPlanRepository;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  readonly unitOfWork: UnitOfWork;
}

export interface CreatedPortfolioPlan {
  readonly planId: string;
}

export type CreatePortfolioPlanError =
  PlanSettingsError | AcknowledgementRequiredError | PortfolioPlanExistsConflictError;

/** RF-CAR-01, RF-EDU-02: cria o plano com o termo de ciência aceito. */
export class CreatePortfolioPlanUseCase {
  constructor(private readonly dependencies: CreatePortfolioPlanDependencies) {}

  async execute(
    command: CreatePortfolioPlanCommand,
  ): Promise<Result<CreatedPortfolioPlan, CreatePortfolioPlanError>> {
    const { plans, ids, clock, unitOfWork } = this.dependencies;
    const today = clock.today();
    const settings = PlanSettings.create(
      { ...command, startDate: command.startDate ?? today },
      today,
    );
    if (!settings.ok) return settings;
    return unitOfWork.run(async () => {
      // PLN-11: checado dentro da transação.
      if (await plans.findCurrent()) return err(new PortfolioPlanExistsConflictError());
      const plan = PortfolioPlan.create({
        id: ids.next(),
        settings: settings.value,
        isAcknowledged: command.isAcknowledged,
        now: clock.now(),
      });
      if (!plan.ok) return plan;
      await plans.save(plan.value);
      return ok({ planId: plan.value.id });
    });
  }
}
