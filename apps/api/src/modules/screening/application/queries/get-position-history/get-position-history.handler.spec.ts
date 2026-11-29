import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import {
  aRankedCompany,
  aRankingSnapshot,
  rankedCompanies,
} from '../../../../../../test/builders/ranking-snapshot.builder.js';
import { InMemoryRankingSnapshotReader } from '../../../../../../test/fakes/in-memory-ranking-snapshot.reader.js';
import { GetPositionHistoryHandler } from './get-position-history.handler.js';

const OCTOBER_EARLY = aRankingSnapshot({
  id: 'oct-30-early',
  asOf: localDate('2026-10-30'),
  createdAt: new Date('2026-10-30T10:00:00.000Z'),
  companies: [
    aRankedCompany({ ticker: 'VALE3', finalPosition: 1 }),
    aRankedCompany({
      ticker: 'WEGE3',
      positions: { rocPosition: 3, eyPosition: 1, combinedRank: 4, finalPosition: 2, decile: 10 },
      isTopRanked: false,
    }),
  ],
});
const OCTOBER_LATE = aRankingSnapshot({
  id: 'oct-30-late',
  asOf: localDate('2026-10-30'),
  createdAt: new Date('2026-10-31T10:00:00.000Z'),
  companies: rankedCompanies('VALE3'),
});
const SEPTEMBER = aRankingSnapshot({
  id: 'sep-30',
  asOf: localDate('2026-09-30'),
  createdAt: new Date('2026-11-01T10:00:00.000Z'),
  companies: rankedCompanies('WEGE3', 'VALE3'),
});

describe('RF-RNK-04 GetPositionHistoryHandler', () => {
  const handler = new GetPositionHistoryHandler(
    new InMemoryRankingSnapshotReader([SEPTEMBER, OCTOBER_EARLY, OCTOBER_LATE]),
  );

  it('HIS-01 returns as-of date, creation date, final position, decile and Top 30 per snapshot', async () => {
    const history = await handler.execute({ ticker: 'WEGE3' });

    expect(history).toContainEqual({
      snapshotId: 'oct-30-early',
      asOf: '2026-10-30',
      createdAt: '2026-10-30T10:00:00.000Z',
      isRanked: true,
      finalPosition: 2,
      decile: 10,
      isTopRanked: false,
    });
    expect(history).toContainEqual({
      snapshotId: 'sep-30',
      asOf: '2026-09-30',
      createdAt: '2026-11-01T10:00:00.000Z',
      isRanked: true,
      finalPosition: 1,
      decile: 1,
      isTopRanked: true,
    });
  });

  it('HIS-02 keeps a snapshot without the company as an entry outside the ranking', async () => {
    const history = await handler.execute({ ticker: 'WEGE3' });

    expect(history).toHaveLength(3);
    expect(history.find(({ snapshotId }) => snapshotId === 'oct-30-late')).toEqual({
      snapshotId: 'oct-30-late',
      asOf: '2026-10-30',
      createdAt: '2026-10-31T10:00:00.000Z',
      isRanked: false,
      finalPosition: undefined,
      decile: undefined,
      isTopRanked: false,
    });
  });

  it('HIS-03 orders by as-of date descending, then by creation date descending', async () => {
    const history = await handler.execute({ ticker: 'WEGE3' });

    expect(history.map(({ snapshotId }) => snapshotId)).toEqual([
      'oct-30-late',
      'oct-30-early',
      'sep-30',
    ]);
  });

  it('HIS-01 returns an empty history when no ranking was calculated', async () => {
    const history = await new GetPositionHistoryHandler(
      new InMemoryRankingSnapshotReader(),
    ).execute({ ticker: 'WEGE3' });

    expect(history).toEqual([]);
  });
});
