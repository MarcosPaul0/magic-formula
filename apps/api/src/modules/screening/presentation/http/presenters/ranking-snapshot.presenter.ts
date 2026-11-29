import type {
  CompanyCalculationDto,
  RankedCompanyDto,
  RankingSnapshotDto,
  RankingSnapshotSummaryDto,
} from '@mf/contracts';

import type {
  CompanyCalculationReadModel,
  RankedCompanyReadModel,
  RankingSnapshotReadModel,
  RankingSnapshotSummaryReadModel,
} from '../../../application/read-models/ranking-snapshot.read-model.js';
import { toScreeningParametersResponse } from './screening-parameters.presenter.js';

/** SNP-12. */
export function toRankingSnapshotSummaryDto(
  summary: RankingSnapshotSummaryReadModel,
): RankingSnapshotSummaryDto {
  return {
    id: summary.id,
    asOf: summary.asOf,
    createdAt: summary.createdAt,
    algorithmVersion: summary.algorithmVersion,
    universeSize: summary.universeSize,
  };
}

/** SNP-02: o que não existe viaja como `null`, e os decimais continuam em string. */
function toRankedCompanyDto(company: RankedCompanyReadModel): RankedCompanyDto {
  const { memory } = company;
  return {
    ...company,
    sector: company.sector ?? null,
    markers: [...company.markers],
    memory: {
      accounts: memory.accounts.map((account) => ({
        ...account,
        document: { ...account.document },
      })),
      prices: memory.prices.map((price) => ({ ...price, tradeDate: price.tradeDate ?? null })),
      ebitTerms: memory.ebitTerms.map((term) => ({ ...term, document: { ...term.document } })),
      steps: memory.steps.map((step) => ({ ...step })),
      positions: { ...memory.positions },
    },
  };
}

/** RF-RNK-03. */
export function toRankingSnapshotDto(snapshot: RankingSnapshotReadModel): RankingSnapshotDto {
  return {
    ...toRankingSnapshotSummaryDto(snapshot),
    contentHash: snapshot.contentHash,
    parameters: toScreeningParametersResponse(snapshot.parameters),
    companies: snapshot.companies.map(toRankedCompanyDto),
  };
}

/** DET-05. */
export function toCompanyCalculationDto(
  calculation: CompanyCalculationReadModel,
): CompanyCalculationDto {
  return {
    snapshot: toRankingSnapshotSummaryDto(calculation.snapshot),
    company: toRankedCompanyDto(calculation.company),
  };
}
