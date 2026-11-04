import { DomainError } from '@mf/shared-kernel';

/** SNP-13, WEB-15: o snapshot pedido não existe, ou nenhum foi calculado ainda. */
export class RankingSnapshotNotFoundError extends DomainError {
  constructor(snapshotId: string | undefined) {
    super(
      'RANKING_SNAPSHOT_NOT_FOUND',
      snapshotId === undefined
        ? 'Nenhum ranking calculado ainda. Use "Calcular ranking" para criar o primeiro.'
        : `O ranking ${snapshotId} não existe. Escolha outro na lista de rankings.`,
      { snapshotId },
    );
  }
}
