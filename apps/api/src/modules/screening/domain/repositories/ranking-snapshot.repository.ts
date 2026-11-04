import type { LocalDate } from '@mf/shared-kernel';

import type { RankingSnapshot } from '../model/ranking-snapshot.aggregate.js';

/** RF-RNK-03: só grava e encontra; não há operação que altere ou apague (SNP-07). */
export interface RankingSnapshotRepository {
  save(snapshot: RankingSnapshot): Promise<void>;
  /** SNP-05: o snapshot de mesmo conteúdo para a data-base, se já existe. */
  findByAsOfAndContentHash(
    asOf: LocalDate,
    contentHash: string,
  ): Promise<RankingSnapshot | undefined>;
}
