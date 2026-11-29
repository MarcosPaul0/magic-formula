import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { GetDataStatusHandler } from '../../src/modules/market-data/application/queries/get-data-status/get-data-status.handler.js';
import { ListDataImportsHandler } from '../../src/modules/market-data/application/queries/list-data-imports/list-data-imports.handler.js';
import { DataImport } from '../../src/modules/market-data/domain/model/data-import.aggregate.js';
import type { ImportSource } from '../../src/modules/market-data/domain/value-objects/import-source.vo.js';
import { PrismaDataImportRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-data-import.repository.js';
import { PrismaDataImportHistoryReader } from '../../src/modules/market-data/infrastructure/persistence/prisma-data-import-history.reader.js';
import { PrismaDataStatusReader } from '../../src/modules/market-data/infrastructure/persistence/prisma-data-status.reader.js';
import { PrismaFinancialStatementRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-financial-statement.repository.js';
import { PrismaMarketRecordsRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { localDate } from '../builders/dates.js';
import { aFinancialStatement } from '../builders/financial-statement.builder.js';
import { aQuote } from '../builders/market-records.builder.js';
import { FixedClock } from '../fakes/fixed-clock.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

describe('Data status and history readers', () => {
  let database: TestDatabase;
  let prisma: PrismaService;

  const storeImport = async (
    id: string,
    source: ImportSource,
    importedAt: string,
    result: 'SUCCEEDED' | 'FAILED' | 'SKIPPED' = 'SUCCEEDED',
  ) => {
    const dataImport = DataImport.start({
      id,
      source,
      fileName: `${id}.zip`,
      sha256: `hash-${id}`,
      importedAt: new Date(importedAt),
      parserVersion: 'parser@1',
    });
    if (result === 'SUCCEEDED') dataImport.succeed(10);
    if (result === 'FAILED') dataImport.fail('Layout mudou');
    if (result === 'SKIPPED') dataImport.skip();
    await new PrismaDataImportRepository(prisma).save(dataImport);
  };

  const statusToday = (today: string) =>
    new GetDataStatusHandler(
      new PrismaDataStatusReader(prisma),
      new FixedClock(localDate(today)),
    ).execute();

  beforeAll(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  describe('PrismaDataStatusReader', () => {
    it('REG-05 reports an empty database', async () => {
      expect((await statusToday('2026-10-30')).isEmpty).toBe(true);
    });

    it('REG-02 reads the last session, the last statement received and the last cadastre import', async () => {
      const records = new PrismaMarketRecordsRepository(prisma);
      await records.saveQuotes([aQuote('2026-10-20'), aQuote('2026-10-29')]);
      await new PrismaFinancialStatementRepository(prisma).saveAll([
        aFinancialStatement().withVersion(1).withReceivedAt('2026-05-10').build(),
        aFinancialStatement().withVersion(2).withReceivedAt('2026-08-12').build(),
      ]);
      await storeImport('old', 'CVM_COMPANIES', '2026-10-01T12:00:00.000Z');
      await storeImport('new', 'CVM_COMPANIES', '2026-10-24T12:00:00.000Z');
      await storeImport('failed', 'CVM_COMPANIES', '2026-10-29T12:00:00.000Z', 'FAILED');
      await storeImport('itr', 'CVM_QUARTERLY', '2026-08-20T12:00:00.000Z');

      expect(await statusToday('2026-10-30')).toEqual({
        isEmpty: false,
        lastSession: '2026-10-29',
        lastStatementReceivedAt: '2026-08-12',
        lastCadastreImportDate: '2026-10-24',
        isQuotesStale: false,
        isStatementsStale: false,
      });
    });

    it('REG-04 counts only completed statement imports, on the date of the B3 time zone', async () => {
      await new PrismaMarketRecordsRepository(prisma).saveQuotes([aQuote('2026-10-29')]);
      // 14/08 às 23h30 em São Paulo ainda não é depois do prazo de 14/08.
      await storeImport('itr', 'CVM_QUARTERLY', '2026-08-15T02:30:00.000Z');
      await storeImport('failed', 'CVM_ANNUAL', '2026-09-01T12:00:00.000Z', 'FAILED');
      await storeImport('cad', 'CVM_COMPANIES', '2026-09-01T12:00:00.000Z');

      expect((await statusToday('2026-10-30')).isStatementsStale).toBe(true);
    });

    it('REG-04 clears the statement alert with an import after the deadline', async () => {
      await new PrismaMarketRecordsRepository(prisma).saveQuotes([aQuote('2026-10-29')]);
      await storeImport('dfp', 'CVM_ANNUAL', '2026-08-15T12:00:00.000Z');

      expect((await statusToday('2026-10-30')).isStatementsStale).toBe(false);
    });
  });

  describe('REG-10 PrismaDataImportHistoryReader', () => {
    const list = (page: number) =>
      new ListDataImportsHandler(new PrismaDataImportHistoryReader(prisma)).execute({ page });

    it('lists newest first in pages of 20, with a fixed order for the same instant', async () => {
      for (let index = 0; index < 22; index += 1) {
        const id = `import-${String(index).padStart(2, '0')}`;
        const minutes = String(index < 21 ? index : 20).padStart(2, '0');
        await storeImport(id, 'B3_QUOTES', `2026-10-30T10:${minutes}:00.000Z`);
      }

      const first = await list(1);
      const second = await list(2);

      expect(first.items).toHaveLength(20);
      expect(first.items.slice(0, 3).map((item) => item.id)).toEqual([
        'import-21',
        'import-20',
        'import-19',
      ]);
      expect(second.items.map((item) => item.id)).toEqual(['import-01', 'import-00']);
      expect(second).toMatchObject({ page: 2, pageSize: 20, totalItems: 22, totalPages: 2 });
    });

    it('REG-01 answers every field of a record', async () => {
      await storeImport('failed', 'B3_QUOTES', '2026-10-30T10:00:00.000Z', 'FAILED');

      const { items } = await list(1);

      expect(items).toEqual([
        {
          id: 'failed',
          source: 'B3_QUOTES',
          fileName: 'failed.zip',
          sha256: 'hash-failed',
          importedAt: new Date('2026-10-30T10:00:00.000Z'),
          recordCount: 0,
          parserVersion: 'parser@1',
          result: 'FAILED',
          errorMessage: 'Layout mudou',
        },
      ]);
    });
  });
});
