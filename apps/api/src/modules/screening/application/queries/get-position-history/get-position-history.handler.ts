import type { RankingSnapshotReader } from '../../ports/ranking-snapshot-reader.port.js';
import type { PositionHistoryEntryReadModel } from '../../read-models/ranking-snapshot.read-model.js';
import type { GetPositionHistoryQuery } from './get-position-history.query.js';

/** HIS-03: data-base decrescente e, na mesma data-base, criação decrescente. */
function byAsOfThenCreatedAtDescending(
  left: PositionHistoryEntryReadModel,
  right: PositionHistoryEntryReadModel,
): number {
  if (left.asOf !== right.asOf) return left.asOf < right.asOf ? 1 : -1;
  return Date.parse(right.createdAt) - Date.parse(left.createdAt);
}

/** RF-RNK-04: a posição de uma empresa em cada snapshot guardado. */
export class GetPositionHistoryHandler {
  constructor(private readonly reader: RankingSnapshotReader) {}

  async execute(query: GetPositionHistoryQuery): Promise<readonly PositionHistoryEntryReadModel[]> {
    const entries = await this.reader.positionHistory(query.ticker);
    return [...entries].sort(byAsOfThenCreatedAtDescending);
  }
}
