import { Decimal } from '@mf/shared-kernel';

import {
  PlanSettings,
  type PlanSettingsInput,
} from '../../src/modules/portfolio/domain/value-objects/plan-settings.vo.js';
import { localDate } from './dates.js';
import { decimal } from './statement-facts.builder.js';

/** Padrões de 03 §4.1 com R$ 100.000 e início em 04/01/2027 (SCH-05). */
export function aPlanSettingsInput(overrides: Partial<PlanSettingsInput> = {}): PlanSettingsInput {
  return {
    totalCapital: decimal('100000'),
    targetPortfolioSize: 30,
    trancheIntervalMonths: 2,
    startDate: localDate('2027-01-04'),
    taxRegime: 'BR',
    additionalContributionPerReplacement: Decimal.ZERO,
    keepIfStillTopRanked: true,
    allowFractionalShares: true,
    ...overrides,
  };
}

/** Parâmetros válidos, com hoje igual à data de início. */
export function aPlanSettings(overrides: Partial<PlanSettingsInput> = {}): PlanSettings {
  const input = aPlanSettingsInput(overrides);
  const settings = PlanSettings.create(input, input.startDate);
  if (!settings.ok) throw settings.error;
  return settings.value;
}
