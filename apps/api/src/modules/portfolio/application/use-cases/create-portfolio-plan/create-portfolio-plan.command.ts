import type { Decimal, LocalDate } from '@mf/shared-kernel';

import type { TaxRegime } from '../../../domain/value-objects/tax-regime.vo.js';

export interface CreatePortfolioPlanCommand {
  readonly totalCapital: Decimal;
  readonly targetPortfolioSize: number;
  readonly trancheIntervalMonths: number;
  /** Indefinida: hoje (PLN-01). */
  readonly startDate?: LocalDate | undefined;
  readonly taxRegime: TaxRegime;
  readonly additionalContributionPerReplacement: Decimal;
  readonly keepIfStillTopRanked: boolean;
  readonly allowFractionalShares: boolean;
  /** PLN-08, PLN-09: "Li e entendi os pontos acima". */
  readonly isAcknowledged: boolean;
}
