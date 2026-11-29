import type { LocalDate } from '@mf/shared-kernel';

import type { RankingSnapshot } from '../model/ranking-snapshot.aggregate.js';

/** RF-RNK-03: só grava e encontra; não há operação que altere ou apague (SNP-07). */
export interface RankingSnapshotRepository {
  /**
   * SNP-05: devolve o snapshot guardado. Quando outro cálculo já gravou a mesma data-base e o
   * mesmo hash (corrida entre a busca e a gravação), devolve esse e não grava nada.
   */
  save(snapshot: RankingSnapshot): Promise<RankingSnapshot>;
  /** SNP-05: o snapshot de mesmo conteúdo para a data-base, se já existe. */
  findByAsOfAndContentHash(
    asOf: LocalDate,
    contentHash: string,
  ): Promise<RankingSnapshot | undefined>;
}
