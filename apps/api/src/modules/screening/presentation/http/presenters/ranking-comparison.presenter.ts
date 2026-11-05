import type { ComparedCompanyDto, RankingComparisonDto } from '@mf/contracts';

import type { RankingComparisonReadModel } from '../../../application/read-models/ranking-comparison.read-model.js';
import { toRankingSnapshotSummaryDto } from './ranking-snapshot.presenter.js';

type ComparedCompany = RankingComparisonReadModel['enteredTopRanked'][number];

/** CMP-04: a posição do lado em que a empresa não está viaja como `null`. */
function toComparedCompanyDto(company: ComparedCompany): ComparedCompanyDto {
  return {
    ...company,
    fromPosition: company.fromPosition ?? null,
    toPosition: company.toPosition ?? null,
  };
}

/** CMP-07: a comparação já vem calculada pela API; o presenter só muda a forma. */
export function toRankingComparisonDto(
  comparison: RankingComparisonReadModel,
): RankingComparisonDto {
  return {
    from: toRankingSnapshotSummaryDto(comparison.from),
    to: toRankingSnapshotSummaryDto(comparison.to),
    enteredTopRanked: comparison.enteredTopRanked.map(toComparedCompanyDto),
    leftTopRanked: comparison.leftTopRanked.map(toComparedCompanyDto),
    movers: comparison.movers.map((mover) => ({ ...mover })),
    onlyInFrom: {
      asOf: comparison.onlyInFrom.asOf,
      companies: comparison.onlyInFrom.companies.map(toComparedCompanyDto),
    },
    onlyInTo: {
      asOf: comparison.onlyInTo.asOf,
      companies: comparison.onlyInTo.companies.map(toComparedCompanyDto),
    },
  };
}
