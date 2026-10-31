import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { type Clock, Decimal, type LocalDate, Percentage } from '@mf/shared-kernel';

import type { TickerListing } from '../../src/modules/market-data/domain/model/ticker-listing.entity.js';
import { compoundDailyRates } from '../../src/modules/market-data/domain/services/compound-daily-rates.service.js';
import type { ImportSource } from '../../src/modules/market-data/domain/value-objects/import-source.vo.js';
import type { Quote } from '../../src/modules/market-data/domain/value-objects/quote.vo.js';
import { PrismaMarketRecordsRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { aQuoteRecord, buildCotahistZip } from '../builders/cotahist.builder.js';
import {
  aDreRow,
  anIndexRow,
  buildCvmStatementZip,
} from '../builders/cvm-statement-zip.builder.js';
import { localDate } from '../builders/dates.js';
import { anFcaRow, buildFcaZip } from '../builders/fca-zip.builder.js';
import { fixturePath } from '../builders/fixtures.js';
import { buildSectorWorkbook, SECTOR_HEADER_ROW } from '../builders/sector-workbook.builder.js';
import { removeTempFiles, writeTempFile } from '../builders/temp-file.js';
import { FixedClock } from '../fakes/fixed-clock.js';
import { InMemoryImportLogger } from '../fakes/in-memory-import-logger.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';
import { clearMarketDataTables, dumpBusinessTables } from './support/market-data-tables.js';
import { createRealImportFile } from './support/real-import-file.js';

const NOW = new Date('2026-10-30T10:00:00.000Z');
/** Spec: valor oficial da série SGS 4391 em set/2026, em %. */
const OFFICIAL_SGS_4391_PERCENT = 1.08;

const ALL_FIXTURES: readonly (readonly [ImportSource, string, string])[] = [
  ['CVM_COMPANIES', 'cad_cia_aberta.csv', 'cvm/cad_cia_aberta.csv'],
  ['CVM_TICKERS', 'fca_cia_aberta_2026.zip', 'cvm/fca_cia_aberta_2026.zip'],
  ['CVM_QUARTERLY', 'itr_cia_aberta_2026.zip', 'cvm/itr_cia_aberta_2026.zip'],
  ['CVM_ANNUAL', 'dfp_cia_aberta_2025.zip', 'cvm/dfp_cia_aberta_2025.zip'],
  ['B3_QUOTES', 'COTAHIST_D27102026.ZIP', 'b3/COTAHIST_D27102026.ZIP'],
  ['B3_IBOVESPA', 'ibov2025.csv', 'b3/ibov2025.csv'],
  ['B3_SECTORS', 'ClassifSetorial.zip', 'b3/ClassifSetorial.zip'],
  ['BCB_CDI', 'sgs-12-cdi.json', 'bcb/sgs-12-2026-09.json'],
];

/** Cada leitura avança 250 ms, para a duração do log ter valor conhecido. */
class TickingClock implements Clock {
  private ticks = 0;

  today(): LocalDate {
    return localDate('2026-10-30');
  }

  now(): Date {
    const instant = new Date(NOW.getTime() + this.ticks * 250);
    this.ticks += 1;
    return instant;
  }
}

/** Grava as cotações e então falha, ainda dentro da transação. */
class FailingAfterWriteRepository extends PrismaMarketRecordsRepository {
  override async saveQuotes(quotes: readonly Quote[]): Promise<void> {
    await super.saveQuotes(quotes);
    throw new Error('disco cheio');
  }
}

class FailingTickerWriteRepository extends PrismaMarketRecordsRepository {
  override async saveTickerListings(listings: readonly TickerListing[]): Promise<void> {
    await super.saveTickerListings(listings);
    throw new Error('disco cheio');
  }
}

describe('ImportFileUseCase', () => {
  let database: TestDatabase;
  let prisma: PrismaService;
  const clock = new FixedClock(localDate('2026-10-30'), NOW);

  const seedQuote = () => {
    const importFile = createRealImportFile(prisma, { clock });
    return importFile.execute({
      source: 'B3_QUOTES',
      filePath: fixturePath('b3/COTAHIST_D27102026.ZIP'),
      fileName: 'COTAHIST_D27102026.ZIP',
    });
  };

  const importAllFixtures = async () => {
    const importFile = createRealImportFile(prisma, { clock });
    for (const [source, fileName, fixture] of ALL_FIXTURES) {
      const result = await importFile.execute({
        source,
        fileName,
        filePath: fixturePath(fixture),
      });
      expect(result.ok, fileName).toBe(true);
    }
  };

  beforeAll(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterEach(async () => {
    await removeTempFiles();
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  it('stores the DoD values through the single write path', async () => {
    await importAllFixtures();

    const quote = await prisma.dailyQuote.findUnique({
      where: { ticker_sessionDate: { ticker: 'WEGE3', sessionDate: '2026-10-27' } },
    });
    expect(quote).toMatchObject({ close: '46.16', volume: '1003920441' });
    const line = await prisma.statementLine.findFirst({
      where: {
        cnpj: '84429695000111',
        type: 'QUARTERLY',
        referenceDate: '2026-06-30',
        scope: 'CONSOLIDATED',
        accountCode: '3.05',
        periodOrder: 'LATEST',
        periodStart: '2026-01-01',
        periodEnd: '2026-06-30',
      },
    });
    expect(line?.value).toBe('3805395000');
    expect(await prisma.company.count()).toBeGreaterThan(0);
    expect(await prisma.tickerListing.count()).toBeGreaterThan(0);
    expect(await prisma.sectorClassification.count()).toBeGreaterThan(0);
    expect(await prisma.benchmarkPoint.count({ where: { benchmark: 'CDI' } })).toBeGreaterThan(0);
    expect(await prisma.benchmarkPoint.count({ where: { benchmark: 'IBOVESPA' } })).toBe(250);
  });

  it('marks exactly one current version per document after the statement files', async () => {
    await importAllFixtures();

    const statements = await prisma.financialStatement.findMany();
    const currentByDocument = new Map<string, number>();
    for (const row of statements) {
      const document = [row.cnpj, row.referenceDate, row.type].join('|');
      currentByDocument.set(
        document,
        (currentByDocument.get(document) ?? 0) + (row.isCurrent ? 1 : 0),
      );
    }
    expect(statements.length).toBeGreaterThan(0);
    expect([...new Set(currentByDocument.values())]).toEqual([1]);
  });

  describe('STM-05 new version through the import path', () => {
    const WEG_CNPJ = '84429695000111';
    const importStatements = async (zip: Buffer, fileName: string) => {
      const filePath = await writeTempFile(fileName, zip);
      const result = await createRealImportFile(prisma, { clock }).execute({
        source: 'CVM_QUARTERLY',
        fileName,
        filePath,
      });
      expect(result).toMatchObject({ ok: true, value: { result: 'SUCCEEDED' } });
    };
    const storedVersions = () =>
      prisma.financialStatement.findMany({
        where: { cnpj: WEG_CNPJ },
        orderBy: { version: 'asc' },
        select: { version: true, isCurrent: true, receivedAt: true },
      });
    const valuesOfVersion = async (version: number) => {
      const lines = await prisma.statementLine.findMany({ where: { cnpj: WEG_CNPJ, version } });
      return lines.map((line) => line.value);
    };

    beforeEach(async () => {
      await importStatements(
        buildCvmStatementZip({
          index: [anIndexRow(1, undefined, '2026-07-22')],
          dreCon: [aDreRow({ version: 1, value: '100.0000000000' })],
        }),
        'itr_cia_aberta_2026.zip',
      );
    });

    it('marks only v2 as current and keeps v1 when the later file brings only v2', async () => {
      await importStatements(
        buildCvmStatementZip({
          index: [anIndexRow(2, undefined, '2026-08-10')],
          dreCon: [aDreRow({ version: 2, value: '200.0000000000' })],
        }),
        'itr_cia_aberta_2026.zip',
      );

      expect(await storedVersions()).toEqual([
        { version: 1, isCurrent: false, receivedAt: '2026-07-22' },
        { version: 2, isCurrent: true, receivedAt: '2026-08-10' },
      ]);
      expect(await valuesOfVersion(1)).toEqual(['100000']);
      expect(await valuesOfVersion(2)).toEqual(['200000']);
    });

    it('keeps the lines of v1 when the later file lists v1 again with no lines, as the CVM does', async () => {
      await importStatements(
        buildCvmStatementZip({
          index: [anIndexRow(1, undefined, '2026-07-22'), anIndexRow(2, undefined, '2026-08-10')],
          dreCon: [aDreRow({ version: 2, value: '200.0000000000' })],
        }),
        'itr_cia_aberta_2026.zip',
      );

      expect(await storedVersions()).toEqual([
        { version: 1, isCurrent: false, receivedAt: '2026-07-22' },
        { version: 2, isCurrent: true, receivedAt: '2026-08-10' },
      ]);
      expect(await valuesOfVersion(1)).toEqual(['100000']);
    });
  });

  describe('FCA-06 newer FCA', () => {
    const WEG = '84.429.695/0001-11';
    const PETROBRAS = '33.000.167/0001-01';
    const OTHER = '11.222.333/0001-81';
    const FILE_NAME = 'fca_cia_aberta_2026.zip';
    const FIRST_FILE = buildFcaZip([
      anFcaRow({ cnpj: WEG, code: 'WEGE3' }),
      anFcaRow({ cnpj: WEG, code: 'WEGE4', security: 'Ações Preferenciais' }),
      anFcaRow({ cnpj: PETROBRAS, code: 'PETR4', security: 'Ações Preferenciais' }),
      anFcaRow({ cnpj: OTHER, code: 'OTHR3' }),
    ]);
    const NEWER_FILE = buildFcaZip([
      anFcaRow({ cnpj: WEG, code: 'WEGE3' }),
      anFcaRow({ cnpj: OTHER, code: '', security: 'Debêntures' }),
    ]);

    const importFca = async (zip: Buffer, records?: PrismaMarketRecordsRepository) => {
      const filePath = await writeTempFile(FILE_NAME, zip);
      return createRealImportFile(prisma, {
        clock,
        ...(records ? { repositories: { records } } : {}),
      }).execute({ source: 'CVM_TICKERS', fileName: FILE_NAME, filePath });
    };
    const storedTickers = async () => {
      const rows = await prisma.tickerListing.findMany({ orderBy: { ticker: 'asc' } });
      return rows.map((row) => row.ticker);
    };

    it('replaces the tickers of the companies in the file and keeps those of absent ones', async () => {
      await importFca(FIRST_FILE);

      const result = await importFca(NEWER_FILE);

      expect(result).toMatchObject({ ok: true, value: { result: 'SUCCEEDED' } });
      expect(await storedTickers()).toEqual(['PETR4', 'WEGE3']);
    });

    it('ends with identical tables when the newer file is imported again', async () => {
      await importFca(FIRST_FILE);
      await importFca(NEWER_FILE);
      const first = await dumpBusinessTables(prisma);
      await prisma.dataImport.deleteMany();

      await importFca(NEWER_FILE);

      expect(await dumpBusinessTables(prisma)).toEqual(first);
    });

    it('restores the deleted tickers when the write fails midway', async () => {
      await importFca(FIRST_FILE);

      const result = await importFca(NEWER_FILE, new FailingTickerWriteRepository(prisma));

      expect(result.ok).toBe(false);
      expect(await storedTickers()).toEqual(['OTHR3', 'PETR4', 'WEGE3', 'WEGE4']);
    });
  });

  describe('SET-05 sector sheet with no issuer rows', () => {
    it('rejects it with a layout message and keeps the stored classification', async () => {
      await importAllFixtures();
      const before = await dumpBusinessTables(prisma);
      const fileName = 'ClassifSetorial.xlsx';
      const filePath = await writeTempFile(
        fileName,
        await buildSectorWorkbook([SECTOR_HEADER_ROW]),
      );

      const result = await createRealImportFile(prisma, { clock }).execute({
        source: 'B3_SECTORS',
        fileName,
        filePath,
      });

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('Layout do arquivo');
      expect(await dumpBusinessTables(prisma)).toEqual(before);
      expect(before['market_data_sector_classification']?.length).toBeGreaterThan(0);
    });
  });

  describe('BEN-03 stored CDI of September 2026', () => {
    it('compounds the stored points within 0.01 p.p. of the official SGS 4391 value', async () => {
      const result = await createRealImportFile(prisma, { clock }).execute({
        source: 'BCB_CDI',
        fileName: 'sgs-12-cdi.json',
        filePath: fixturePath('bcb/sgs-12-2026-09.json'),
      });
      expect(result).toMatchObject({ ok: true, value: { result: 'SUCCEEDED' } });
      const rows = await prisma.benchmarkPoint.findMany({
        where: { benchmark: 'CDI', pointDate: { gte: '2026-09-01', lte: '2026-09-30' } },
      });
      const rates = rows.map((row) => {
        const fraction = Decimal.fromString(row.value);
        if (!fraction.ok) throw fraction.error;
        return Percentage.fromFraction(fraction.value);
      });

      const percentPoints = compoundDailyRates(rates).toPercentPoints();

      expect(rows).toHaveLength(21);
      expect(
        Math.abs(Number(percentPoints.toString()) - OFFICIAL_SGS_4391_PERCENT),
      ).toBeLessThanOrEqual(0.01);
    });
  });

  describe('REL-01 failed import', () => {
    it('leaves every business table as it was when the last line of a file is invalid', async () => {
      await importAllFixtures();
      const before = await dumpBusinessTables(prisma);
      const zip = buildCotahistZip([
        aQuoteRecord({ ticker: 'NEWS3' }),
        aQuoteRecord({ ticker: 'LAST3' }).slice(0, 100),
      ]);
      const broken = await writeTempFile('COTAHIST_D28102026.ZIP', zip);
      const importFile = createRealImportFile(prisma, { clock });

      const result = await importFile.execute({
        source: 'B3_QUOTES',
        fileName: 'COTAHIST_D28102026.ZIP',
        filePath: broken,
      });

      expect(result.ok).toBe(false);
      expect(await dumpBusinessTables(prisma)).toEqual(before);
    });

    it('rolls back the rows already written when the write fails midway', async () => {
      const zip = buildCotahistZip([aQuoteRecord({ ticker: 'WEGE3', lastPrice: '4700' })]);
      const path = await writeTempFile('COTAHIST_D28102026.ZIP', zip);
      await seedQuote();
      const before = await dumpBusinessTables(prisma);
      const importFile = createRealImportFile(prisma, {
        clock,
        repositories: { records: new FailingAfterWriteRepository(prisma) },
      });

      const result = await importFile.execute({
        source: 'B3_QUOTES',
        fileName: 'COTAHIST_D28102026.ZIP',
        filePath: path,
      });

      expect(result).toMatchObject({
        ok: false,
        error: { code: 'MARKET_DATA_IMPORT_WRITE_FAILED' },
      });
      expect(await dumpBusinessTables(prisma)).toEqual(before);
    });

    it('allows the same file to be imported again after a failure', async () => {
      const path = await writeTempFile(
        'COTAHIST_D28102026.ZIP',
        buildCotahistZip([aQuoteRecord()]),
      );
      const command = {
        source: 'B3_QUOTES',
        fileName: 'COTAHIST_D28102026.ZIP',
        filePath: path,
      } as const;
      const failing = createRealImportFile(prisma, {
        clock,
        repositories: { records: new FailingAfterWriteRepository(prisma) },
      });
      await failing.execute(command);

      const result = await createRealImportFile(prisma, { clock }).execute(command);

      expect(result).toMatchObject({ ok: true, value: { result: 'SUCCEEDED', recordCount: 1 } });
    });
  });

  describe('REL-02 repeated file', () => {
    it('writes no business data and records the import as SKIPPED', async () => {
      await seedQuote();
      await prisma.dailyQuote.updateMany({ data: { close: '1' } });
      const before = await dumpBusinessTables(prisma);

      const result = await seedQuote();

      expect(result).toMatchObject({ ok: true, value: { result: 'SKIPPED', recordCount: 0 } });
      expect(await dumpBusinessTables(prisma)).toEqual(before);
      const results = await prisma.dataImport.findMany({ select: { result: true } });
      expect(results.map((row) => row.result).sort()).toEqual(['SKIPPED', 'SUCCEEDED']);
    });
  });

  describe('UNI-25 same file after a parser change', () => {
    it('UNI-25 imports the file again instead of skipping it', async () => {
      await seedQuote();
      await prisma.dailyQuote.updateMany({ data: { close: '1' } });
      await prisma.dataImport.updateMany({ data: { parserVersion: 'cotahist@0' } });

      const result = await seedQuote();

      expect(result).toMatchObject({ ok: true, value: { result: 'SUCCEEDED' } });
      const quotes = await prisma.dailyQuote.findMany({ select: { close: true } });
      expect(quotes.some((quote) => quote.close !== '1')).toBe(true);
    });
  });

  describe('REL-03 repeated file without the hash record', () => {
    it('keeps the full content of all business tables identical', async () => {
      await importAllFixtures();
      const first = await dumpBusinessTables(prisma);
      await prisma.dataImport.deleteMany();

      await importAllFixtures();

      expect(await dumpBusinessTables(prisma)).toEqual(first);
      expect(first['market_data_daily_quote']?.length).toBeGreaterThan(0);
      expect(first['market_data_statement_line']?.length).toBeGreaterThan(0);
    });
  });

  describe('REL-08 structured log', () => {
    it('logs file, record count and duration when an import starts and ends', async () => {
      const logger = new InMemoryImportLogger();
      const importFile = createRealImportFile(prisma, { clock: new TickingClock(), logger });

      const result = await importFile.execute({
        source: 'B3_IBOVESPA',
        fileName: 'ibov2025.csv',
        filePath: fixturePath('b3/ibov2025.csv'),
      });

      expect(result.ok).toBe(true);
      const shared = { file: 'ibov2025.csv', source: 'B3_IBOVESPA' };
      expect(logger.entries).toEqual([
        { event: 'started', ...shared, recordCount: 0, durationMs: 0 },
        { event: 'ended', ...shared, result: 'SUCCEEDED', recordCount: 250, durationMs: 250 },
      ]);
    });

    it('logs the end of a skipped and of a failed import too', async () => {
      const logger = new InMemoryImportLogger();
      const importFile = createRealImportFile(prisma, { clock, logger });
      const broken = await writeTempFile('ibov2025.csv', 'não é o arquivo');
      const command = {
        source: 'B3_IBOVESPA',
        fileName: 'ibov2025.csv',
        filePath: fixturePath('b3/ibov2025.csv'),
      } as const;

      await importFile.execute(command);
      await importFile.execute(command);
      await importFile.execute({ ...command, filePath: broken });

      const ends = logger.entries.filter((entry) => entry.event === 'ended');
      expect(ends.map((entry) => entry.result)).toEqual(['SUCCEEDED', 'SKIPPED', 'FAILED']);
      expect(ends[2]).toMatchObject({ file: 'ibov2025.csv', recordCount: 0, durationMs: 0 });
      expect(ends[2]?.errorMessage).toEqual(expect.any(String));
    });
  });

  describe('REG-01 import record', () => {
    const sha256Of = async (path: string) =>
      createHash('sha256')
        .update(await readFile(path))
        .digest('hex');

    it('records every field of an import that succeeded and of one that was skipped', async () => {
      const path = fixturePath('b3/ibov2025.csv');
      const importFile = createRealImportFile(prisma, { clock });
      const command = { source: 'B3_IBOVESPA', fileName: 'ibov2025.csv', filePath: path } as const;

      await importFile.execute(command);
      await importFile.execute(command);

      const rows = await prisma.dataImport.findMany({ orderBy: { recordCount: 'desc' } });
      const shared = {
        source: 'B3_IBOVESPA',
        fileName: 'ibov2025.csv',
        sha256: await sha256Of(path),
        importedAt: NOW,
        parserVersion: 'ibovespa@1',
        errorMessage: null,
      };
      expect(rows).toHaveLength(2);
      expect(rows[0]).toMatchObject({ ...shared, recordCount: 250, result: 'SUCCEEDED' });
      expect(rows[1]).toMatchObject({ ...shared, recordCount: 0, result: 'SKIPPED' });
    });

    it('records a failed import with its message, written after the rollback', async () => {
      const path = await writeTempFile(
        'COTAHIST_D28102026.ZIP',
        buildCotahistZip([aQuoteRecord()]),
      );
      const importFile = createRealImportFile(prisma, {
        clock,
        repositories: { records: new FailingAfterWriteRepository(prisma) },
      });

      const startedAt = Date.now();
      await importFile.execute({
        source: 'B3_QUOTES',
        fileName: 'COTAHIST_D28102026.ZIP',
        filePath: path,
      });

      // Um registro gravado pelo cliente base dentro da transação só voltaria no timeout de 10 min.
      expect(Date.now() - startedAt).toBeLessThan(10_000);
      const rows = await prisma.dataImport.findMany();
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        source: 'B3_QUOTES',
        fileName: 'COTAHIST_D28102026.ZIP',
        sha256: await sha256Of(path),
        importedAt: NOW,
        recordCount: 0,
        parserVersion: 'cotahist@1',
        result: 'FAILED',
      });
      expect(rows[0]?.errorMessage).toContain('COTAHIST_D28102026.ZIP');
    });
  });
});
