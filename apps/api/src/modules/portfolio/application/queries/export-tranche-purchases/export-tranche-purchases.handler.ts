import { err, ok, type Result } from '@mf/shared-kernel';

import { PortfolioPlanNotFoundError } from '../../../domain/errors/portfolio-plan-not-found.error.js';
import { RecommendationNotFoundError } from '../../../domain/errors/recommendation-not-found.error.js';
import { TrancheNotFoundError } from '../../../domain/errors/tranche-not-found.error.js';
import type { Tranche } from '../../../domain/model/tranche.entity.js';
import type { PortfolioPlanRepository } from '../../../domain/repositories/portfolio-plan.repository.js';
import type { TrancheRecommendation } from '../../../domain/value-objects/tranche-recommendation.vo.js';
import type {
  ExportedFile,
  TranchePurchasesExporter,
} from '../../ports/tranche-purchases-exporter.port.js';
import type { TranchePurchasesReadModel } from '../../read-models/tranche-purchases.read-model.js';
import type {
  ExportTranchePurchasesQuery,
  TranchePurchasesFormat,
} from './export-tranche-purchases.query.js';

export type TranchePurchasesExporters = Readonly<
  Record<TranchePurchasesFormat, TranchePurchasesExporter>
>;

export type ExportTranchePurchasesError =
  PortfolioPlanNotFoundError | TrancheNotFoundError | RecommendationNotFoundError;

/** EXP-01, EXP-03: uma linha por ação da recomendação, com o pregão do snapshot. */
function purchasesReadModel(
  tranche: Tranche,
  recommendation: TrancheRecommendation,
): TranchePurchasesReadModel {
  return {
    trancheNumber: tranche.number,
    trancheDate: recommendation.adjustedDate.toString(),
    referenceSessionDate: recommendation.rankingAsOf.toString(),
    capital: tranche.capital.toString(),
    total: recommendation.total.toString(),
    leftover: recommendation.leftover(tranche.capital).toString(),
    items: recommendation.items.map((item) => ({
      ticker: item.ticker,
      quantity: item.suggestedQuantity,
      referencePrice: item.referencePrice.toString(),
      priceDate: item.priceDate.toString(),
      value: item.suggestedValue.toString(),
    })),
  };
}

/** RF-EXP-02: a lista de compras do lote recomendado; sem recomendação, 404 (EXP-04). */
export class ExportTranchePurchasesHandler {
  constructor(
    private readonly plans: PortfolioPlanRepository,
    private readonly exporters: TranchePurchasesExporters,
  ) {}

  async execute(
    query: ExportTranchePurchasesQuery,
  ): Promise<Result<ExportedFile, ExportTranchePurchasesError>> {
    const plan = await this.plans.findCurrent();
    if (!plan) return err(new PortfolioPlanNotFoundError());
    const tranche = plan.tranche(query.trancheNumber);
    if (!tranche) return err(new TrancheNotFoundError(query.trancheNumber));
    const { recommendation } = tranche;
    if (!recommendation) return err(RecommendationNotFoundError.forTranche(tranche.number));
    const purchases = purchasesReadModel(tranche, recommendation);
    return ok(await this.exporters[query.format].export(purchases));
  }
}
