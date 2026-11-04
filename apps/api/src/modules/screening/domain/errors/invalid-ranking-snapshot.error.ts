import { DomainError } from '@mf/shared-kernel';

/** RF-RNK-03: o snapshot só nasce com posições 1..n contíguas e um ticker por linha. */
export class InvalidRankingSnapshotError extends DomainError {
  constructor(reason: string) {
    super(
      'RANKING_SNAPSHOT_INVALID',
      `Snapshot de ranking inválido: ${reason}. Recalcule o ranking.`,
      { reason },
    );
  }
}
