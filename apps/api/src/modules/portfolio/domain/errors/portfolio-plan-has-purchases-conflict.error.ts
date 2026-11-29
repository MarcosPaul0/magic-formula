import { DomainError } from '@mf/shared-kernel';

/** PLN-13: com compra confirmada, o plano não pode ser excluído. */
export class PortfolioPlanHasPurchasesConflictError extends DomainError {
  constructor() {
    super(
      'PORTFOLIO_PLAN_HAS_PURCHASES_CONFLICT',
      'O plano já tem compra confirmada e não pode ser excluído',
    );
  }
}
