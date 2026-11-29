import type { LocalDate } from '@mf/shared-kernel';

import type { RankingSnapshot } from '../../src/modules/screening/domain/model/ranking-snapshot.aggregate.js';
import type { RankingSnapshotRepository } from '../../src/modules/screening/domain/repositories/ranking-snapshot.repository.js';

export class InMemoryRankingSnapshotRepository implements RankingSnapshotRepository {
  readonly snapshots: RankingSnapshot[] = [];
  /** Simula o cálculo concorrente: a busca não vê o que a outra transação já gravou. */
  isLookupBlind = false;

  save(snapshot: RankingSnapshot): Promise<RankingSnapshot> {
    const existing = this.find(snapshot.asOf, snapshot.contentHash);
    if (existing) return Promise.resolve(existing);
    this.snapshots.push(snapshot);
    return Promise.resolve(snapshot);
  }

  findByAsOfAndContentHash(
    asOf: LocalDate,
    contentHash: string,
  ): Promise<RankingSnapshot | undefined> {
    return Promise.resolve(this.isLookupBlind ? undefined : this.find(asOf, contentHash));
  }

  private find(asOf: LocalDate, contentHash: string): RankingSnapshot | undefined {
    return this.snapshots.find(
      (snapshot) => snapshot.asOf.equals(asOf) && snapshot.contentHash === contentHash,
    );
  }
}
