import { DomainError } from '@mf/shared-kernel';

export type PlanSettingsField =
  'totalCapital' | 'additionalContributionPerReplacement' | 'trancheIntervalMonths' | 'startDate';

/** PLN-05, PLN-06: valor inválido num campo do plano; `details.field` diz qual. */
export class InvalidPlanSettingsError extends DomainError {
  constructor(field: PlanSettingsField, message: string) {
    super('PORTFOLIO_INVALID_PLAN_SETTINGS', message, { field });
  }
}
