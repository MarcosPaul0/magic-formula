import { http, HttpResponse } from 'msw';

import type {
  B3HolidayDto,
  PlanSettingsDto,
  PortfolioPlanDto,
  PositionDto,
  RecommendationItemDto,
  TrancheDto,
  TrancheRecommendationDto,
  TrancheSummaryDto,
} from '@mf/contracts';

import { aProblem } from './data-import-api';

const API = 'http://localhost:3000/api/v1';

const TRANCHES = `${API}/portfolio-plan/tranches`;

export const portfolioUrls = {
  plan: `${API}/portfolio-plan`,
  tranche: `${TRANCHES}/:n`,
  recommendation: `${TRANCHES}/:n/recommendation`,
  purchases: `${TRANCHES}/:n/purchases`,
  confirmSuggested: `${TRANCHES}/:n/purchases/confirm-suggested`,
  position: `${API}/portfolio-plan/positions/:id`,
  notBought: `${TRANCHES}/:n/items/:ticker/not-bought`,
  substitute: `${TRANCHES}/:n/items/:ticker/substitute`,
  holidays: `${API}/b3-holidays`,
  holiday: `${API}/b3-holidays/:date`,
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

/** REC-07: R$ 20.000 em 6 ações, WEGE3 a R$ 46,16 → 72 ações e R$ 3.323,52. */
export function aRecommendationItem(
  overrides: Partial<RecommendationItemDto> = {},
): RecommendationItemDto {
  return {
    ticker: 'WEGE3',
    name: 'WEG S.A.',
    finalPosition: 1,
    referencePrice: '46.16',
    priceDate: '2026-10-27',
    suggestedQuantity: 72,
    suggestedValue: '3323.52',
    status: 'OPEN',
    substituteFor: null,
    ...overrides,
  };
}

export function aTrancheRecommendation(
  overrides: Partial<TrancheRecommendationDto> = {},
): TrancheRecommendationDto {
  return {
    snapshotId: 'snapshot-1',
    rankingAsOf: '2026-10-27',
    recommendedAt: '2026-11-16T12:00:00.000Z',
    isLocked: false,
    items: [aRecommendationItem()],
    total: '3323.52',
    leftover: '16676.48',
    ...overrides,
  };
}

/** O lote 1 de SCH-05, pendente e sem recomendação. */
export function aTrancheDto(overrides: Partial<TrancheDto> = {}): TrancheDto {
  return {
    number: 1,
    size: 6,
    capital: '20000',
    scheduledDate: '2027-01-04',
    status: 'PENDING',
    isBeforeScheduledDate: false,
    recommendation: null,
    substituteOffer: null,
    positions: [],
    ...overrides,
  };
}

/** `GET /portfolio-plan/tranches/:n` com o lote dado. */
export const trancheHandler = (tranche: TrancheDto = aTrancheDto()) =>
  http.get(portfolioUrls.tranche, () => HttpResponse.json(tranche));

export function aB3Holiday(overrides: Partial<B3HolidayDto> = {}): B3HolidayDto {
  return { date: '2026-12-25', description: 'Natal', ...overrides };
}

/** `GET /b3-holidays?year=AAAA` com a lista dada; `/configuracoes` sempre lê os feriados. */
export const b3HolidaysHandler = (holidays: readonly B3HolidayDto[] = []) =>
  http.get(portfolioUrls.holidays, () => HttpResponse.json(holidays));
