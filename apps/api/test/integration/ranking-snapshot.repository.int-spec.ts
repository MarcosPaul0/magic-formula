import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { toRankingSnapshotReadModel } from '../../src/modules/screening/application/read-models/ranking-snapshot.read-model.js';
import { PrismaRankingSnapshotRepository } from '../../src/modules/screening/infrastructure/persistence/prisma-ranking-snapshot.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { PrismaUnitOfWork } from '../../src/shared/infrastructure/prisma/transaction.js';
import { localDate } from '../builders/dates.js';
import { aRankingSnapshot, rankedCompanies } from '../builders/ranking-snapshot.builder.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

describe('RF-RNK-03 PrismaRankingSnapshotRepository', () => {
  let database: TestDatabase;
  let prisma: PrismaService;
  let repository: PrismaRankingSnapshotRepository;
  let unitOfWork: PrismaUnitOfWork;

  const storedTables = async () => ({
    snapshots: await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
      'SELECT * FROM screening_ranking_snapshot ORDER BY id',
    ),
    companies: await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
      'SELECT * FROM screening_ranked_company ORDER BY snapshot_id, final_position',
    ),
  });

  beforeAll(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
    repository = new PrismaRankingSnapshotRepository(prisma);
    unitOfWork = new PrismaUnitOfWork(prisma);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  it('SNP-02 reads back the saved snapshot with every row, decimal and memory unchanged', async () => {
    const snapshot = aRankingSnapshot({ companies: rankedCompanies('WEGE3', 'VALE3', 'RADL3') });

    const saved = await unitOfWork.run(() => repository.save(snapshot));
    const found = await repository.findByAsOfAndContentHash(snapshot.asOf, snapshot.contentHash);

    expect(saved).toBe(snapshot);
    if (!found) throw new Error('o snapshot deveria ter sido gravado');
    expect(toRankingSnapshotReadModel(found)).toEqual(toRankingSnapshotReadModel(snapshot));
    const { snapshots, companies } = await storedTables();
    expect(snapshots).toHaveLength(1);
    expect(companies.map((row) => [row['final_position'], row['ticker']])).toEqual([
      [1, 'WEGE3'],
      [2, 'VALE3'],
      [3, 'RADL3'],
    ]);
    expect(typeof companies[0]?.['return_on_capital']).toBe('string');
  });

  it('SNP-05 finds nothing for another as-of date or another content hash', async () => {
    const snapshot = aRankingSnapshot();
    await repository.save(snapshot);

    const otherDate = await repository.findByAsOfAndContentHash(localDate('2026-10-29'), 'hash-1');
    const otherHash = await repository.findByAsOfAndContentHash(snapshot.asOf, 'hash-2');

    expect(otherDate).toBeUndefined();
    expect(otherHash).toBeUndefined();
  });

  it('SNP-05 keeps one snapshot when a second one with the same as-of date and hash is saved', async () => {
    await unitOfWork.run(() => repository.save(aRankingSnapshot({ id: 'snapshot-1' })));
    const before = await storedTables();

    const stored = await unitOfWork.run(() =>
      repository.save(aRankingSnapshot({ id: 'snapshot-2' })),
    );

    expect(stored.id).toBe('snapshot-1');
    expect(await storedTables()).toEqual(before);
  });

  it('SNP-07 never changes the stored rows when a snapshot with an existing id is saved again', async () => {
    await repository.save(aRankingSnapshot({ id: 'snapshot-1', contentHash: 'hash-1' }));
    const before = await storedTables();

    const resave = unitOfWork.run(() =>
      repository.save(
        aRankingSnapshot({
          id: 'snapshot-1',
          contentHash: 'hash-2',
          companies: rankedCompanies('PETR4'),
        }),
      ),
    );

    await expect(resave).rejects.toThrow();
    expect(await storedTables()).toEqual(before);
  });
});
