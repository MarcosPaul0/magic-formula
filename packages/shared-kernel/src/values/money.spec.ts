import { describe, expect, it } from 'vitest';

import { Decimal } from './decimal.js';
import { Money } from './money.js';

function decimal(value: string): Decimal {
  const result = Decimal.fromString(value);
  if (!result.ok) throw new Error(`invalid test fixture: ${value}`);
  return result.value;
}

function brl(amount: string): Money {
  return Money.brl(decimal(amount));
}

describe('KERN-11 Money', () => {
  it('holds an amount in BRL', () => {
    const money = brl('46.16');

    expect(money.amount.toString()).toBe('46.16');
    expect(money.currency).toBe('BRL');
  });

  it('adds into a Money with the exact amount', () => {
    const sum = brl('0.1').plus(brl('0.2'));

    expect(sum).toBeInstanceOf(Money);
    expect(sum.amount.toString()).toBe('0.3');
    expect(sum.currency).toBe('BRL');
  });

  it('subtracts into a Money with the exact amount', () => {
    const difference = brl('100.10').minus(brl('0.20'));

    expect(difference).toBeInstanceOf(Money);
    expect(difference.amount.toString()).toBe('99.9');
  });

  it('multiplies by a Decimal into a Money with the exact amount', () => {
    const total = brl('46.16').times(decimal('1.1'));

    expect(total).toBeInstanceOf(Money);
    expect(total.amount.toString()).toBe('50.776');
  });

  it('equals another Money with the same amount by value', () => {
    expect(brl('10.0').equals(brl('10'))).toBe(true);
    expect(brl('10').equals(brl('10.01'))).toBe(false);
  });
});
