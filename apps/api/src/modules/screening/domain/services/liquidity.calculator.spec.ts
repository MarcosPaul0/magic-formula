import { describe, expect, it } from 'vitest';

import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import type { TickerFacts } from '../value-objects/ticker-facts.vo.js';
import { LiquidityCalculator } from './liquidity.calculator.js';

function aTicker(ticker: string, averageVolume: string, overrides: Partial<TickerFacts> = {}) {
  return {
    ticker,
    shareClass: 'ON',
    isActive: true,
    market: 'Bolsa',
    specification: undefined,
    lastClose: decimal('10'),
    lastTradeDate: undefined,
    averageVolume: decimal(averageVolume),
    averageQuantity: decimal('5'),
    ...overrides,
  } satisfies TickerFacts;
}

describe('RF-UNI-01 LiquidityCalculator', () => {
  it('UNI-11 takes the largest average volume among the tickers', () => {
    const result = LiquidityCalculator.calculate([
      aTicker('PETR3', '300'),
      aTicker('PETR4', '900', { shareClass: 'PN' }),
      aTicker('PETR5', '100', { shareClass: 'PN' }),
    ]);

    expect(result?.liquidity.toString()).toBe('900');
  });

  it('UNI-11 counts a unit as a ticker of the company', () => {
    const result = LiquidityCalculator.calculate([
      aTicker('KLBN3', '100'),
      aTicker('KLBN11', '700', { shareClass: 'UNIT' }),
    ]);

    expect(result).toEqual({ liquidity: decimal('700'), representativeTicker: 'KLBN11' });
  });

  it('UNI-11 keeps a liquidity of zero when no ticker traded in the window', () => {
    const result = LiquidityCalculator.calculate([aTicker('ABCD3', '0')]);

    expect(result?.liquidity.toString()).toBe('0');
  });

  it.each<[string, Partial<TickerFacts>]>([
    ['a BDR', { shareClass: 'BDR' }],
    ['inactive', { isActive: false }],
    ['outside the Bolsa market', { market: 'Balcão' }],
    ['without a market', { market: undefined }],
  ])('UNI-11 ignores a ticker that is %s', (_label, overrides) => {
    const result = LiquidityCalculator.calculate([
      aTicker('ABCD3', '100'),
      aTicker('ABCD4', '9000', overrides),
    ]);

    expect(result).toEqual({ liquidity: decimal('100'), representativeTicker: 'ABCD3' });
  });

  it('UNI-11 has no liquidity without an eligible ticker', () => {
    const result = LiquidityCalculator.calculate([aTicker('ABCD3', '100', { isActive: false })]);

    expect(result).toBeUndefined();
  });

  it('UNI-17 shows the ticker with the largest average volume', () => {
    const result = LiquidityCalculator.calculate([
      aTicker('AAAA3', '100'),
      aTicker('ZZZZ3', '200'),
    ]);

    expect(result?.representativeTicker).toBe('ZZZZ3');
  });

  it('UNI-17 breaks a tie alphabetically, whatever the input order', () => {
    const result = LiquidityCalculator.calculate([
      aTicker('PETR4', '500'),
      aTicker('PETR3', '500'),
    ]);

    expect(result?.representativeTicker).toBe('PETR3');
  });
});
