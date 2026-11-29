import { DomainError } from '@mf/shared-kernel';

/** PLN-11: a E4a tem um plano só (RF-CAR-08 é E5). */
export class PortfolioPlanExistsConflictError extends DomainError {
  constructor() {
    super(
      'PORTFOLIO_PLAN_EXISTS_CONFLICT',
      'Já existe um plano de carteira. Exclua-o antes de criar outro',
    );
  }
}
