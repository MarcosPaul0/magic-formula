import { DomainError } from '@mf/shared-kernel';

export class TrancheNotFoundError extends DomainError {
  constructor(trancheNumber: number) {
    super('PORTFOLIO_TRANCHE_NOT_FOUND', `O lote ${String(trancheNumber)} não existe neste plano`, {
      trancheNumber,
    });
  }
}
