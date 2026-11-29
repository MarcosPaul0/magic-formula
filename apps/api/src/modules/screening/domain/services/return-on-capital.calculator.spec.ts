import { describe, expect, it } from 'vitest';

import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import { workingCapitalPolicyFor } from '../policies/working-capital.policy.js';
import {
  ReturnOnCapitalCalculator,
  type ReturnOnCapitalInput,
} from './return-on-capital.calculator.js';

const INPUT: ReturnOnCapitalInput = {
  ebitTtm: decimal('150'),
  currentAssets: decimal('1000'),
  cash: decimal('100'),
  financialInvestments: decimal('50'),
  currentLiabilities: decimal('600'),
  currentLoans: decimal('200'),
  fixedAssets: decimal('300'),
};

/** AC 500 − CX 100 − AF 50 = 350; PC 900 − EF_CP 100 = 800; CGL = −450. */
const NEGATIVE_WORKING_CAPITAL: ReturnOnCapitalInput = {
  ...INPUT,
  currentAssets: decimal('500'),
  currentLiabilities: decimal('900'),
  currentLoans: decimal('100'),
};

const FLOOR = workingCapitalPolicyFor({ floorNegativeWorkingCapital: true });
const RAW = workingCapitalPolicyFor({ floorNegativeWorkingCapital: false });

describe('RF-IND-02 ReturnOnCapitalCalculator', () => {
  it('IND-06 computes the net working capital and the tangible capital', () => {
    const result = ReturnOnCapitalCalculator.calculate(INPUT, FLOOR);

    expect(result.netWorkingCapital.toString()).toBe('450');
    expect(result.tangibleCapital.toString()).toBe('750');
  });

  it('IND-06 floors a negative working capital at zero', () => {
    const result = ReturnOnCapitalCalculator.calculate(NEGATIVE_WORKING_CAPITAL, FLOOR);

    expect(result.netWorkingCapital.toString()).toBe('-450');
    expect(result.tangibleCapital.toString()).toBe('300');
    expect(result.returnOnCapital?.toString()).toBe('0.5');
  });

  it('IND-06 ignores the intangible assets', () => {
    const withIntangible = { ...INPUT, intangibleAssets: decimal('9999') };

    const result = ReturnOnCapitalCalculator.calculate(withIntangible, FLOOR);

    expect(result.tangibleCapital.toString()).toBe('750');
  });

  it('IND-07 keeps the negative working capital when the floor is off', () => {
    const input = {
      ...NEGATIVE_WORKING_CAPITAL,
      ebitTtm: decimal('110'),
      fixedAssets: decimal('1000'),
    };

    const result = ReturnOnCapitalCalculator.calculate(input, RAW);

    expect(result.tangibleCapital.toString()).toBe('550');
    expect(result.returnOnCapital?.toString()).toBe('0.2');
  });

  it('IND-07 leaves the return undefined when the raw tangible capital is negative', () => {
    const result = ReturnOnCapitalCalculator.calculate(NEGATIVE_WORKING_CAPITAL, RAW);

    expect(result.tangibleCapital.toString()).toBe('-150');
    expect(result.returnOnCapital).toBeUndefined();
  });

  it('IND-08 divides the EBIT by the tangible capital', () => {
    const result = ReturnOnCapitalCalculator.calculate(INPUT, FLOOR);

    expect(result.returnOnCapital?.toString()).toBe('0.2');
  });

  it('IND-08 does not round the result', () => {
    const input = { ...INPUT, ebitTtm: decimal('250') };

    const result = ReturnOnCapitalCalculator.calculate(input, FLOOR);

    expect(result.returnOnCapital?.toString()).toBe('0.3333333333333333333333333333333333');
  });

  it('IND-08 keeps a negative EBIT in the return', () => {
    const input = { ...INPUT, ebitTtm: decimal('-150') };

    const result = ReturnOnCapitalCalculator.calculate(input, FLOOR);

    expect(result.returnOnCapital?.toString()).toBe('-0.2');
  });

  it('IND-08 leaves the return undefined when the tangible capital is zero', () => {
    const input = { ...NEGATIVE_WORKING_CAPITAL, fixedAssets: decimal('0') };

    const result = ReturnOnCapitalCalculator.calculate(input, FLOOR);

    expect(result.tangibleCapital.toString()).toBe('0');
    expect(result.returnOnCapital).toBeUndefined();
  });
});
