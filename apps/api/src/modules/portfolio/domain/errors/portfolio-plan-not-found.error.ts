import { DomainError } from '@mf/shared-kernel';

/** PLN-14: ainda não existe plano. */
export class PortfolioPlanNotFoundError extends DomainError {
  constructor() {
    super('PORTFOLIO_PLAN_NOT_FOUND', 'Nenhum plano criado. Crie o plano de carteira primeiro');
  }
}
