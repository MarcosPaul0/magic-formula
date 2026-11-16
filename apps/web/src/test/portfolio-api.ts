import { http, HttpResponse } from 'msw';

import type {
  PlanSettingsDto,
  PortfolioPlanDto,
  PositionDto,
  TrancheSummaryDto,
} from '@mf/contracts';

import { aProblem } from './data-import-api';

const API = 'http://localhost:3000/api/v1';

export const portfolioUrls = {
  plan: `${API}/portfolio-plan`,
};

/** O plano de SCH-05: N = 30, k = 2, R$ 100.000 a partir de 04/01/2027. */
export function somePlanSettings(overrides: Partial<PlanSettingsDto> = {}): PlanSettingsDto {
  return {
    totalCapital: '100000',
    targetPortfolioSize: 30,
    trancheIntervalMonths: 2,
    startDate: '2027-01-04',
    taxRegime: 'BR',
    additionalContributionPerReplacement: '0',
    keepIfStillTopRanked: true,
    allowFractionalShares: true,
    ...overrides,
  };
}

export function aTrancheSummary(overrides: Partial<TrancheSummaryDto> = {}): TrancheSummaryDto {
  return {
    number: 1,
    size: 6,
    capital: '20000',
    scheduledDate: '2027-01-04',
    status: 'PENDING',
    ...overrides,
  };
}

/** As datas de SCH-05, já em dia útil da B3. */
export function someTranches(): TrancheSummaryDto[] {
  return ['2027-01-04', '2027-03-04', '2027-05-04', '2027-07-05', '2027-09-06'].map(
    (scheduledDate, index) => aTrancheSummary({ number: index + 1, scheduledDate }),
  );
}

export function aPosition(overrides: Partial<PositionDto> = {}): PositionDto {
  return {
    id: 'position-1',
    trancheNumber: 1,
    ticker: 'WEGE3',
    purchaseDate: '2027-01-04',
    quantity: 433,
    averagePrice: '46.16',
    costs: '0',
    plannedSaleDate: '2028-01-04',
    isOffList: false,
    ...overrides,
  };
}

export function aPortfolioPlanDto(overrides: Partial<PortfolioPlanDto> = {}): PortfolioPlanDto {
  return {
    id: 'plan-1',
    settings: somePlanSettings(),
    acknowledgedAt: '2027-01-04T12:00:00.000Z',
    canBeDeleted: true,
    tranches: someTranches(),
    positions: [],
    deviationCount: 0,
    yearsWithoutHolidays: [],
    ...overrides,
  };
}

export const noPlanProblem = () =>
  aProblem(
    404,
    'PORTFOLIO_PLAN_NOT_FOUND',
    'Nenhum plano criado. Crie o plano de carteira primeiro',
  );

/** `GET /portfolio-plan` com o plano dado ou, sem ele, o 404 de "nenhum plano". */
export const portfolioPlanHandler = (plan?: PortfolioPlanDto) =>
  http.get(portfolioUrls.plan, () =>
    plan === undefined
      ? HttpResponse.json(noPlanProblem(), { status: 404 })
      : HttpResponse.json(plan),
  );
