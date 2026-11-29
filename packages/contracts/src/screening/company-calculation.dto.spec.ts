import { describe, expect, it } from 'vitest';

import { CompanyCalculationSchema } from './company-calculation.dto.js';

describe('DET-05 company calculation contracts', () => {
  it('DET-05 requires the snapshot and the company', () => {
    const snapshot = {
      id: 'snapshot-1',
      asOf: '2026-10-30',
      createdAt: '2026-11-04T12:00:00.000Z',
      algorithmVersion: '1.0.0',
      universeSize: 1,
    };

    expect(CompanyCalculationSchema.safeParse({ snapshot }).success).toBe(false);
    expect(CompanyCalculationSchema.safeParse({ snapshot, company: {} }).success).toBe(false);
  });
});
