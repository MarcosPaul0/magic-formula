import { describe, expect, it } from 'vitest';

import { EditPurchaseRequestSchema } from './edit-purchase.dto.js';
import { TranchePurchaseRequestSchema } from './tranche-purchase.dto.js';

const someValues = {
  purchaseDate: '2027-01-04',
  quantity: 72,
  averagePrice: '46.16',
  costs: '4.90',
};

describe('RF-CAR-04 purchase requests', () => {
  it('accepts the confirmation of a recommended item and normalizes the ticker', () => {
    expect(TranchePurchaseRequestSchema.parse({ ...someValues, ticker: ' wege3 ' })).toEqual({
      ...someValues,
      ticker: 'WEGE3',
    });
  });

  it('DEV-04 accepts an off-list purchase', () => {
    const request = { ...someValues, ticker: 'ABCD3', isOffList: true };

    expect(TranchePurchaseRequestSchema.parse(request)).toEqual(request);
  });

  it('BUY-05 leaves ranges to the domain: accepts a fractional quantity and negative costs', () => {
    const request = { ...someValues, ticker: 'WEGE3', quantity: 1.5, costs: '-1' };

    expect(TranchePurchaseRequestSchema.safeParse(request).success).toBe(true);
  });

  it.each([
    ['a missing ticker', { ticker: undefined }],
    ['a blank ticker', { ticker: '  ' }],
    ['a date outside AAAA-MM-DD', { purchaseDate: '04/01/2027' }],
    ['a quantity as text', { quantity: '72' }],
    ['a price as a number', { averagePrice: 46.16 }],
    ['costs that are not a decimal', { costs: 'R$ 4,90' }],
  ])('refuses %s', (_, overrides) => {
    const request = { ...someValues, ticker: 'WEGE3', ...overrides };

    expect(TranchePurchaseRequestSchema.safeParse(request).success).toBe(false);
  });

  it('BUY-04 accepts the edition of the purchase values without ticker', () => {
    expect(EditPurchaseRequestSchema.parse(someValues)).toEqual(someValues);
    expect(
      EditPurchaseRequestSchema.safeParse({ ...someValues, quantity: undefined }).success,
    ).toBe(false);
  });
});
