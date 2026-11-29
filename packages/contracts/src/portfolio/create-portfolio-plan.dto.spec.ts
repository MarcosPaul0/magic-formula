import { describe, expect, it } from 'vitest';

import { CreatePortfolioPlanRequestSchema } from './create-portfolio-plan.dto.js';

const aRequest = {
  totalCapital: '100000.50',
  targetPortfolioSize: 30,
  trancheIntervalMonths: 2,
  startDate: '2027-01-04',
  taxRegime: 'BR',
  additionalContributionPerReplacement: '0',
  keepIfStillTopRanked: true,
  allowFractionalShares: true,
  isAcknowledged: true,
};

describe('RF-CAR-01 create portfolio plan request', () => {
  it('accepts a complete request and keeps the capital as a decimal string', () => {
    expect(CreatePortfolioPlanRequestSchema.parse(aRequest)).toEqual(aRequest);
  });

  it('accepts a request without start date (defaults to today in the API)', () => {
    const withoutStartDate = { ...aRequest, startDate: undefined };

    expect(CreatePortfolioPlanRequestSchema.parse(withoutStartDate).startDate).toBeUndefined();
  });

  it('leaves ranges to the domain: accepts 19 shares, a negative capital and no acknowledgement', () => {
    const request = {
      ...aRequest,
      targetPortfolioSize: 19,
      totalCapital: '-1',
      isAcknowledged: false,
    };

    expect(CreatePortfolioPlanRequestSchema.safeParse(request).success).toBe(true);
  });

  it.each(Object.keys(aRequest).filter((field) => field !== 'startDate'))(
    'requires the field %s',
    (field) => {
      const request = Object.fromEntries(
        Object.entries(aRequest).filter(([name]) => name !== field),
      );

      expect(CreatePortfolioPlanRequestSchema.safeParse(request).success).toBe(false);
    },
  );

  it.each([
    ['a capital as a number', { totalCapital: 100000 }],
    ['a capital that is not a decimal', { totalCapital: '100.000,00' }],
    ['a fractional number of shares', { targetPortfolioSize: 25.5 }],
    ['an interval other than 2 or 3', { trancheIntervalMonths: 4 }],
    ['a start date outside AAAA-MM-DD', { startDate: '04/01/2027' }],
    ['an unknown tax regime', { taxRegime: 'US' }],
    ['a text as the acknowledgement', { isAcknowledged: 'true' }],
  ])('refuses %s', (_, overrides) => {
    expect(CreatePortfolioPlanRequestSchema.safeParse({ ...aRequest, ...overrides }).success).toBe(
      false,
    );
  });
});
