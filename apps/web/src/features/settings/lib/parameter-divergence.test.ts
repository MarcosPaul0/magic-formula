import { describe, expect, it } from 'vitest';

import { differsFromDefault } from './parameter-divergence';

describe('CFG-08 differsFromDefault', () => {
  it('CFG-08 treats 1000000 and 1000000.00 as the same value', () => {
    expect(differsFromDefault('1000000', '1000000.00')).toBe(false);
  });

  it('CFG-08 sees a different decimal', () => {
    expect(differsFromDefault('1000001', '1000000')).toBe(true);
  });

  it('CFG-08 compares numbers and booleans', () => {
    expect(differsFromDefault(42, 42)).toBe(false);
    expect(differsFromDefault(43, 42)).toBe(true);
    expect(differsFromDefault(false, true)).toBe(true);
  });

  it('CFG-08 sees an empty number as different', () => {
    expect(differsFromDefault(Number.NaN, 42)).toBe(true);
  });

  it('CFG-09 compares the sectors regardless of order', () => {
    expect(differsFromDefault(['UTILITIES', 'FINANCIAL'], ['FINANCIAL', 'UTILITIES'])).toBe(false);
    expect(differsFromDefault(['UTILITIES'], ['FINANCIAL', 'UTILITIES'])).toBe(true);
  });
});
