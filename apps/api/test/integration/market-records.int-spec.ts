import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { DomainError, err } from '@mf/shared-kernel';

import { PrismaMarketRecordsRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { PrismaUnitOfWork } from '../../src/shared/infrastructure/prisma/transaction.js';
import { aCompany, aTickerListing } from '../builders/company.builder.js';
import {
  aCdiPoint,
  anIbovespaPoint,
  aQuote,
  aSectorClassification,
} from '../builders/market-records.builder.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

class RejectedWriteError extends DomainError {
  constructor() {
    super('REJECTED_WRITE', 'Escrita de teste rejeitada.');
  }
}

describe('PrismaMarketRecordsRepository', () => {
  let database: TestDatabase;
  let prisma: PrismaService;
  let repository: PrismaMarketRecordsRepository;

  beforeAll(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
    repository = new PrismaMarketRecordsRepository(prisma);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  it('stores companies and overwrites by CNPJ, because the last import wins', async () => {
    await repository.saveCompanies([aCompany({ legalName: 'WEG ANTIGA', tradeName: undefined })]);

    await repository.saveCompanies([aCompany({ legalName: 'WEG SA', issuerStatus: undefined })]);

    expect(await prisma.company.findMany()).toEqual([
      {
        cnpj: '84429695000111',
        cvmCode: '5410',
        legalName: 'WEG SA',
        tradeName: 'WEG SA',
        sector: 'Emp. Adm. Part. - Máqs., Equip., Veíc. e Peças',
        status: 'ATIVO',
        issuerStatus: null,
        market: 'BOLSA',
      },
    ]);
  });

  it('stores ticker listings and overwrites by ticker', async () => {
    await repository.saveTickerListings([aTickerListing('ON', true)]);

    await repository.saveTickerListings([aTickerListing('ON', false)]);

    expect(await prisma.tickerListing.findMany()).toEqual([
      {
        ticker: 'WEGE3',
        cnpj: '84429695000111',
        shareClass: 'ON',
        market: 'Bolsa',
        listingSegment: 'Novo Mercado',
        isActive: false,
      },
    ]);
  });

  it('COT-06 ends with one row per ticker and session after a repeated import', async () => {
    await repository.saveQuotes([aQuote('2026-10-27', '46.00'), aQuote('2026-10-26', '45.00')]);

    await repository.saveQuotes([aQuote('2026-10-27', '46.16')]);

    const rows = await prisma.dailyQuote.findMany({ orderBy: { sessionDate: 'asc' } });
    expect(rows.map((row) => [row.ticker, row.sessionDate, row.close])).toEqual([
      ['WEGE3', '2026-10-26', '45'],
      ['WEGE3', '2026-10-27', '46.16'],
    ]);
    expect(rows[1]).toMatchObject({
      volume: '1003920441',
      tradeCount: 10,
      quantity: '100',
      specification: 'ON NM',
      isin: 'BRWEGEACNOR0',
    });
  });

  it('BEN-07 ends with one point per benchmark and date after a repeated import', async () => {
    await repository.saveBenchmarkPoints([aCdiPoint('2025-04-01', '0.0005'), anIbovespaPoint()]);

    await repository.saveBenchmarkPoints([aCdiPoint('2025-04-01', '0.00050788')]);

    const rows = await prisma.benchmarkPoint.findMany({ orderBy: { benchmark: 'asc' } });
    expect(rows).toEqual([
      { benchmark: 'CDI', pointDate: '2025-04-01', value: '0.00050788' },
      { benchmark: 'IBOVESPA', pointDate: '2025-04-01', value: '131147.29' },
    ]);
  });

  it('SET-04 replaces the previous classification entirely', async () => {
    await repository.replaceSectorClassifications([
      aSectorClassification('PETR'),
      aSectorClassification('VALE', 'Materiais Básicos'),
    ]);

    await repository.replaceSectorClassifications([aSectorClassification('WEGE', 'Bens')]);

    expect(await prisma.sectorClassification.findMany()).toEqual([
      {
        issuerCode: 'WEGE',
        economicSector: 'Bens',
        subsector: 'Petróleo, Gás e Biocombustíveis',
        segment: 'Exploração, Refino e Distribuição',
        tradingName: 'PETROBRAS',
        listingSegment: 'N2',
      },
    ]);
  });

  it('SET-04 keeps the previous classification when the transaction is rolled back', async () => {
    await repository.replaceSectorClassifications([aSectorClassification('PETR')]);
    const unitOfWork = new PrismaUnitOfWork(prisma);

    await unitOfWork.run(async () => {
      await repository.replaceSectorClassifications([aSectorClassification('WEGE')]);
      return err(new RejectedWriteError());
    });

    const rows = await prisma.sectorClassification.findMany();
    expect(rows.map((row) => row.issuerCode)).toEqual(['PETR']);
  });

  it('answers the last session and the last point of each benchmark', async () => {
    expect(await repository.lastSessionDate()).toBeUndefined();
    expect(await repository.lastBenchmarkDate('CDI')).toBeUndefined();

    await repository.saveQuotes([aQuote('2026-10-27'), aQuote('2026-10-20')]);
    await repository.saveBenchmarkPoints([aCdiPoint('2026-09-01'), anIbovespaPoint('2026-10-01')]);

    expect((await repository.lastSessionDate())?.toString()).toBe('2026-10-27');
    expect((await repository.lastBenchmarkDate('CDI'))?.toString()).toBe('2026-09-01');
  });
});
