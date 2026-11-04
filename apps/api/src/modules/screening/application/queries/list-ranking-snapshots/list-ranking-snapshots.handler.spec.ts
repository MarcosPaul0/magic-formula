import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import {
  aRankingSnapshot,
  rankedCompanies,
} from '../../../../../../test/builders/ranking-snapshot.builder.js';
import { InMemoryRankingSnapshotReader } from '../../../../../../test/fakes/in-memory-ranking-snapshot.reader.js';
import { ListRankingSnapshotsHandler } from './list-ranking-snapshots.handler.js';

describe('RF-RNK-03 ListRankingSnapshotsHandler', () => {
  it('SNP-12 lists snapshots from the newest to the oldest creation date with their summary', async () => {
    const reader = new InMemoryRankingSnapshotReader([
      aRankingSnapshot({ id: 'old', createdAt: new Date('2026-10-01T10:00:00.000Z') }),
      aRankingSnapshot({
        id: 'new',
        asOf: localDate('2026-10-29'),
        createdAt: new Date('2026-10-31T10:00:00.000Z'),
        companies: rankedCompanies('WEGE3'),
      }),
      aRankingSnapshot({ id: 'middle', createdAt: new Date('2026-10-15T10:00:00.000Z') }),
    ]);

    const summaries = await new ListRankingSnapshotsHandler(reader).execute();

    expect(summaries).toEqual([
      {
        id: 'new',
        asOf: '2026-10-29',
        createdAt: '2026-10-31T10:00:00.000Z',
        algorithmVersion: '1.0.0',
        universeSize: 1,
      },
      expect.objectContaining({ id: 'middle', universeSize: 2 }),
      expect.objectContaining({ id: 'old', createdAt: '2026-10-01T10:00:00.000Z' }),
    ]);
  });

  it('SNP-12 returns an empty list when no ranking was calculated', async () => {
    const summaries = await new ListRankingSnapshotsHandler(
      new InMemoryRankingSnapshotReader(),
    ).execute();

    expect(summaries).toEqual([]);
  });
});
