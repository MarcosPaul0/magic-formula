import { describe, expect, it } from 'vitest';

import { RankingComparisonQuerySchema, RankingComparisonSchema } from './ranking-comparison.dto.js';

const aSummary = {
  id: 'snapshot-1',
  asOf: '2026-10-30',
  createdAt: '2026-11-04T12:00:00.000Z',
  algorithmVersion: '1.0.0',
  universeSize: 2,
};

const aComparison = {
  from: aSummary,
  to: { ...aSummary, id: 'snapshot-2', asOf: '2026-11-03' },
  enteredTopRanked: [{ cnpj: '1', ticker: 'AAAA3', name: 'A', fromPosition: 31, toPosition: 2 }],
  leftTopRanked: [{ cnpj: '2', ticker: 'BBBB3', name: 'B', fromPosition: 3, toPosition: null }],
  movers: [
    { cnpj: '1', ticker: 'AAAA3', name: 'A', fromPosition: 31, toPosition: 2, variation: 29 },
  ],
  onlyInFrom: {
    asOf: '2026-10-30',
    companies: [{ cnpj: '2', ticker: 'BBBB3', name: 'B', fromPosition: 3, toPosition: null }],
  },
  onlyInTo: { asOf: '2026-11-03', companies: [] },
};

describe('CMP-07 ranking comparison contracts', () => {
  it('CMP-07 accepts the comparison computed by the API', () => {
    expect(RankingComparisonSchema.safeParse(aComparison).success).toBe(true);
  });

  it('CMP-02 requires the variation of a mover', () => {
    const movers = [{ cnpj: '1', ticker: 'AAAA3', name: 'A', fromPosition: 31, toPosition: 2 }];

    expect(RankingComparisonSchema.safeParse({ ...aComparison, movers }).success).toBe(false);
  });

  it('CMP-06 requires both ids in the query', () => {
    expect(RankingComparisonQuerySchema.parse({ from: 'a', to: 'b' })).toEqual({
      from: 'a',
      to: 'b',
    });
    expect(RankingComparisonQuerySchema.safeParse({ from: 'a' }).success).toBe(false);
    expect(RankingComparisonQuerySchema.safeParse({ from: '', to: 'b' }).success).toBe(false);
  });
});
