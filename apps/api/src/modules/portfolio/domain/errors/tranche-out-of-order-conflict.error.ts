import { DomainError } from '@mf/shared-kernel';

/** REC-11: só o próximo lote pendente recebe recomendação (livro p. 104, Passo 5). */
export class TrancheOutOfOrderConflictError extends DomainError {
  constructor(nextPendingNumber: number) {
    super(
      'PORTFOLIO_TRANCHE_OUT_OF_ORDER_CONFLICT',
      `Gere primeiro o lote ${String(nextPendingNumber)}`,
      { nextPendingNumber },
    );
  }
}
