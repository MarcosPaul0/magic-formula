import { describe, expect, it } from 'vitest';

import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import { EqualWeightQuantitySizer } from './equal-weight-quantity.sizer.js';

const TRANCHE_CAPITAL = decimal('20000');

describe('RF-CAR-03 EqualWeightQuantitySizer', () => {
  it('REC-03 suggests floor((capital / size) / price) shares with fractional shares on', () => {
    const suggestion = EqualWeightQuantitySizer.size({
      capital: TRANCHE_CAPITAL,
      count: 6,
      price: decimal('33.40'),
      allowFractionalShares: true,
    });

    expect(suggestion.quantity).toBe(99);
  });

  it('REC-04 suggests a multiple of 100 shares with fractional shares off', () => {
    const suggestion = EqualWeightQuantitySizer.size({
      capital: TRANCHE_CAPITAL,
      count: 6,
      price: decimal('16.50'),
      allowFractionalShares: false,
    });

    expect(suggestion.quantity).toBe(200);
    expect(suggestion.value.toString()).toBe('3300');
  });

  it('REC-04 floors 1.515 round lots to 100 shares instead of rounding them to 200', () => {
    const suggestion = EqualWeightQuantitySizer.size({
      capital: TRANCHE_CAPITAL,
      count: 6,
      price: decimal('22.00'),
      allowFractionalShares: false,
    });

    expect(suggestion.quantity).toBe(100);
    expect(suggestion.value.toString()).toBe('2200');
  });

  it('REC-05 values each stock at quantity × price and leaves capital − Σ value', () => {
    const first = EqualWeightQuantitySizer.size({
      capital: TRANCHE_CAPITAL,
      count: 6,
      price: decimal('46.16'),
      allowFractionalShares: true,
    });
    const second = EqualWeightQuantitySizer.size({
      capital: TRANCHE_CAPITAL,
      count: 6,
      price: decimal('10'),
      allowFractionalShares: true,
    });

    const leftover = EqualWeightQuantitySizer.leftover(TRANCHE_CAPITAL, [
      first.value,
      second.value,
    ]);

    expect(first.value.toString()).toBe('3323.52');
    expect(second.value.toString()).toBe('3330');
    expect(leftover.toString()).toBe('13346.48');
  });

  it('REC-07 suggests 72 shares worth R$ 3,323.52 at R$ 46.16, and 300 at R$ 10.00 in round lots', () => {
    const fractional = EqualWeightQuantitySizer.size({
      capital: TRANCHE_CAPITAL,
      count: 6,
      price: decimal('46.16'),
      allowFractionalShares: true,
    });
    const roundLot = EqualWeightQuantitySizer.size({
      capital: TRANCHE_CAPITAL,
      count: 6,
      price: decimal('10.00'),
      allowFractionalShares: false,
    });

    expect(fractional.quantity).toBe(72);
    expect(fractional.value.toString()).toBe('3323.52');
    expect(roundLot.quantity).toBe(300);
    expect(roundLot.value.toString()).toBe('3000');
  });

  it('REC-14 suggests 0 shares worth R$ 0 when the price is above the capital per stock', () => {
    const suggestion = EqualWeightQuantitySizer.size({
      capital: TRANCHE_CAPITAL,
      count: 6,
      price: decimal('40'),
      allowFractionalShares: false,
    });

    expect(suggestion.quantity).toBe(0);
    expect(suggestion.value.isZero()).toBe(true);
  });
});
