import { Decimal } from '@mf/shared-kernel';

import {
  PortfolioPlan,
  type PortfolioPlanProps,
} from '../../src/modules/portfolio/domain/model/portfolio-plan.aggregate.js';
import {
  Position,
  type PositionProps,
} from '../../src/modules/portfolio/domain/model/position.entity.js';
import type { PlanSettings } from '../../src/modules/portfolio/domain/value-objects/plan-settings.vo.js';
import type { TrancheRecommendation } from '../../src/modules/portfolio/domain/value-objects/tranche-recommendation.vo.js';
import { localDate } from './dates.js';
import { aPlanSettings } from './plan-settings.builder.js';
import { decimal } from './statement-facts.builder.js';
import { aTrancheRecommendation } from './tranche-recommendation.builder.js';

export const PLAN_CREATED_AT = new Date('2027-01-04T12:00:00.000Z');

/** Plano `plan-1` recém-criado com o termo aceito; padrão N = 30, k = 2, R$ 100.000. */
export function aPortfolioPlan(settings: PlanSettings = aPlanSettings()): PortfolioPlan {
  const plan = PortfolioPlan.create({
    id: 'plan-1',
    settings,
    isAcknowledged: true,
    now: PLAN_CREATED_AT,
  });
  if (!plan.ok) throw plan.error;
  return plan.value;
}

/** Posição de 100 WEGE3 a R$ 46,16 comprada no lote 1 em 04/01/2027. */
export function aPosition(overrides: Partial<PositionProps> = {}): Position {
  const ticker = overrides.ticker ?? 'WEGE3';
  return Position.restore({
    id: 'position-1',
    trancheNumber: 1,
    ticker,
    cnpj: `cnpj-${ticker}`,
    purchaseDate: localDate('2027-01-04'),
    quantity: 100,
    averagePrice: decimal('46.16'),
    costs: Decimal.ZERO,
    plannedSaleDate: localDate('2028-01-04'),
    isOffList: false,
    ...overrides,
  });
}

/** Plano reidratado a partir de `aPortfolioPlan()` com as partes trocadas. */
export function aRestoredPortfolioPlan(overrides: Partial<PortfolioPlanProps> = {}): PortfolioPlan {
  const created = aPortfolioPlan();
  return PortfolioPlan.restore({
    id: created.id,
    settings: created.settings,
    acknowledgedAt: created.acknowledgedAt,
    createdAt: created.createdAt,
    tranches: created.tranches,
    positions: created.activePositions,
    deviations: created.deviations,
    ...overrides,
  });
}

/** `aPortfolioPlan()` com o lote 1 recomendado; as demais partes podem ser trocadas. */
export function aRecommendedPortfolioPlan(
  recommendation: TrancheRecommendation = aTrancheRecommendation(),
  overrides: Partial<PortfolioPlanProps> = {},
): PortfolioPlan {
  const tranches = aPortfolioPlan().tranches.map((tranche) =>
    tranche.number === 1 ? tranche.withRecommendation(recommendation) : tranche,
  );
  return aRestoredPortfolioPlan({ tranches, ...overrides });
}
