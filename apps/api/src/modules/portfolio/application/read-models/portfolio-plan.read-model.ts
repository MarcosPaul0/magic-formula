import type { TrancheStatus } from '../../domain/model/tranche.entity.js';
import type { TaxRegime } from '../../domain/value-objects/tax-regime.vo.js';
import type { PositionReadModel } from './position.read-model.js';

/** PLN-15: decimais em `string`, sem arredondar; datas `AAAA-MM-DD`; instantes ISO 8601 UTC. */
export interface PlanSettingsReadModel {
  readonly totalCapital: string;
  readonly targetPortfolioSize: number;
  readonly trancheIntervalMonths: number;
  readonly startDate: string;
  readonly taxRegime: TaxRegime;
  readonly additionalContributionPerReplacement: string;
  readonly keepIfStillTopRanked: boolean;
  readonly allowFractionalShares: boolean;
}

/** SCH-10: data ajustada para dia útil com o calendário de agora (HOL-06). */
export interface TrancheSummaryReadModel {
  readonly number: number;
  readonly size: number;
  readonly capital: string;
  readonly scheduledDate: string;
  readonly status: TrancheStatus;
}

export interface PortfolioPlanReadModel {
  readonly id: string;
  readonly settings: PlanSettingsReadModel;
  /** PLN-10. */
  readonly acknowledgedAt: string;
  /** PLN-12, PLN-13. */
  readonly canBeDeleted: boolean;
  readonly tranches: readonly TrancheSummaryReadModel[];
  /** BUY-09. */
  readonly positions: readonly PositionReadModel[];
  /** DEV-06. */
  readonly deviationCount: number;
  /** HOL-07: anos das datas dos lotes sem nenhum feriado cadastrado, em ordem. */
  readonly yearsWithoutHolidays: readonly number[];
}
