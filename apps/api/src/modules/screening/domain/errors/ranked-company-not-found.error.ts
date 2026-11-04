import { DomainError } from '@mf/shared-kernel';

/** DET-08: o ticker não está no snapshot pedido. */
export class RankedCompanyNotFoundError extends DomainError {
  constructor(ticker: string, snapshotId: string) {
    super(
      'RANKED_COMPANY_NOT_FOUND',
      `A empresa ${ticker} está fora deste ranking. Volte ao ranking e escolha uma empresa da lista.`,
      { ticker, snapshotId },
    );
  }
}
