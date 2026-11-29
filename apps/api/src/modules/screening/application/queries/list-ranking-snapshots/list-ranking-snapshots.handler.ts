import type { RankingSnapshotReader } from '../../ports/ranking-snapshot-reader.port.js';
import type { RankingSnapshotSummaryReadModel } from '../../read-models/ranking-snapshot.read-model.js';

function byCreatedAtDescending(
  left: RankingSnapshotSummaryReadModel,
  right: RankingSnapshotSummaryReadModel,
): number {
  return Date.parse(right.createdAt) - Date.parse(left.createdAt);
}

/** SNP-12. */
export class ListRankingSnapshotsHandler {
  constructor(private readonly reader: RankingSnapshotReader) {}

  async execute(): Promise<readonly RankingSnapshotSummaryReadModel[]> {
    return [...(await this.reader.list())].sort(byCreatedAtDescending);
  }
}
