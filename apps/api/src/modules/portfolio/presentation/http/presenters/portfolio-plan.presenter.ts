import type { PortfolioPlanDto, PositionDto } from '@mf/contracts';

import type { PortfolioPlanReadModel } from '../../../application/read-models/portfolio-plan.read-model.js';
import type { PositionReadModel } from '../../../application/read-models/position.read-model.js';

/** BUY-09: a posição já está no formato do contrato. */
export function toPositionDto(position: PositionReadModel): PositionDto {
  return { ...position };
}

/** RF-CAR-01, RF-CAR-02: read model do plano → `PortfolioPlanDto`. */
export function toPortfolioPlanDto(plan: PortfolioPlanReadModel): PortfolioPlanDto {
  return {
    id: plan.id,
    settings: { ...plan.settings },
    acknowledgedAt: plan.acknowledgedAt,
    canBeDeleted: plan.canBeDeleted,
    tranches: plan.tranches.map((tranche) => ({ ...tranche })),
    positions: plan.positions.map(toPositionDto),
    deviationCount: plan.deviationCount,
    yearsWithoutHolidays: [...plan.yearsWithoutHolidays],
  };
}
