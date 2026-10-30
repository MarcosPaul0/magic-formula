import { describe, expect, it } from 'vitest';

import { Ticker } from './ticker.js';

describe('FCA-05 Ticker', () => {
  it.each(['WEGE3', 'PETR4', 'TAEE11', 'BPAC11', 'B3SA3', 'G2DI33', 'EQMA3B'])(
    'accepts %s',
    (input) => {
      const result = Ticker.create(input);

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.value).toBe(input);
    },
  );

  it('compares by value', () => {
    const left = Ticker.create('WEGE3');
    const right = Ticker.create('WEGE3');

    expect(left.ok && right.ok && left.value.equals(right.value)).toBe(true);
  });

  it.each([
    ['the FCA placeholder', 'NÃO HÁ'],
    ['the FCA placeholder', 'N/A'],
    ['only digits', '0000'],
    ['no digit', 'SJOS'],
    ['a fractional-market suffix', 'WEGE3F'],
    ['a trailing letter other than B', 'SPRT3X'],
    ['a digit in the fourth position', 'SC303'],
    ['three digits', 'WEGE333'],
    ['three letters', 'WEG3'],
    ['lower case', 'wege3'],
    ['COTAHIST padding', 'WEGE3       '],
    ['empty', ''],
  ])('returns TICKER_INVALID for %s: %j', (_case, input) => {
    const result = Ticker.create(input);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('TICKER_INVALID');
    expect(result.error.message).toContain(`"${input}"`);
  });
});
