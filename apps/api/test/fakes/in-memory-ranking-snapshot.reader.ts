import type { RankingSnapshotReader } from '../../src/modules/screening/application/ports/ranking-snapshot-reader.port.js';
import {
  type CompanyCalculationReadModel,
  type PositionHistoryEntryReadModel,
  type RankingSnapshotReadModel,
  type RankingSnapshotSummaryReadModel,
  toRankedCompanyReadModel,
  toRankingSnapshotReadModel,
  toRankingSnapshotSummaryReadModel,
} from '../../src/modules/screening/application/read-models/ranking-snapshot.read-model.js';
import type { RankingSnapshot } from '../../src/modules/screening/domain/model/ranking-snapshot.aggregate.js';

/** Lê os agregados em memória na ordem em que foram dados: quem ordena é o handler. */
export class InMemoryRankingSnapshotReader implements RankingSnapshotReader {
  constructor(public snapshots: readonly RankingSnapshot[] = []) {}

  list(): Promise<readonly RankingSnapshotSummaryReadModel[]> {
    return Promise.resolve(this.snapshots.map(toRankingSnapshotSummaryReadModel));
  }

  findById(snapshotId: string): Promise<RankingSnapshotReadModel | undefined> {
    const snapshot = this.snapshots.find(({ id }) => id === snapshotId);
    return Promise.resolve(snapshot && toRankingSnapshotReadModel(snapshot));
  }

  findLatest(): Promise<RankingSnapshotReadModel | undefined> {
    const latest = [...this.snapshots].sort(
      (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
    )[0];
    return Promise.resolve(latest && toRankingSnapshotReadModel(latest));
  }

  findCompany(
    snapshotId: string,
    ticker: string,
  ): Promise<CompanyCalculationReadModel | undefined> {
    const snapshot = this.snapshots.find(({ id }) => id === snapshotId);
    const company = snapshot?.companies.find((row) => row.ticker === ticker);
    if (!snapshot || !company) return Promise.resolve(undefined);
    return Promise.resolve({
      snapshot: toRankingSnapshotSummaryReadModel(snapshot),
      company: toRankedCompanyReadModel(company),
    });
  }

  positionHistory(ticker: string): Promise<readonly PositionHistoryEntryReadModel[]> {
    return Promise.resolve(
      this.snapshots.map((snapshot) => {
        const company = snapshot.companies.find((row) => row.ticker === ticker);
        return {
          snapshotId: snapshot.id,
          asOf: snapshot.asOf.toString(),
          createdAt: snapshot.createdAt.toISOString(),
          isRanked: company !== undefined,
          finalPosition: company?.finalPosition,
          decile: company?.positions.decile,
          isTopRanked: company?.isTopRanked ?? false,
        };
      }),
    );
  }
}
