import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  toRankingSnapshotReadModel,
  toRankingSnapshotSummaryReadModel,
} from '../../src/modules/screening/application/read-models/ranking-snapshot.read-model.js';
import type { RankingSnapshot } from '../../src/modules/screening/domain/model/ranking-snapshot.aggregate.js';
import { PrismaRankingSnapshotReader } from '../../src/modules/screening/infrastructure/persistence/prisma-ranking-snapshot.reader.js';
import { PrismaRankingSnapshotRepository } from '../../src/modules/screening/infrastructure/persistence/prisma-ranking-snapshot.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { localDate } from '../builders/dates.js';
import { aRankingSnapshot, rankedCompanies } from '../builders/ranking-snapshot.builder.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

function snapshotOf(id: string, asOf: string, createdAt: string, ...tickers: string[]) {
  return aRankingSnapshot({
    id,
    asOf: localDate(asOf),
    contentHash: `hash-${id}`,
    createdAt: new Date(createdAt),
    companies: rankedCompanies(...tickers),
  });
}

describe('RF-RNK-03 PrismaRankingSnapshotReader', () => {
  let database: TestDatabase;
  let prisma: PrismaService;
  let reader: PrismaRankingSnapshotReader;
  let repository: PrismaRankingSnapshotRepository;

  // Gravados fora de ordem: quem ordena é o SQL.
  const OLD = snapshotOf('old', '2026-09-30', '2026-10-01T10:00:00.000Z', 'WEGE3', 'VALE3');
  const NEWEST = snapshotOf('newest', '2026-09-30', '2026-10-31T10:00:00.000Z', 'VALE3');
  const MIDDLE = snapshotOf('middle', '2026-10-30', '2026-10-30T10:00:00.000Z', 'VALE3', 'WEGE3');

  const saveAll = async (...snapshots: readonly RankingSnapshot[]) => {
    for (const snapshot of snapshots) await repository.save(snapshot);
  };

  beforeAll(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
    reader = new PrismaRankingSnapshotReader(prisma);
    repository = new PrismaRankingSnapshotRepository(prisma);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  it('SNP-12 lists the snapshots from the newest to the oldest creation date with their summary', async () => {
    await saveAll(OLD, NEWEST, MIDDLE);

    const listed = await reader.list();

    expect(listed).toEqual([
      {
        id: 'newest',
        asOf: '2026-09-30',
        createdAt: '2026-10-31T10:00:00.000Z',
        algorithmVersion: '1.0.0',
        universeSize: 1,
      },
      {
        id: 'middle',
        asOf: '2026-10-30',
        createdAt: '2026-10-30T10:00:00.000Z',
        algorithmVersion: '1.0.0',
        universeSize: 2,
      },
      {
        id: 'old',
        asOf: '2026-09-30',
        createdAt: '2026-10-01T10:00:00.000Z',
        algorithmVersion: '1.0.0',
        universeSize: 2,
      },
    ]);
  });

  it('SNP-12 lists nothing when no snapshot was calculated', async () => {
    const listed = await reader.list();

    expect(listed).toEqual([]);
  });

  it('SNP-13 reads a snapshot by id with its rows in final position order', async () => {
    await saveAll(OLD, MIDDLE);

    const found = await reader.findById('middle');
    const missing = await reader.findById('unknown');

    expect(found).toEqual(toRankingSnapshotReadModel(MIDDLE));
    expect(found?.companies.map(({ ticker }) => ticker)).toEqual(['VALE3', 'WEGE3']);
    expect(missing).toBeUndefined();
  });

  it('WEB-01 reads the snapshot with the newest creation date as the latest', async () => {
    await saveAll(OLD, NEWEST, MIDDLE);

    const latest = await reader.findLatest();

    expect(latest).toEqual(toRankingSnapshotReadModel(NEWEST));
  });

  it('WEB-01 finds no latest snapshot when none was calculated', async () => {
    const latest = await reader.findLatest();

    expect(latest).toBeUndefined();
  });

  it('DET-05 reads one company with the snapshot it came from', async () => {
    await saveAll(OLD, MIDDLE);

    const found = await reader.findCompany('middle', 'WEGE3');

    expect(found).toEqual({
      snapshot: toRankingSnapshotSummaryReadModel(MIDDLE),
      company: toRankingSnapshotReadModel(MIDDLE).companies[1],
    });
    expect(found?.company.finalPosition).toBe(2);
  });

  it('DET-08 finds no company for a ticker outside the snapshot or an unknown snapshot', async () => {
    await saveAll(NEWEST);

    const outside = await reader.findCompany('newest', 'WEGE3');
    const unknown = await reader.findCompany('unknown', 'VALE3');

    expect(outside).toBeUndefined();
    expect(unknown).toBeUndefined();
  });

  it('HIS-03 orders the history by as-of date descending and then by creation date descending', async () => {
    await saveAll(OLD, NEWEST, MIDDLE);

    const history = await reader.positionHistory('WEGE3');

    expect(history).toEqual([
      {
        snapshotId: 'middle',
        asOf: '2026-10-30',
        createdAt: '2026-10-30T10:00:00.000Z',
        isRanked: true,
        finalPosition: 2,
        decile: 1,
        isTopRanked: true,
      },
      {
        snapshotId: 'newest',
        asOf: '2026-09-30',
        createdAt: '2026-10-31T10:00:00.000Z',
        isRanked: false,
        finalPosition: undefined,
        decile: undefined,
        isTopRanked: false,
      },
      {
        snapshotId: 'old',
        asOf: '2026-09-30',
        createdAt: '2026-10-01T10:00:00.000Z',
        isRanked: true,
        finalPosition: 1,
        decile: 1,
        isTopRanked: true,
      },
    ]);
  });
});
