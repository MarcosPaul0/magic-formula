import { describe, expect, it } from 'vitest';

import {
  aRankingSnapshot,
  rankedCompanies,
} from '../../../../../../test/builders/ranking-snapshot.builder.js';
import { InMemoryRankingSnapshotReader } from '../../../../../../test/fakes/in-memory-ranking-snapshot.reader.js';
import { GetCompanyCalculationHandler } from './get-company-calculation.handler.js';

const OLDER = aRankingSnapshot({
  id: 'older',
  createdAt: new Date('2026-10-01T10:00:00.000Z'),
  companies: rankedCompanies('VALE3', 'WEGE3'),
});
const LATEST = aRankingSnapshot({
  id: 'latest',
  createdAt: new Date('2026-10-31T10:00:00.000Z'),
  companies: rankedCompanies('WEGE3', 'VALE3'),
});

describe('RF-IND-05 GetCompanyCalculationHandler', () => {
  const handler = new GetCompanyCalculationHandler(
    new InMemoryRankingSnapshotReader([OLDER, LATEST]),
  );

  it('DET-05 returns the calculation memory of the company in the requested snapshot', async () => {
    const result = await handler.execute({ ticker: 'WEGE3', snapshotId: 'older' });

    if (!result.ok) throw result.error;
    expect(result.value.snapshot).toEqual({
      id: 'older',
      asOf: '2026-10-30',
      createdAt: '2026-10-01T10:00:00.000Z',
      algorithmVersion: '1.0.0',
      universeSize: 2,
    });
    expect(result.value.company.ticker).toBe('WEGE3');
    expect(result.value.company.finalPosition).toBe(2);
    expect(result.value.company.memory.positions.finalPosition).toBe(2);
    expect(result.value.company.memory.ebitTerms.map(({ term }) => term)).toEqual([
      'ebitYtd',
      'ebitAnnual',
      'ebitPreviousYtd',
    ]);
  });

  it('DET-06 uses the most recent snapshot when none is given', async () => {
    const result = await handler.execute({ ticker: 'WEGE3' });

    if (!result.ok) throw result.error;
    expect(result.value.snapshot.id).toBe('latest');
    expect(result.value.company.finalPosition).toBe(1);
  });

  it('DET-08 refuses a ticker that is not in the snapshot', async () => {
    const result = await handler.execute({ ticker: 'PETR4', snapshotId: 'latest' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('RANKED_COMPANY_NOT_FOUND');
    expect(result.error.message).toBe(
      'A empresa PETR4 está fora deste ranking. Volte ao ranking e escolha uma empresa da lista.',
    );
  });

  it('DET-08 refuses an unknown snapshot', async () => {
    const result = await handler.execute({ ticker: 'WEGE3', snapshotId: 'missing' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('RANKING_SNAPSHOT_NOT_FOUND');
  });

  it('DET-06 refuses when no snapshot was calculated yet', async () => {
    const result = await new GetCompanyCalculationHandler(
      new InMemoryRankingSnapshotReader(),
    ).execute({ ticker: 'WEGE3' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('RANKING_SNAPSHOT_NOT_FOUND');
  });
});
