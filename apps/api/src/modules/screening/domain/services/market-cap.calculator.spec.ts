import { describe, expect, it } from 'vitest';

import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import type { TickerFacts } from '../value-objects/ticker-facts.vo.js';
import { MarketCapCalculator, type MarketCapInput } from './market-cap.calculator.js';

const INPUT: MarketCapInput = {
  commonShares: decimal('100'),
  preferredShares: decimal('200'),
  commonPrice: decimal('40'),
  preferredPrice: decimal('35'),
  equity: decimal('1000'),
  averageDailyQuantity: decimal('10'),
};

function aTicker(overrides: Partial<TickerFacts> & Pick<TickerFacts, 'ticker'>): TickerFacts {
  return {
    shareClass: 'PN',
    isActive: true,
    market: 'Bolsa',
    specification: undefined,
    lastClose: decimal('10'),
    lastTradeDate: undefined,
    averageVolume: decimal('100'),
    averageQuantity: decimal('5'),
    ...overrides,
  };
}

function calculated(overrides: Partial<MarketCapInput> = {}) {
  const result = MarketCapCalculator.calculate({ ...INPUT, ...overrides });
  if (result.kind !== 'calculated') throw new Error(`esperava um valor, veio ${result.kind}`);
  return result;
}

describe('RF-IND-03 MarketCapCalculator', () => {
  it('IND-09 adds the shares of each class times the price of the class', () => {
    const result = calculated();

    expect(result.marketCap.toString()).toBe('11000');
    expect(result.isPriceEstimated).toBe(false);
    expect(result.isShareCountInferred).toBe(false);
  });

  it('IND-09 uses the price of the most liquid PN ticker', () => {
    const prices = MarketCapCalculator.pricesFrom([
      aTicker({ ticker: 'PETR5', averageVolume: decimal('100'), lastClose: decimal('50') }),
      aTicker({ ticker: 'PETR4', averageVolume: decimal('900'), lastClose: decimal('35') }),
    ]);

    expect(prices.preferredPrice?.toString()).toBe('35');
  });

  it('IND-09 skips the most liquid PN ticker when it has no price', () => {
    const prices = MarketCapCalculator.pricesFrom([
      aTicker({ ticker: 'PETR4', averageVolume: decimal('900'), lastClose: undefined }),
      aTicker({ ticker: 'PETR5', averageVolume: decimal('100'), lastClose: decimal('50') }),
    ]);

    expect(prices.preferredPrice?.toString()).toBe('50');
  });

  it('IND-09 takes the most liquid ON ticker with a price and breaks ties alphabetically', () => {
    const prices = MarketCapCalculator.pricesFrom([
      aTicker({ ticker: 'ABCD3', shareClass: 'ON', lastClose: decimal('21') }),
      aTicker({ ticker: 'ABCC3', shareClass: 'ON', lastClose: decimal('20') }),
    ]);

    expect(prices.commonPrice?.toString()).toBe('20');
  });

  it('IND-09 does not use units for prices nor for the traded quantity', () => {
    const prices = MarketCapCalculator.pricesFrom([
      aTicker({ ticker: 'KLBN3', shareClass: 'ON', averageQuantity: decimal('10') }),
      aTicker({ ticker: 'KLBN4', shareClass: 'PN', averageQuantity: decimal('20') }),
      aTicker({
        ticker: 'KLBN11',
        shareClass: 'UNIT',
        lastClose: decimal('999'),
        averageVolume: decimal('9999'),
        averageQuantity: decimal('1000'),
      }),
    ]);

    expect(prices.commonPrice?.toString()).toBe('10');
    expect(prices.preferredPrice?.toString()).toBe('10');
    expect(prices.averageDailyQuantity.toString()).toBe('30');
  });

  it('IND-09 has no class price when only a unit is priced', () => {
    const prices = MarketCapCalculator.pricesFrom([
      aTicker({ ticker: 'KLBN11', shareClass: 'UNIT' }),
    ]);

    expect(prices.commonPrice).toBeUndefined();
    expect(prices.preferredPrice).toBeUndefined();
    expect(prices.averageDailyQuantity.toString()).toBe('0');
  });

  it.each<[string, Partial<TickerFacts>]>([
    ['inactive', { isActive: false }],
    ['outside the Bolsa market', { market: 'Balcão' }],
    ['a BDR', { shareClass: 'BDR' }],
  ])('IND-09 ignores a ticker that is %s', (_label, overrides) => {
    const prices = MarketCapCalculator.pricesFrom([aTicker({ ticker: 'ABCD4', ...overrides })]);

    expect(prices.preferredPrice).toBeUndefined();
    expect(prices.averageDailyQuantity.toString()).toBe('0');
  });

  it('IND-10 prices the common shares with the preferred price and marks the estimate', () => {
    const result = calculated({ commonPrice: undefined });

    expect(result.marketCap.toString()).toBe('10500');
    expect(result.isPriceEstimated).toBe(true);
  });

  it('IND-10 prices the preferred shares with the common price and marks the estimate', () => {
    const result = calculated({ preferredPrice: undefined });

    expect(result.marketCap.toString()).toBe('12000');
    expect(result.isPriceEstimated).toBe(true);
  });

  it('IND-10 does not mark the estimate for a class with no outstanding shares', () => {
    const result = calculated({ preferredShares: decimal('0'), preferredPrice: undefined });

    expect(result.marketCap.toString()).toBe('4000');
    expect(result.isPriceEstimated).toBe(false);
  });

  it('IND-10 estimates from a class with no outstanding shares when it has the only price', () => {
    const result = calculated({ preferredShares: decimal('0'), commonPrice: undefined });

    expect(result.marketCap.toString()).toBe('3500');
    expect(result.isPriceEstimated).toBe(true);
  });

  it('IND-17 uses the price of each class for PETR3 and PETR4', () => {
    const prices = MarketCapCalculator.pricesFrom([
      aTicker({ ticker: 'PETR3', shareClass: 'ON', lastClose: decimal('40') }),
      aTicker({ ticker: 'PETR4', shareClass: 'PN', lastClose: decimal('35') }),
    ]);

    const result = calculated(prices);

    expect(result.marketCap.toString()).toBe('11000');
  });

  it('IND-11 scales both classes and the market cap, using the estimated price', () => {
    const result = calculated({
      commonPrice: undefined,
      preferredPrice: decimal('0.05'),
      equity: decimal('1000'),
    });

    expect(result.marketCap.toString()).toBe('15000');
    expect(result.commonShares.toString()).toBe('100000');
    expect(result.preferredShares.toString()).toBe('200000');
    expect(result.isShareCountInferred).toBe(true);
    expect(result.isPriceEstimated).toBe(true);
  });

  it('IND-12 compares the traded quantity with the total of both classes', () => {
    const atTheTotal = calculated({
      equity: decimal('-1'),
      averageDailyQuantity: decimal('300'),
    });
    const aboveTheTotal = calculated({
      equity: decimal('-1'),
      averageDailyQuantity: decimal('301'),
    });

    expect(atTheTotal.isShareCountInferred).toBe(false);
    expect(atTheTotal.marketCap.toString()).toBe('11000');
    expect(aboveTheTotal.isShareCountInferred).toBe(true);
    expect(aboveTheTotal.marketCap.toString()).toBe('11000000');
  });

  it('keeps the reported shares when nothing is inferred', () => {
    const result = calculated();

    expect(result.commonShares.toString()).toBe('100');
    expect(result.preferredShares.toString()).toBe('200');
  });

  it('reports no shares when the outstanding shares add up to zero', () => {
    const result = MarketCapCalculator.calculate({
      ...INPUT,
      commonShares: decimal('0'),
      preferredShares: decimal('0'),
    });

    expect(result).toEqual({ kind: 'no-shares' });
  });

  it('reports no price when no class has a price', () => {
    const result = MarketCapCalculator.calculate({
      ...INPUT,
      commonPrice: undefined,
      preferredPrice: undefined,
    });

    expect(result).toEqual({ kind: 'no-price' });
  });
});
