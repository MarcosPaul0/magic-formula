import { describe, expect, it } from 'vitest';

import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import { ShareCountJumpPolicy } from './share-count-jump.policy.js';

function isSuspect(reported: string, previous: string): boolean {
  return ShareCountJumpPolicy.isSuspect({
    reportedShares: decimal(reported),
    previousShares: decimal(previous),
  });
}

describe('AD-010 ShareCountJumpPolicy', () => {
  it('IND-18 marks exactly 3 times the previous total', () => {
    expect(isSuspect('300', '100')).toBe(true);
  });

  it('IND-18 does not mark just below 3 times', () => {
    expect(isSuspect('299.99', '100')).toBe(false);
  });

  it('IND-18 marks exactly 1/3 of the previous total', () => {
    expect(isSuspect('100', '300')).toBe(true);
  });

  it('IND-18 does not mark just above 1/3', () => {
    expect(isSuspect('100.01', '300')).toBe(false);
  });

  it('IND-18 marks the LAVV3 jump', () => {
    expect(isSuspect('1954343520', '195434352')).toBe(true);
  });

  it('IND-18 does not mark an unchanged total', () => {
    expect(isSuspect('100', '100')).toBe(false);
  });

  it('IND-18 does not mark when the previous total is zero', () => {
    expect(isSuspect('100', '0')).toBe(false);
  });
});
