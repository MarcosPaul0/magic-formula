import type { LocalDate } from '@mf/shared-kernel';

import type { RankingSnapshot } from '../../src/modules/screening/domain/model/ranking-snapshot.aggregate.js';
import type { RankingSnapshotRepository } from '../../src/modules/screening/domain/repositories/ranking-snapshot.repository.js';

export class InMemoryRankingSnapshotRepository implements RankingSnapshotRepository {
  readonly snapshots: RankingSnapshot[] = [];

  save(snapshot: RankingSnapshot): Promise<void> {
    this.snapshots.push(snapshot);
    return Promise.resolve();
  }

  findByAsOfAndContentHash(
    asOf: LocalDate,
    contentHash: string,
  ): Promise<RankingSnapshot | undefined> {
    return Promise.resolve(
      this.snapshots.find(
        (snapshot) => snapshot.asOf.equals(asOf) && snapshot.contentHash === contentHash,
      ),
    );
  }
}
