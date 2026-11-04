import { err, ok, type Result } from '@mf/shared-kernel';

import { RankingSnapshotNotFoundError } from '../../../domain/errors/ranking-snapshot-not-found.error.js';
import type { RankingSnapshotReader } from '../../ports/ranking-snapshot-reader.port.js';
import type { RankingSnapshotReadModel } from '../../read-models/ranking-snapshot.read-model.js';
import type { GetRankingSnapshotQuery } from './get-ranking-snapshot.query.js';

/** WEB-01, SNP-13: o snapshot pedido ou o mais recente. */
export class GetRankingSnapshotHandler {
  constructor(private readonly reader: RankingSnapshotReader) {}

  async execute(
    query: GetRankingSnapshotQuery,
  ): Promise<Result<RankingSnapshotReadModel, RankingSnapshotNotFoundError>> {
    const snapshot =
      query.snapshotId === undefined
        ? await this.reader.findLatest()
        : await this.reader.findById(query.snapshotId);
    if (!snapshot) return err(new RankingSnapshotNotFoundError(query.snapshotId));
    return ok(snapshot);
  }
}
