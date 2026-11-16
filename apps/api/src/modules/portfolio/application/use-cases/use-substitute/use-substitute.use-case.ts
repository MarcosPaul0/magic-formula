import { err, ok, type Result, type UnitOfWork } from '@mf/shared-kernel';

import { PortfolioPlanNotFoundError } from '../../../domain/errors/portfolio-plan-not-found.error.js';
import type { PortfolioPlanRepository } from '../../../domain/repositories/portfolio-plan.repository.js';
import type { RankingProvider } from '../../ports/ranking-provider.port.js';
import {
  type RecommendationItemReadModel,
  toRecommendationItemReadModel,
} from '../../read-models/recommendation-item.read-model.js';
import {
  loadTrancheRanking,
  type TrancheRankingError,
} from '../../services/tranche-ranking.service.js';
import type { UseSubstituteCommand } from './use-substitute.command.js';

export interface UseSubstituteDependencies {
  readonly plans: PortfolioPlanRepository;
  readonly rankings: RankingProvider;
  readonly unitOfWork: UnitOfWork;
}

/** DEV-03: acrescenta a substituta à recomendação do lote, aberta para confirmação. */
export class UseSubstituteUseCase {
  constructor(private readonly dependencies: UseSubstituteDependencies) {}

  execute(
    command: UseSubstituteCommand,
  ): Promise<
    Result<RecommendationItemReadModel, PortfolioPlanNotFoundError | TrancheRankingError>
  > {
    const { plans, rankings, unitOfWork } = this.dependencies;
    return unitOfWork.run(async () => {
      const plan = await plans.findCurrent();
      if (!plan) return err(new PortfolioPlanNotFoundError());
      const ranking = await loadTrancheRanking(rankings, plan, command.trancheNumber);
      if (!ranking.ok) return ranking;
      const substitute = plan.useSubstitute({ ...command, ranking: ranking.value });
      if (!substitute.ok) return substitute;
      await plans.save(plan);
      return ok(toRecommendationItemReadModel(substitute.value));
    });
  }
}
