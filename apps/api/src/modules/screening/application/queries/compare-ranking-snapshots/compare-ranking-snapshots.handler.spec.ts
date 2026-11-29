import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import {
  aRankedCompany,
  aRankingSnapshot,
  rankedCompanies,
} from '../../../../../../test/builders/ranking-snapshot.builder.js';
import { InMemoryRankingSnapshotReader } from '../../../../../../test/fakes/in-memory-ranking-snapshot.reader.js';
import { CompareRankingSnapshotsHandler } from './compare-ranking-snapshots.handler.js';

const FROM = aRankingSnapshot({
  id: 'from',
  asOf: localDate('2026-09-30'),
  companies: rankedCompanies('WEGE3', 'VALE3', 'ITUB4'),
});
const TO = aRankingSnapshot({
  id: 'to',
  asOf: localDate('2026-10-30'),
  companies: [
    aRankedCompany({ ticker: 'VALE3', finalPosition: 1 }),
    aRankedCompany({ ticker: 'WEGE3', finalPosition: 2, isTopRanked: false }),
    aRankedCompany({ ticker: 'PETR4', finalPosition: 3 }),
  ],
});

describe('RF-RNK-03 CompareRankingSnapshotsHandler', () => {
  const handler = new CompareRankingSnapshotsHandler(new InMemoryRankingSnapshotReader([FROM, TO]));

  it('CMP-07 compares the two snapshots in the API: Top 30 entries and exits, movers and one-sided companies', async () => {
    const result = await handler.execute({ from: 'from', to: 'to' });

    if (!result.ok) throw result.error;
    const comparison = result.value;
    expect(comparison.from).toEqual(expect.objectContaining({ id: 'from', asOf: '2026-09-30' }));
    expect(comparison.to).toEqual(expect.objectContaining({ id: 'to', asOf: '2026-10-30' }));
    expect(comparison.enteredTopRanked.map(({ ticker }) => ticker)).toEqual(['PETR4']);
    expect(comparison.leftTopRanked.map(({ ticker }) => ticker)).toEqual(['WEGE3', 'ITUB4']);
    expect(comparison.movers).toEqual([
      {
        cnpj: 'cnpj-VALE3',
        ticker: 'VALE3',
        name: 'WEG SA',
        fromPosition: 2,
        toPosition: 1,
        variation: 1,
      },
      expect.objectContaining({ ticker: 'WEGE3', fromPosition: 1, toPosition: 2, variation: -1 }),
    ]);
    expect(comparison.onlyInFrom).toEqual({
      asOf: '2026-09-30',
      companies: [expect.objectContaining({ ticker: 'ITUB4', fromPosition: 3 })],
    });
    expect(comparison.onlyInTo).toEqual({
      asOf: '2026-10-30',
      companies: [expect.objectContaining({ ticker: 'PETR4', toPosition: 3 })],
    });
  });

  it('CMP-06 refuses when the "from" snapshot does not exist', async () => {
    const result = await handler.execute({ from: 'missing', to: 'to' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('RANKING_SNAPSHOT_NOT_FOUND');
    expect(result.error.message).toContain('missing');
  });

  it('CMP-06 refuses when the "to" snapshot does not exist', async () => {
    const result = await handler.execute({ from: 'from', to: 'missing' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('RANKING_SNAPSHOT_NOT_FOUND');
    expect(result.error.message).toContain('missing');
  });
});
