import { DomainError } from '@mf/shared-kernel';

/** BUY-04: compra a editar que não existe no plano. */
export class PositionNotFoundError extends DomainError {
  constructor(positionId: string) {
    super('PORTFOLIO_POSITION_NOT_FOUND', 'Compra não encontrada neste plano', { positionId });
  }
}
