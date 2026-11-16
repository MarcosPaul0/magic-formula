import {
  type Clock,
  type DomainEventPublisher,
  err,
  ok,
  type Result,
  type UnitOfWork,
} from '@mf/shared-kernel';

import { PortfolioPlanNotFoundError } from '../../../domain/errors/portfolio-plan-not-found.error.js';
import type { PortfolioPlanRepository } from '../../../domain/repositories/portfolio-plan.repository.js';
import type { IdGenerator } from '../../ports/id-generator.port.js';
import type { RankingProvider } from '../../ports/ranking-provider.port.js';
import {
  type RecommendationItemReadModel,
  toRecommendationItemReadModel,
} from '../../read-models/recommendation-item.read-model.js';
import {
  loadTrancheRanking,
  type TrancheRankingError,
} from '../../services/tranche-ranking.service.js';
import type { MarkNotBoughtCommand } from './mark-not-bought.command.js';

export interface MarkNotBoughtDependencies {
  readonly plans: PortfolioPlanRepository;
  readonly rankings: RankingProvider;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  readonly unitOfWork: UnitOfWork;
  readonly events: DomainEventPublisher;
}

export interface NotBoughtResult {
  /** DEV-02: próxima do ranking do lote, ou indefinida quando não há outra apta. */
  readonly substitute: RecommendationItemReadModel | undefined;
}

/** RF-CAR-07: "Não comprei" registra o desvio e oferece uma substituta (DEV-01, DEV-02). */
export class MarkNotBoughtUseCase {
  constructor(private readonly dependencies: MarkNotBoughtDependencies) {}

  async execute(
    command: MarkNotBoughtCommand,
  ): Promise<Result<NotBoughtResult, PortfolioPlanNotFoundError | TrancheRankingError>> {
    const { plans, rankings, ids, clock, unitOfWork, events } = this.dependencies;
    const marked = await unitOfWork.run(async () => {
      const plan = await plans.findCurrent();
      if (!plan) return err(new PortfolioPlanNotFoundError());
      const ranking = await loadTrancheRanking(rankings, plan, command.trancheNumber);
      if (!ranking.ok) return ranking;
      const substitute = plan.markNotBought({
        ...command,
        deviationId: ids.next(),
        ranking: ranking.value,
        now: clock.now(),
      });
      if (!substitute.ok) return substitute;
      await plans.save(plan);
      return ok({ plan, substitute: substitute.value });
    });
    if (!marked.ok) return marked;
    // DEV-07: só depois do commit.
    await events.publishAll(marked.value.plan.pullEvents());
    const { substitute } = marked.value;
    return ok({ substitute: substitute && toRecommendationItemReadModel(substitute) });
  }
}
