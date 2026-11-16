import { DomainError } from '@mf/shared-kernel';

/** BUY-08: uma empresa aparece uma vez só entre as posições ativas. */
export class AlreadyHeldConflictError extends DomainError {
  constructor(ticker: string) {
    super('PORTFOLIO_ALREADY_HELD_CONFLICT', `${ticker} já está na carteira`, { ticker });
  }
}
