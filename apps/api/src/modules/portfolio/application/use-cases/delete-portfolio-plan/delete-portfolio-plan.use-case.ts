import { err, ok, type Result, type UnitOfWork } from '@mf/shared-kernel';

import { PortfolioPlanHasPurchasesConflictError } from '../../../domain/errors/portfolio-plan-has-purchases-conflict.error.js';
import { PortfolioPlanNotFoundError } from '../../../domain/errors/portfolio-plan-not-found.error.js';
import type { PortfolioPlanRepository } from '../../../domain/repositories/portfolio-plan.repository.js';

export interface DeletePortfolioPlanDependencies {
  readonly plans: PortfolioPlanRepository;
  readonly unitOfWork: UnitOfWork;
}

/** PLN-12, PLN-13: o plano só é excluído antes da primeira compra confirmada. */
export class DeletePortfolioPlanUseCase {
  constructor(private readonly dependencies: DeletePortfolioPlanDependencies) {}

  execute(): Promise<
    Result<void, PortfolioPlanNotFoundError | PortfolioPlanHasPurchasesConflictError>
  > {
    const { plans, unitOfWork } = this.dependencies;
    return unitOfWork.run(async () => {
      const plan = await plans.findCurrent();
      if (!plan) return err(new PortfolioPlanNotFoundError());
      if (!plan.canBeDeleted) return err(new PortfolioPlanHasPurchasesConflictError());
      await plans.delete(plan.id);
      return ok(undefined);
    });
  }
}
