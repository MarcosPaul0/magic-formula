import { describe, expect, it } from 'vitest';

import { NotBoughtResponseSchema } from './not-bought.dto.js';
import { TrancheNumberParamSchema, TrancheSchema } from './tranche.dto.js';

const anItem = {
  ticker: 'WEGE3',
  name: 'WEG SA',
  finalPosition: 1,
  referencePrice: '46.16',
  priceDate: '2026-12-30',
  suggestedQuantity: 72,
  suggestedValue: '3323.52',
  status: 'OPEN',
  substituteFor: null,
};

const aTranche = {
  number: 1,
  size: 6,
  capital: '20000',
  scheduledDate: '2027-01-04',
  status: 'RECOMMENDED',
  isBeforeScheduledDate: false,
  recommendation: {
    snapshotId: 'snapshot-1',
    rankingAsOf: '2026-12-30',
    recommendedAt: '2027-01-04T12:00:00.000Z',
    isLocked: true,
    items: [anItem, { ...anItem, ticker: 'ABCD3', status: 'NOT_BOUGHT' }],
    total: '6647.04',
    leftover: '13352.96',
  },
  substituteOffer: { ...anItem, ticker: 'EFGH3', finalPosition: 7, substituteFor: 'ABCD3' },
  positions: [],
};

describe('RF-CAR-03 tranche DTO', () => {
  it('accepts a recommended tranche with items, total, leftover and a substitute offer', () => {
    expect(TrancheSchema.parse(aTranche)).toEqual(aTranche);
  });

  it('accepts a pending tranche without recommendation nor substitute', () => {
    const pending = { ...aTranche, status: 'PENDING', recommendation: null, substituteOffer: null };

    expect(TrancheSchema.parse(pending)).toEqual(pending);
  });

  it.each([
    ['a missing recommendation field', { recommendation: undefined }],
    ['a price as a number', { substituteOffer: { ...anItem, referencePrice: 46.16 } }],
    ['an unknown item status', { substituteOffer: { ...anItem, status: 'SKIPPED' } }],
    ['a negative suggested quantity', { substituteOffer: { ...anItem, suggestedQuantity: -1 } }],
  ])('refuses %s', (_, overrides) => {
    expect(TrancheSchema.safeParse({ ...aTranche, ...overrides }).success).toBe(false);
  });

  it('coerces the tranche number of the path and refuses zero or text', () => {
    expect(TrancheNumberParamSchema.parse('2')).toBe(2);
    expect(TrancheNumberParamSchema.safeParse('0').success).toBe(false);
    expect(TrancheNumberParamSchema.safeParse('abc').success).toBe(false);
  });

  it('DEV-02 answers "Não comprei" with the substitute or null', () => {
    expect(NotBoughtResponseSchema.parse({ substitute: anItem })).toEqual({ substitute: anItem });
    expect(NotBoughtResponseSchema.parse({ substitute: null })).toEqual({ substitute: null });
  });
});
