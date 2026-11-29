import { describe, expect, it } from 'vitest';

import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import {
  EarningsYieldCalculator,
  type EarningsYieldInput,
  type EarningsYieldSettings,
} from './earnings-yield.calculator.js';

const INPUT: EarningsYieldInput = {
  ebitTtm: decimal('122'),
  marketCap: decimal('1000'),
  currentLoans: decimal('100'),
  nonCurrentLoans: decimal('200'),
  cash: decimal('50'),
  financialInvestments: decimal('30'),
  leaseLiabilities: decimal('40'),
  minorityInterest: decimal('80'),
};

const BOOK_SETTINGS: EarningsYieldSettings = {
  includeLeasesInDebt: false,
  includeMinorityInterestInEv: false,
};

/** Só para a asserção: o domínio não arredonda. */
function asPercentageWithTwoDecimals(earningsYield: string | undefined): string {
  return Number(earningsYield).toFixed(4);
}

describe('RF-IND-04 EarningsYieldCalculator', () => {
  it('IND-13 computes the net debt, the enterprise value and the yield', () => {
    const result = EarningsYieldCalculator.calculate(INPUT, BOOK_SETTINGS);

    expect(result.netDebt.toString()).toBe('220');
    expect(result.enterpriseValue.toString()).toBe('1220');
    expect(result.earningsYield?.toString()).toBe('0.1');
  });

  it('IND-13 accepts a negative net debt, which raises the yield', () => {
    const input = { ...INPUT, ebitTtm: decimal('77'), cash: decimal('500') };

    const result = EarningsYieldCalculator.calculate(input, BOOK_SETTINGS);

    expect(result.netDebt.toString()).toBe('-230');
    expect(result.enterpriseValue.toString()).toBe('770');
    expect(result.earningsYield?.toString()).toBe('0.1');
  });

  it('IND-13 leaves the yield undefined when the enterprise value is negative', () => {
    const input = { ...INPUT, marketCap: decimal('100'), cash: decimal('500') };

    const result = EarningsYieldCalculator.calculate(input, BOOK_SETTINGS);

    expect(result.enterpriseValue.toString()).toBe('-130');
    expect(result.earningsYield).toBeUndefined();
  });

  it('IND-13 leaves the yield undefined when the enterprise value is zero', () => {
    const input = { ...INPUT, marketCap: decimal('230'), cash: decimal('500') };

    const result = EarningsYieldCalculator.calculate(input, BOOK_SETTINGS);

    expect(result.enterpriseValue.toString()).toBe('0');
    expect(result.earningsYield).toBeUndefined();
  });

  it('IND-14 adds the lease liabilities only when the parameter is on', () => {
    const settings = { ...BOOK_SETTINGS, includeLeasesInDebt: true };

    const result = EarningsYieldCalculator.calculate(INPUT, settings);

    expect(result.netDebt.toString()).toBe('260');
  });

  it('IND-15 adds the minority interest when the parameter is on', () => {
    const settings = { ...BOOK_SETTINGS, includeMinorityInterestInEv: true };

    const result = EarningsYieldCalculator.calculate(INPUT, settings);

    expect(result.netDebt.toString()).toBe('300');
    expect(result.enterpriseValue.toString()).toBe('1300');
  });

  it('IND-15 counts an absent minority interest as zero', () => {
    const settings = { ...BOOK_SETTINGS, includeMinorityInterestInEv: true };
    const input = { ...INPUT, minorityInterest: undefined };

    const result = EarningsYieldCalculator.calculate(input, settings);

    expect(result.netDebt.toString()).toBe('220');
  });

  it('IND-16 yields 16.67% for companies A and B, with EV 60 and EBIT 10 (book p. 126)', () => {
    const noDebt = {
      ebitTtm: decimal('10'),
      currentLoans: decimal('0'),
      nonCurrentLoans: decimal('0'),
      cash: decimal('0'),
      financialInvestments: decimal('0'),
      leaseLiabilities: decimal('0'),
      minorityInterest: undefined,
    };
    const companyA = { ...noDebt, marketCap: decimal('60') };
    const companyB = { ...noDebt, marketCap: decimal('30'), nonCurrentLoans: decimal('30') };

    const yieldA = EarningsYieldCalculator.calculate(companyA, BOOK_SETTINGS).earningsYield;
    const yieldB = EarningsYieldCalculator.calculate(companyB, BOOK_SETTINGS).earningsYield;

    expect(asPercentageWithTwoDecimals(yieldA?.toString())).toBe('0.1667');
    expect(asPercentageWithTwoDecimals(yieldB?.toString())).toBe('0.1667');
    expect(yieldA?.toString()).toBe('0.1666666666666666666666666666666667');
  });
});
