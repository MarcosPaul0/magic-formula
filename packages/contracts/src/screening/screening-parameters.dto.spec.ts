import { describe, expect, it } from 'vitest';

import {
  ScreeningParametersResponseSchema,
  UpdateScreeningParametersRequestSchema,
} from './screening-parameters.dto.js';

const aRequest = {
  minDailyLiquidity: '1000000',
  liquidityWindowSessions: 42,
  minMarketCap: '1000000000',
  maxStatementAgeDays: 200,
  recentResultsDays: 7,
  blockRecentResults: true,
  floorNegativeWorkingCapital: true,
  includeLeasesInDebt: false,
  includeMinorityInterestInEv: false,
  maxSessionsWithoutTrade: 5,
  excludeJudicialRecovery: true,
  excludedSectors: ['FINANCIAL', 'UTILITIES'],
};

const aDescription = {
  name: 'minDailyLiquidity',
  label: 'Liquidez mínima diária',
  defaultValue: '1000000',
  defaultDescription: 'R$ 1.000.000/dia',
  rangeDescription: 'a partir de R$ 0',
  reference: 'Adaptação B3',
};

describe('RF-CFG-01 screening parameters contracts', () => {
  it('API-07 accepts a complete request', () => {
    expect(UpdateScreeningParametersRequestSchema.parse(aRequest)).toEqual(aRequest);
  });

  it.each(Object.keys(aRequest))('API-07 requires the field %s', (field) => {
    const request = Object.fromEntries(Object.entries(aRequest).filter(([name]) => name !== field));

    expect(UpdateScreeningParametersRequestSchema.safeParse(request).success).toBe(false);
  });

  it.each([
    ['a text as a number', { liquidityWindowSessions: '42' }],
    ['a text that is not a decimal', { minMarketCap: 'abc' }],
    ['a number as a decimal', { minMarketCap: 1000 }],
    ['a text as a boolean', { blockRecentResults: 'true' }],
    ['sectors that are not a list', { excludedSectors: 'FINANCIAL' }],
  ])('API-07 refuses %s', (_, overrides) => {
    const result = UpdateScreeningParametersRequestSchema.safeParse({ ...aRequest, ...overrides });

    expect(result.success).toBe(false);
  });

  it.each([
    ['a negative decimal', { minMarketCap: '-1' }],
    ['a number outside the range', { recentResultsDays: 61 }],
    ['a fractional number', { liquidityWindowSessions: 1.5 }],
    ['an unknown sector', { excludedSectors: ['ENERGIA'] }],
  ])('CFG-03 leaves %s for the domain to refuse', (_, overrides) => {
    const result = UpdateScreeningParametersRequestSchema.safeParse({ ...aRequest, ...overrides });

    expect(result.success).toBe(true);
  });

  it('API-06 accepts values, defaults, ranges and references', () => {
    const response = {
      values: aRequest,
      parameters: [
        aDescription,
        {
          ...aDescription,
          name: 'excludedSectors',
          defaultValue: ['FINANCIAL', 'UTILITIES'],
          reference: 'Livro',
        },
        { ...aDescription, name: 'blockRecentResults', defaultValue: true },
        { ...aDescription, name: 'recentResultsDays', defaultValue: 7 },
      ],
    };

    expect(ScreeningParametersResponseSchema.safeParse(response).success).toBe(true);
  });

  it.each(Object.keys(aDescription))('API-06 requires the description field %s', (field) => {
    const description = Object.fromEntries(
      Object.entries(aDescription).filter(([name]) => name !== field),
    );

    const result = ScreeningParametersResponseSchema.safeParse({
      values: aRequest,
      parameters: [description],
    });

    expect(result.success).toBe(false);
  });

  it('API-06 refuses an unknown sector among the saved values', () => {
    const response = { values: { ...aRequest, excludedSectors: ['ENERGIA'] }, parameters: [] };

    expect(ScreeningParametersResponseSchema.safeParse(response).success).toBe(false);
  });
});
