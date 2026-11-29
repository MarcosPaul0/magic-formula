import { PortfolioPlan } from '../../src/modules/portfolio/domain/model/portfolio-plan.aggregate.js';
import type { PortfolioPlanRepository } from '../../src/modules/portfolio/domain/repositories/portfolio-plan.repository.js';

/** Cópia sem eventos pendentes: um caso de uso que esquece `save` não muda o que está guardado. */
function copyOf(plan: PortfolioPlan): PortfolioPlan {
  return PortfolioPlan.restore({
    id: plan.id,
    settings: plan.settings,
    acknowledgedAt: plan.acknowledgedAt,
    createdAt: plan.createdAt,
    tranches: plan.tranches,
    positions: plan.activePositions,
    deviations: plan.deviations,
  });
}

export class InMemoryPortfolioPlanRepository implements PortfolioPlanRepository {
  private stored: PortfolioPlan | undefined;

  constructor(plan?: PortfolioPlan) {
    this.stored = plan && copyOf(plan);
  }

  findCurrent(): Promise<PortfolioPlan | undefined> {
    return Promise.resolve(this.stored && copyOf(this.stored));
  }

  save(plan: PortfolioPlan): Promise<void> {
    this.stored = copyOf(plan);
    return Promise.resolve();
  }

  delete(planId: string): Promise<void> {
    if (this.stored?.id === planId) this.stored = undefined;
    return Promise.resolve();
  }
}
