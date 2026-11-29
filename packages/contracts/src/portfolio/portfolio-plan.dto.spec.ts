import { describe, expect, it } from 'vitest';

import { PortfolioPlanSchema } from './portfolio-plan.dto.js';

const aPosition = {
  id: 'position-1',
  trancheNumber: 1,
  ticker: 'WEGE3',
  purchaseDate: '2027-01-04',
  quantity: 72,
  averagePrice: '46.16',
  costs: '0',
  plannedSaleDate: '2028-01-04',
  isOffList: false,
};

const aPlan = {
  id: 'plan-1',
  settings: {
    totalCapital: '100000.50',
    targetPortfolioSize: 30,
    trancheIntervalMonths: 2,
    startDate: '2027-01-04',
    taxRegime: 'US_DIDACTIC',
    additionalContributionPerReplacement: '0',
    keepIfStillTopRanked: true,
    allowFractionalShares: false,
  },
  acknowledgedAt: '2027-01-04T12:00:00.000Z',
  canBeDeleted: false,
  tranches: [
    { number: 1, size: 6, capital: '20000.1', scheduledDate: '2027-01-04', status: 'PURCHASED' },
    { number: 2, size: 6, capital: '20000.1', scheduledDate: '2027-03-04', status: 'PENDING' },
  ],
  positions: [aPosition],
  deviationCount: 1,
  yearsWithoutHolidays: [2028],
};

describe('RF-CAR-01 portfolio plan DTO', () => {
  it('accepts a plan with settings, tranches, positions and deviations', () => {
    expect(PortfolioPlanSchema.parse(aPlan)).toEqual(aPlan);
  });

  it.each([
    ['a capital as a number', { settings: { ...aPlan.settings, totalCapital: 100000 } }],
    ['an acknowledgement without time', { acknowledgedAt: '2027-01-04' }],
    ['an unknown tranche status', { tranches: [{ ...aPlan.tranches[0], status: 'BOUGHT' }] }],
    ['a position with a fractional quantity', { positions: [{ ...aPosition, quantity: 1.5 }] }],
    ['a negative deviation count', { deviationCount: -1 }],
  ])('refuses %s', (_, overrides) => {
    expect(PortfolioPlanSchema.safeParse({ ...aPlan, ...overrides }).success).toBe(false);
  });
});
