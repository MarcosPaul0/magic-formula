import { describe, expect, it } from 'vitest';

import { normalizeDecimal } from './normalize-decimal';

describe('CFG-08 normalizeDecimal', () => {
  it.each([
    ['1000000.00', '1000000'],
    ['001000', '1000'],
    ['0.50', '0.5'],
    ['0.00', '0'],
    ['-0.0', '0'],
    ['-12.10', '-12.1'],
    ['1000', '1000'],
  ])('CFG-08 writes %s as %s', (value, normalized) => {
    expect(normalizeDecimal(value)).toBe(normalized);
  });
});
