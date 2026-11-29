import { type Clock, err, ok, type Result } from '@mf/shared-kernel';

import { PortfolioPlanNotFoundError } from '../../../domain/errors/portfolio-plan-not-found.error.js';
import type {
  PortfolioPlan,
  ScheduledTranche,
} from '../../../domain/model/portfolio-plan.aggregate.js';
import type { PortfolioPlanRepository } from '../../../domain/repositories/portfolio-plan.repository.js';
import type { BusinessDayCalendar } from '../../../domain/value-objects/business-day-calendar.vo.js';
import type { PlanSettings } from '../../../domain/value-objects/plan-settings.vo.js';
import type { HolidayCalendarProvider } from '../../ports/holiday-calendar-provider.port.js';
import type {
  PlanSettingsReadModel,
  PortfolioPlanReadModel,
  TrancheSummaryReadModel,
} from '../../read-models/portfolio-plan.read-model.js';
import { toPositionReadModel } from '../../read-models/position.read-model.js';
import { loadPlanCalendar } from '../../services/plan-calendar.service.js';

export interface GetPortfolioPlanDependencies {
  readonly plans: PortfolioPlanRepository;
  readonly holidays: HolidayCalendarProvider;
  readonly clock: Clock;
}

function settingsReadModel(settings: PlanSettings): PlanSettingsReadModel {
  return {
    totalCapital: settings.totalCapital.toString(),
    targetPortfolioSize: settings.targetPortfolioSize,
    trancheIntervalMonths: settings.trancheIntervalMonths,
    startDate: settings.startDate.toString(),
    taxRegime: settings.taxRegime,
    additionalContributionPerReplacement: settings.additionalContributionPerReplacement.toString(),
    keepIfStillTopRanked: settings.keepIfStillTopRanked,
    allowFractionalShares: settings.allowFractionalShares,
  };
}

function trancheSummary(tranche: ScheduledTranche): TrancheSummaryReadModel {
  return {
    number: tranche.number,
    size: tranche.size,
    capital: tranche.capital.toString(),
    scheduledDate: tranche.scheduledDate.toString(),
    status: tranche.status,
  };
}

/** HOL-07: só fins de semana são pulados num ano sem feriado cadastrado. */
function yearsWithoutHolidays(
  tranches: readonly ScheduledTranche[],
  calendar: BusinessDayCalendar,
): readonly number[] {
  const years = new Set(tranches.map((tranche) => tranche.scheduledDate.year));
  return [...years].filter((year) => !calendar.isYearCovered(year)).sort((a, b) => a - b);
}

function planReadModel(plan: PortfolioPlan, calendar: BusinessDayCalendar): PortfolioPlanReadModel {
  const tranches = plan.scheduledTranches(calendar);
  return {
    id: plan.id,
    settings: settingsReadModel(plan.settings),
    acknowledgedAt: plan.acknowledgedAt.toISOString(),
    canBeDeleted: plan.canBeDeleted,
    tranches: tranches.map(trancheSummary),
    positions: plan.activePositions.map(toPositionReadModel),
    deviationCount: plan.deviationCount,
    yearsWithoutHolidays: yearsWithoutHolidays(tranches, calendar),
  };
}

/** RF-CAR-02: plano, cronograma com datas ajustadas na leitura (HOL-06), posições e desvios. */
export class GetPortfolioPlanHandler {
  constructor(private readonly dependencies: GetPortfolioPlanDependencies) {}

  async execute(): Promise<Result<PortfolioPlanReadModel, PortfolioPlanNotFoundError>> {
    const { plans, holidays, clock } = this.dependencies;
    const plan = await plans.findCurrent();
    if (!plan) return err(new PortfolioPlanNotFoundError());
    const calendar = await loadPlanCalendar(holidays, plan.settings, clock.today());
    return ok(planReadModel(plan, calendar));
  }
}
