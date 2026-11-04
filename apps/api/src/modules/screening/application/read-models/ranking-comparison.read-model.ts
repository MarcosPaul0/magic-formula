import type {
  ComparedCompany,
  OnlyInSnapshot,
  PositionChange,
  RankingComparison,
} from '../../domain/services/ranking-snapshot.comparator.js';
import type { RankingSnapshotSummaryReadModel } from './ranking-snapshot.read-model.js';

/** CMP-04: as empresas de um só lado, com a data-base desse lado em `AAAA-MM-DD`. */
export interface OnlyInSnapshotReadModel {
  readonly asOf: string;
  readonly companies: readonly ComparedCompany[];
}

/** RF-RNK-03 CA2, calculada na API (CMP-07). */
export interface RankingComparisonReadModel {
  readonly from: RankingSnapshotSummaryReadModel;
  readonly to: RankingSnapshotSummaryReadModel;
  readonly enteredTopRanked: readonly ComparedCompany[];
  readonly leftTopRanked: readonly ComparedCompany[];
  readonly movers: readonly PositionChange[];
  readonly onlyInFrom: OnlyInSnapshotReadModel;
  readonly onlyInTo: OnlyInSnapshotReadModel;
}

function onlyInOf(side: OnlyInSnapshot): OnlyInSnapshotReadModel {
  return { asOf: side.asOf.toString(), companies: side.companies };
}

export function toRankingComparisonReadModel(
  sides: {
    readonly from: RankingSnapshotSummaryReadModel;
    readonly to: RankingSnapshotSummaryReadModel;
  },
  comparison: RankingComparison,
): RankingComparisonReadModel {
  return {
    ...sides,
    enteredTopRanked: comparison.enteredTopRanked,
    leftTopRanked: comparison.leftTopRanked,
    movers: comparison.movers,
    onlyInFrom: onlyInOf(comparison.onlyInFrom),
    onlyInTo: onlyInOf(comparison.onlyInTo),
  };
}
