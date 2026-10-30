import { describe, expect, it } from 'vitest';

import { Decimal } from './decimal.js';
import { Percentage } from './percentage.js';

function decimal(value: string): Decimal {
  const result = Decimal.fromString(value);
  if (!result.ok) throw new Error(`invalid test fixture: ${value}`);
  return result.value;
}

describe('KERN-12 Percentage', () => {
  it('keeps the fraction and converts 0.2345 into 23.45 percent points', () => {
    const percentage = Percentage.fromFraction(decimal('0.2345'));

    expect(percentage.fraction.toString()).toBe('0.2345');
    expect(percentage.toPercentPoints().toString()).toBe('23.45');
  });

  it('accepts a negative fraction', () => {
    const percentage = Percentage.fromFraction(decimal('-0.125'));

    expect(percentage.fraction.toString()).toBe('-0.125');
    expect(percentage.toPercentPoints().toString()).toBe('-12.5');
  });

  it('accepts a fraction above 1', () => {
    const percentage = Percentage.fromFraction(decimal('1.5'));

    expect(percentage.fraction.toString()).toBe('1.5');
    expect(percentage.toPercentPoints().toString()).toBe('150');
  });

  it('equals another Percentage with the same fraction by value', () => {
    const first = Percentage.fromFraction(decimal('0.20'));

    expect(first.equals(Percentage.fromFraction(decimal('0.2')))).toBe(true);
    expect(first.equals(Percentage.fromFraction(decimal('0.21')))).toBe(false);
  });
});
