import { describe, expect, it } from 'vitest';

import { PositionHistorySchema } from './position-history.dto.js';

const ranked = {
  snapshotId: 'snapshot-1',
  asOf: '2026-10-30',
  createdAt: '2026-11-04T12:00:00.000Z',
  isRanked: true,
  finalPosition: 4,
  decile: 1,
  isTopRanked: true,
};

describe('HIS-01 position history contracts', () => {
  it('HIS-01 accepts a ranked entry, and HIS-02 one outside the ranking', () => {
    const outside = { ...ranked, isRanked: false, finalPosition: null, decile: null };

    expect(
      PositionHistorySchema.safeParse([ranked, { ...outside, isTopRanked: false }]).success,
    ).toBe(true);
  });

  it('HIS-01 refuses a decile outside 1..10', () => {
    expect(PositionHistorySchema.safeParse([{ ...ranked, decile: 11 }]).success).toBe(false);
  });
});
