import { describe, expect, it } from 'vitest';

import { Decimal } from './decimal.js';

function decimal(value: string): Decimal {
  const result = Decimal.fromString(value);
  if (!result.ok) throw new Error(`invalid test fixture: ${value}`);
  return result.value;
}

function quotient(dividend: string, divisor: string): string {
  const result = decimal(dividend).dividedBy(decimal(divisor));
  if (!result.ok) throw new Error('unexpected division error');
  return result.value.toString();
}

describe('KERN-06 Decimal exact arithmetic', () => {
  it('adds 0.1 and 0.2 into exactly 0.3', () => {
    const sum = decimal('0.1').plus(decimal('0.2'));

    expect(sum.toString()).toBe('0.3');
  });

  it('keeps 34 significant digits on a non-terminating division', () => {
    const third = quotient('1', '3');

    expect(third).toBe('0.' + '3'.repeat(34));
  });

  it('rounds a tie at the 35th digit half-even', () => {
    const evenTie = decimal('1234567890123456789012345678901234').plus(decimal('0.5'));
    const oddTie = decimal('1234567890123456789012345678901235').plus(decimal('0.5'));

    expect(evenTie.toString()).toBe('1234567890123456789012345678901234');
    expect(oddTie.toString()).toBe('1234567890123456789012345678901236');
  });
});

describe('KERN-07 Decimal canonical form', () => {
  it.each([
    ['1.50', '1.5'],
    ['1e-7', '0.0000001'],
    ['-0', '0'],
    ['1000', '1000'],
    ['1E+3', '1000'],
    ['-0.000', '0'],
  ])('serializes %s as %s', (input, canonical) => {
    const value = decimal(input);

    expect(value.toString()).toBe(canonical);
  });

  it('serializes a negative zero produced by arithmetic as 0', () => {
    const product = decimal('0').times(decimal('-1'));

    expect(product.toString()).toBe('0');
    expect(product.isNegative()).toBe(false);
  });

  it.each([
    ['1e1000', '1' + '0'.repeat(1000)],
    ['-1e1000', '-1' + '0'.repeat(1000)],
    ['1e-1000', '0.' + '0'.repeat(999) + '1'],
  ])('accepts %s at the exponent bound and round-trips it', (input, canonical) => {
    const value = decimal(input);

    expect(value.toString()).toBe(canonical);
    expect(decimal(value.toString()).equals(value)).toBe(true);
  });

  it.each([
    ['1e1000', 'times', '10'],
    ['1e-1000', 'times', '0.1'],
    ['9e1000', 'plus', '1e1000'],
    ['-9e1000', 'minus', '1e1000'],
  ] as const)(
    'throws RangeError when %s %s %s leaves the exponent bound',
    (left, operation, right) => {
      expect(() => decimal(left)[operation](decimal(right))).toThrow(RangeError);
    },
  );

  it('throws RangeError when a division leaves the exponent bound', () => {
    expect(() => decimal('1e1000').dividedBy(decimal('0.1'))).toThrow(RangeError);
  });
});

describe('KERN-08 Decimal invalid input', () => {
  it.each([
    'abc',
    '',
    'NaN',
    'Infinity',
    '-Infinity',
    '0x1A',
    '1,5',
    ' 1',
    '1.',
    '.5',
    '1e9999999999999999',
    '-1e9999999999999999',
    '1e1001',
    '-1e1001',
    '1e-1001',
  ])('returns DECIMAL_INVALID for %j', (input) => {
    const result = Decimal.fromString(input);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('DECIMAL_INVALID');
    expect(result.error.message).toContain('ponto como separador decimal');
    expect(result.error.details).toEqual({ input });
  });
});

describe('KERN-09 Decimal division by zero', () => {
  it.each(['0', '-0', '0.00'])('returns DECIMAL_DIVISION_BY_ZERO when dividing by %s', (zero) => {
    const result = decimal('10').dividedBy(decimal(zero));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('DECIMAL_DIVISION_BY_ZERO');
    expect(result.error.message).toContain('divisor diferente de zero');
  });

  it('divides by a non-zero divisor', () => {
    expect(quotient('10', '4')).toBe('2.5');
  });
});

describe('KERN-10 Decimal operations and comparisons', () => {
  it('subtracts and multiplies exactly', () => {
    expect(decimal('1').minus(decimal('0.9')).toString()).toBe('0.1');
    expect(decimal('1.1').times(decimal('1.1')).toString()).toBe('1.21');
  });

  it('compares values', () => {
    expect(decimal('1').compareTo(decimal('2'))).toBe(-1);
    expect(decimal('2').compareTo(decimal('1'))).toBe(1);
    expect(decimal('1.0').compareTo(decimal('1'))).toBe(0);
  });

  it('equals by value so 1.0 equals 1', () => {
    expect(decimal('1.0').equals(decimal('1'))).toBe(true);
    expect(decimal('1.0').equals(decimal('1.01'))).toBe(false);
  });

  it('tells zero, negative and positive apart', () => {
    expect(decimal('0').isZero()).toBe(true);
    expect(decimal('0.01').isZero()).toBe(false);
    expect(decimal('-0.01').isNegative()).toBe(true);
    expect(decimal('0').isNegative()).toBe(false);
    expect(decimal('0.01').isPositive()).toBe(true);
    expect(decimal('0').isPositive()).toBe(false);
  });

  it('builds from an integer and exposes ZERO', () => {
    expect(Decimal.fromInteger(-42).toString()).toBe('-42');
    expect(Decimal.ZERO.isZero()).toBe(true);
  });

  it('throws on a non-integer passed to fromInteger, a programming error', () => {
    expect(() => Decimal.fromInteger(1.5)).toThrow(RangeError);
  });
});

describe('EXP-04 Decimal fixed places for display', () => {
  it('rounds to the given places half-even and pads with zeros', () => {
    expect(decimal('16.666666').toFixed(2)).toBe('16.67');
    expect(decimal('0.125').toFixed(2)).toBe('0.12');
    expect(decimal('0.135').toFixed(2)).toBe('0.14');
    expect(decimal('10040').toFixed(2)).toBe('10040.00');
  });

  it('drops the sign of a negative value that rounds to zero', () => {
    expect(decimal('-0.001').toFixed(2)).toBe('0.00');
    expect(decimal('-40.005').toFixed(2)).toBe('-40.00');
  });

  it('throws on negative or fractional places, a programming error', () => {
    expect(() => decimal('1').toFixed(-1)).toThrow(RangeError);
    expect(() => decimal('1').toFixed(1.5)).toThrow(RangeError);
  });
});

describe('REC-03 Decimal floor', () => {
  it('rounds down toward negative infinity', () => {
    expect(decimal('72.2124').floor().toString()).toBe('72');
    expect(decimal('3.9999').floor().toString()).toBe('3');
    expect(decimal('5').floor().toString()).toBe('5');
    expect(decimal('-0.5').floor().toString()).toBe('-1');
  });
});
