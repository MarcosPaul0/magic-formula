import { describe, expect, it } from 'vitest';

import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import { type ShareScaleInput, ShareScalePolicy } from './share-scale.policy.js';

const INPUT: ShareScaleInput = {
  marketCap: decimal('1000'),
  equity: decimal('1000'),
  reportedShares: decimal('100'),
  averageDailyQuantity: decimal('0'),
};

function decide(overrides: Partial<ShareScaleInput>) {
  const scale = ShareScalePolicy.decide({ ...INPUT, ...overrides });
  return { multiplier: scale.shareMultiplier.toString(), isInferred: scale.isShareCountInferred };
}

const INFERRED = { multiplier: '1000', isInferred: true };
const AS_REPORTED = { multiplier: '1', isInferred: false };

describe('AD-005 ShareScalePolicy', () => {
  it('IND-11 multiplies by 1000 when market cap over equity is below 0.03', () => {
    expect(decide({ marketCap: decimal('29.99') })).toEqual(INFERRED);
  });

  it('IND-11 keeps the shares when the ratio is exactly 0.03', () => {
    expect(decide({ marketCap: decimal('30') })).toEqual(AS_REPORTED);
  });

  it('IND-11 keeps the shares when the ratio is above 0.03', () => {
    expect(decide({ marketCap: decimal('30.01') })).toEqual(AS_REPORTED);
  });

  it('IND-11 ignores the traded quantity when the equity is positive', () => {
    expect(decide({ averageDailyQuantity: decimal('999') })).toEqual(AS_REPORTED);
  });

  it.each(['0', '-500'])(
    'IND-12 multiplies by 1000 when the equity is %s and the traded quantity exceeds the shares',
    (equity) => {
      const scale = decide({ equity: decimal(equity), averageDailyQuantity: decimal('101') });

      expect(scale).toEqual(INFERRED);
    },
  );

  it('IND-12 keeps the shares when the traded quantity equals the total', () => {
    const scale = decide({ equity: decimal('-500'), averageDailyQuantity: decimal('100') });

    expect(scale).toEqual(AS_REPORTED);
  });

  it('IND-12 ignores the ratio when the equity is not positive', () => {
    const scale = decide({ equity: decimal('-500'), marketCap: decimal('0.01') });

    expect(scale).toEqual(AS_REPORTED);
  });

  it('keeps the shares of a company with non-positive equity and no trades in the window', () => {
    const scale = decide({ equity: decimal('0'), averageDailyQuantity: decimal('0') });

    expect(scale).toEqual(AS_REPORTED);
  });
});
