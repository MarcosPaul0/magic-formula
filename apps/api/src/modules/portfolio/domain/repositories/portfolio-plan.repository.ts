import type { PortfolioPlan } from '../model/portfolio-plan.aggregate.js';

/** RF-CAR-01: a E4a tem um plano só (RF-CAR-08 é E5). */
export interface PortfolioPlanRepository {
  findCurrent(): Promise<PortfolioPlan | undefined>;
  /** Grava o plano com lotes, recomendações, posições e desvios. */
  save(plan: PortfolioPlan): Promise<void>;
  /** PLN-12: apaga o plano e tudo o que pende dele. */
  delete(planId: string): Promise<void>;
}
