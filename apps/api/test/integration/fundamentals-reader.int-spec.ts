import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { Cnpj, Ticker } from '@mf/shared-kernel';

import { GetFundamentalsAsOfHandler } from '../../src/modules/market-data/application/queries/get-fundamentals-as-of/get-fundamentals-as-of.handler.js';
import {
  type ShareClass,
  TickerListing,
} from '../../src/modules/market-data/domain/model/ticker-listing.entity.js';
import { Quote } from '../../src/modules/market-data/domain/value-objects/quote.vo.js';
import { StatementLine } from '../../src/modules/market-data/domain/value-objects/statement-line.vo.js';
import { MarketDataFacade, MarketDataModule } from '../../src/modules/market-data/index.js';
import { FCA_TICKER_CORRECTIONS } from '../../src/modules/market-data/infrastructure/gateways/cvm/fca-ticker-corrections.js';
import { PrismaFinancialStatementRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-financial-statement.repository.js';
import { PrismaFundamentalsReader } from '../../src/modules/market-data/infrastructure/persistence/prisma-fundamentals.reader.js';
import { PrismaMarketRecordsRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { aCompany } from '../builders/company.builder.js';
import { localDate } from '../builders/dates.js';
import { aFinancialStatement } from '../builders/financial-statement.builder.js';
import { decimal } from '../builders/statement-facts.builder.js';
import { createTestApp, createTestDatabase, type TestDatabase } from './support/create-test-app.js';
import { clearMarketDataTables, dumpBusinessTables } from './support/market-data-tables.js';

const WEG = '84429695000111';
const CSN = '33042730000104';
const KLABIN = '89637490000145';

function cnpjOf(value: string): Cnpj {
  const cnpj = Cnpj.create(value);
  if (!cnpj.ok) throw cnpj.error;
  return cnpj.value;
}

function aListing(ticker: string, cnpj: string, shareClass: ShareClass = 'ON'): TickerListing {
  const parsed = Ticker.create(ticker);
  if (!parsed.ok) throw parsed.error;
  return TickerListing.of({
    ticker: parsed.value,
    cnpj: cnpjOf(cnpj),
    shareClass,
    market: 'Bolsa',
    listingSegment: undefined,
    isActive: true,
  });
}

interface QuoteOptions {
  readonly close?: string;
  readonly volume?: string;
  readonly quantity?: string;
  readonly specification?: string;
}

function aQuoteOf(ticker: string, sessionDate: string, options: QuoteOptions = {}): Quote {
  return Quote.of({
    ticker,
    sessionDate: localDate(sessionDate),
    close: decimal(options.close ?? '10'),
    volume: decimal(options.volume ?? '100'),
    tradeCount: 1,
    quantity: decimal(options.quantity ?? '10'),
    specification: options.specification ?? 'ON      NM',
    isin: `BR${ticker}`,
  });
}

function aLine(
  accountCode: string,
  value: string,
  options: Partial<Parameters<typeof StatementLine.of>[0]> = {},
): StatementLine {
  return StatementLine.of({
    scope: 'CONSOLIDATED',
    accountCode,
    periodOrder: 'LATEST',
    periodStart: localDate('2026-09-30'),
    periodEnd: localDate('2026-09-30'),
    description: 'Conta',
    value: decimal(value),
    ...options,
  });
}

const WEG_ITR_3T26_LINES = [
  aLine('1.01', '1000'),
  aLine('1.01.01', '100'),
  aLine('1.01.02', '50'),
  aLine('2.01', '400'),
  aLine('2.01.04', '40'),
  aLine('2.02.01', '70'),
  aLine('1.02.03', '300'),
  aLine('2.03', '900'),
  aLine('2.03.09', '9'),
  aLine('2.01.05.02', '999', { description: 'Arrendamentos' }),
  aLine('2.01.05.02.04', '6', { description: 'Arrendamento mercantil' }),
  aLine('2.02.02.02.03', '8', { description: 'Arrendamentos' }),
  aLine('3.05', '2082525000', {
    periodStart: localDate('2026-07-01'),
    periodEnd: localDate('2026-09-30'),
  }),
  aLine('3.05', '5887920000', {
    periodStart: localDate('2026-01-01'),
    periodEnd: localDate('2026-09-30'),
  }),
  aLine('3.05', '6002174000', {
    periodOrder: 'PREVIOUS',
    periodStart: localDate('2025-01-01'),
    periodEnd: localDate('2025-09-30'),
  }),
];

const WEG_DFP_2025_LINES = [
  aLine('1.01', '800', {
    periodStart: localDate('2025-12-31'),
    periodEnd: localDate('2025-12-31'),
  }),
  aLine('3.05', '7998741000', {
    periodStart: localDate('2025-01-01'),
    periodEnd: localDate('2025-12-31'),
  }),
];

const WEG_ITR_3T26_DOCUMENT = {
  type: 'QUARTERLY',
  referenceDate: '2026-09-30',
  version: 1,
  receivedAt: '2026-10-21',
  link: 'http://www.rad.cvm.gov.br/documento',
};

const WEG_DFP_2025_DOCUMENT = {
  type: 'ANNUAL',
  referenceDate: '2025-12-31',
  version: 1,
  receivedAt: '2026-02-25',
  link: 'http://www.rad.cvm.gov.br/documento',
};

function itrSource(accountCode: string, value: string, description = 'Conta') {
  return { accountCode, description, value, document: WEG_ITR_3T26_DOCUMENT };
}

function ebitTerm(term: string, value: string, document: typeof WEG_ITR_3T26_DOCUMENT) {
  return {
    term,
    value,
    document,
    sources: [{ accountCode: '3.05', description: 'Conta', value, document }],
  };
}

describe('Fundamentals reader', () => {
  let database: TestDatabase;
  let prisma: PrismaService;
  let records: PrismaMarketRecordsRepository;
  let statements: PrismaFinancialStatementRepository;

  const fundamentalsAsOf = (
    asOf: string,
    windows: {
      readonly liquidityWindowSessions?: number;
      readonly lookbackSessions?: number;
      readonly maxSessionsWithoutTrade?: number;
    } = {},
  ) =>
    new GetFundamentalsAsOfHandler(
      new PrismaFundamentalsReader(prisma),
      FCA_TICKER_CORRECTIONS,
    ).execute({
      asOf: localDate(asOf),
      liquidityWindowSessions: windows.liquidityWindowSessions ?? 42,
      lookbackSessions: windows.lookbackSessions ?? 42,
      maxSessionsWithoutTrade: windows.maxSessionsWithoutTrade ?? 5,
    });

  const wegTicker = async (asOf: string, windows: Parameters<typeof fundamentalsAsOf>[1] = {}) => {
    const companies = await fundamentalsAsOf(asOf, windows);
    return companies.find(({ cnpj }) => cnpj === WEG)?.tickers.find((t) => t.ticker === 'WEGE3');
  };

  const wegStatement = async (asOf: string) => {
    const companies = await fundamentalsAsOf(asOf);
    return companies.find(({ cnpj }) => cnpj === WEG)?.statement;
  };

  beforeAll(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
    records = new PrismaMarketRecordsRepository(prisma);
    statements = new PrismaFinancialStatementRepository(prisma);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
    await records.saveCompanies([aCompany()]);
    await records.saveTickerListings([aListing('WEGE3', WEG)]);
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  describe('quotes', () => {
    it('PIT-04 uses only quotes dated up to the as-of date', async () => {
      await records.saveQuotes([
        aQuoteOf('WEGE3', '2026-10-28', { close: '47.2', volume: '300', quantity: '30' }),
        aQuoteOf('WEGE3', '2026-10-29', { close: '49.28', volume: '500', quantity: '50' }),
        aQuoteOf('WEGE3', '2026-10-30', { close: '48.36', volume: '99000', quantity: '9900' }),
      ]);

      const before = await wegTicker('2026-10-29');
      const after = await wegTicker('2026-10-30');

      expect(before).toMatchObject({
        lastClose: '49.28',
        sessionsSinceLastTrade: 0,
        averageVolume: '400',
        averageQuantity: '40',
      });
      expect(after).toMatchObject({
        lastClose: '48.36',
        averageVolume: '33266.66666666666666666666666666667',
      });
    });

    it('PIT-04 does not count a later session as delay or as part of the window', async () => {
      await records.saveQuotes([
        aQuoteOf('WEGE3', '2026-10-29'),
        aQuoteOf('PETR4', '2026-10-30'),
        aQuoteOf('PETR4', '2026-10-31'),
      ]);

      expect((await wegTicker('2026-10-29'))?.sessionsSinceLastTrade).toBe(0);
      expect((await wegTicker('2026-10-30'))?.sessionsSinceLastTrade).toBe(1);
    });

    it('UNI-11 counts zero in the sessions without a trade and takes the specification of the last one', async () => {
      await records.saveQuotes([
        aQuoteOf('WEGE3', '2026-10-27', {
          volume: '300',
          quantity: '3',
          specification: 'ON  EB  NM',
        }),
        aQuoteOf('PETR4', '2026-10-28'),
        aQuoteOf('WEGE3', '2026-10-29', {
          volume: '600',
          quantity: '6',
          specification: 'ON      NM',
        }),
      ]);

      expect(await wegTicker('2026-10-29')).toMatchObject({
        specification: 'ON      NM',
        averageVolume: '300',
        averageQuantity: '3',
      });
    });

    it('UNI-11 divides by the sessions in the window when there are more than the window', async () => {
      await records.saveQuotes([
        aQuoteOf('WEGE3', '2026-10-27', { volume: '9000' }),
        aQuoteOf('WEGE3', '2026-10-28', { volume: '100' }),
        aQuoteOf('WEGE3', '2026-10-29', { volume: '300' }),
      ]);

      const ticker = await wegTicker('2026-10-29', { liquidityWindowSessions: 2 });

      expect(ticker?.averageVolume).toBe('200');
    });

    it('finds a last trade outside the liquidity window but inside the lookback', async () => {
      await records.saveQuotes([
        aQuoteOf('WEGE3', '2026-10-27', { close: '40' }),
        aQuoteOf('PETR4', '2026-10-28'),
        aQuoteOf('PETR4', '2026-10-29'),
      ]);

      const ticker = await wegTicker('2026-10-29', {
        liquidityWindowSessions: 1,
        lookbackSessions: 3,
      });

      expect(ticker).toMatchObject({
        lastClose: '40',
        sessionsSinceLastTrade: 2,
        averageVolume: '0',
        averageQuantity: '0',
      });
    });

    it('PIT-05 applies the allowed delay to the real sessions', async () => {
      const others = ['23', '26', '27', '28', '29', '30'].map((day) =>
        aQuoteOf('PETR4', `2026-10-${day}`),
      );
      await records.saveQuotes([...others, aQuoteOf('WEGE3', '2026-10-23', { close: '40' })]);

      const limit = await wegTicker('2026-10-30', { maxSessionsWithoutTrade: 5 });
      const beyond = await wegTicker('2026-10-30', { maxSessionsWithoutTrade: 4 });

      expect(limit).toMatchObject({ lastClose: '40', sessionsSinceLastTrade: 5 });
      expect(beyond).toMatchObject({ lastClose: undefined, sessionsSinceLastTrade: 5 });
    });

    it('DET-02 reads the session date of the last trade of each ticker', async () => {
      await records.saveQuotes([
        aQuoteOf('WEGE3', '2026-10-27', { close: '46.16' }),
        aQuoteOf('PETR4', '2026-10-28'),
        aQuoteOf('PETR4', '2026-10-30'),
      ]);
      const reader = new PrismaFundamentalsReader(prisma);

      const { tickerActivity } = await reader.read({
        asOf: localDate('2026-10-29'),
        liquidityWindowSessions: 42,
        lookbackSessions: 42,
      });

      expect(
        tickerActivity.map(({ ticker, lastClose, lastTradeDate }) => [
          ticker,
          lastClose.toString(),
          lastTradeDate.toString(),
        ]),
      ).toEqual([
        ['PETR4', '10', '2026-10-28'],
        ['WEGE3', '46.16', '2026-10-27'],
      ]);
    });

    it('reads the last session up to a date', async () => {
      await records.saveQuotes([aQuoteOf('WEGE3', '2026-10-28'), aQuoteOf('WEGE3', '2026-10-30')]);
      const reader = new PrismaFundamentalsReader(prisma);

      expect((await reader.lastSessionAsOf(localDate('2026-10-29')))?.toString()).toBe(
        '2026-10-28',
      );
      expect(await reader.lastSessionAsOf(localDate('2026-10-27'))).toBeUndefined();
    });
  });

  describe('ticker corrections', () => {
    it('TKR-05 applies the corrections on read without changing the tables', async () => {
      await records.saveCompanies([
        aCompany({ cnpj: cnpjOf(CSN), legalName: 'CIA SIDERURGICA NACIONAL' }),
        aCompany({ cnpj: cnpjOf(KLABIN), legalName: 'KLABIN S.A.' }),
      ]);
      await records.saveTickerListings([aListing('KLBN11', KLABIN, 'UNIT')]);
      await records.saveQuotes([
        aQuoteOf('CSNA3', '2026-10-30', { close: '8', specification: 'ON      ' }),
        aQuoteOf('KLBN3', '2026-10-30', { close: '4', specification: 'ON      N2' }),
        aQuoteOf('KLBN4', '2026-10-30', { close: '4.1', specification: 'PN      N2' }),
      ]);
      const before = await dumpBusinessTables(prisma);

      const companies = await fundamentalsAsOf('2026-10-30');
      const after = await dumpBusinessTables(prisma);

      const tickersOf = (cnpj: string) =>
        companies
          .find((company) => company.cnpj === cnpj)
          ?.tickers.map(({ ticker, shareClass, lastClose, isActive, market }) => [
            ticker,
            shareClass,
            lastClose,
            isActive,
            market,
          ]);
      expect(tickersOf(CSN)).toEqual([['CSNA3', 'ON', '8', true, 'Bolsa']]);
      expect(tickersOf(KLABIN)).toEqual([
        ['KLBN11', 'UNIT', undefined, true, 'Bolsa'],
        ['KLBN3', 'ON', '4', true, 'Bolsa'],
        ['KLBN4', 'PN', '4.1', true, 'Bolsa'],
      ]);
      expect(after).toEqual(before);
    });
  });

  describe('statements', () => {
    it('PIT-04 reads thousands of statements without exceeding the database parameter limit', async () => {
      const statementCount = 5000;
      await prisma.financialStatement.createMany({
        data: Array.from({ length: statementCount }, (_, index) => ({
          cnpj: WEG,
          referenceDate: '2026-09-30',
          version: index + 1,
          type: 'QUARTERLY',
          cvmCode: '005410',
          receivedAt: '2026-10-20',
          link: 'https://rad.cvm.gov.br/doc',
          isCurrent: index + 1 === statementCount,
        })),
      });
      await prisma.statementLine.create({
        data: {
          cnpj: WEG,
          referenceDate: '2026-09-30',
          version: statementCount,
          type: 'QUARTERLY',
          scope: 'CONSOLIDATED',
          accountCode: '1.01',
          periodOrder: 'LATEST',
          periodStart: '2026-09-30',
          periodEnd: '2026-09-30',
          description: 'Ativo Circulante',
          value: '1000',
        },
      });
      await prisma.shareCount.create({
        data: {
          cnpj: WEG,
          referenceDate: '2026-09-30',
          version: statementCount,
          type: 'QUARTERLY',
          commonPaidIn: '100',
          preferredPaidIn: '20',
          commonTreasury: '5',
          preferredTreasury: '0',
        },
      });

      const statement = await wegStatement('2026-10-30');

      expect(statement?.version).toBe(statementCount);
      expect(statement?.shares).toEqual({ commonOutstanding: '95', preferredOutstanding: '20' });
    });

    it('IND-09 subtracts the common and the preferred treasury shares on the real path', async () => {
      await statements.saveAll([
        aFinancialStatement()
          .withReferenceDate('2026-09-30')
          .withReceivedAt('2026-10-21')
          .withLines(WEG_ITR_3T26_LINES)
          .build(),
      ]);
      await prisma.shareCount.create({
        data: {
          cnpj: WEG,
          referenceDate: '2026-09-30',
          version: 1,
          type: 'QUARTERLY',
          commonPaidIn: '100',
          preferredPaidIn: '20',
          commonTreasury: '5',
          preferredTreasury: '3',
        },
      });

      const statement = await wegStatement('2026-10-30');

      expect(statement?.shares).toEqual({ commonOutstanding: '95', preferredOutstanding: '17' });
    });

    const saveWegItrAndDfp = () =>
      statements.saveAll([
        aFinancialStatement()
          .withReferenceDate('2026-09-30')
          .withReceivedAt('2026-10-21')
          .withLines(WEG_ITR_3T26_LINES)
          .withShareCount('4197000000')
          .build(),
        aFinancialStatement()
          .withType('ANNUAL')
          .withReferenceDate('2025-12-31')
          .withReceivedAt('2026-02-25')
          .withLines(WEG_DFP_2025_LINES)
          .build(),
      ]);

    it('DET-01 DET-03 translates the stored accounts into named facts with their sources and computes the real EBIT', async () => {
      await saveWegItrAndDfp();

      expect(await wegStatement('2026-10-30')).toEqual({
        type: 'QUARTERLY',
        referenceDate: '2026-09-30',
        version: 1,
        receivedAt: '2026-10-21',
        currentVersionReceivedAt: '2026-10-21',
        link: 'http://www.rad.cvm.gov.br/documento',
        hasEmptyCurrentVersion: false,
        ebitTtm: '7884487000',
        ebitTerms: [
          ebitTerm('ebitYtd', '5887920000', WEG_ITR_3T26_DOCUMENT),
          ebitTerm('ebitAnnual', '7998741000', WEG_DFP_2025_DOCUMENT),
          ebitTerm('ebitPreviousYtd', '6002174000', WEG_ITR_3T26_DOCUMENT),
        ],
        missingFigures: [],
        figures: {
          currentAssets: '1000',
          cash: '100',
          financialInvestments: '50',
          currentLiabilities: '400',
          currentLoans: '40',
          nonCurrentLoans: '70',
          fixedAssets: '300',
          equity: '900',
          minorityInterest: '9',
          leaseLiabilities: '14',
        },
        figureSources: {
          currentAssets: [itrSource('1.01', '1000')],
          cash: [itrSource('1.01.01', '100')],
          financialInvestments: [itrSource('1.01.02', '50')],
          currentLiabilities: [itrSource('2.01', '400')],
          currentLoans: [itrSource('2.01.04', '40')],
          nonCurrentLoans: [itrSource('2.02.01', '70')],
          fixedAssets: [itrSource('1.02.03', '300')],
          equity: [itrSource('2.03', '900')],
          minorityInterest: [itrSource('2.03.09', '9')],
          leaseLiabilities: [
            itrSource('2.01.05.02.04', '6', 'Arrendamento mercantil'),
            itrSource('2.02.02.02.03', '8', 'Arrendamentos'),
          ],
        },
        shares: { commonOutstanding: '4195511693', preferredOutstanding: '0' },
      });
    });

    it('IND-18 reads the reported total of the previous statement, on the real path', async () => {
      await statements.saveAll([
        aFinancialStatement()
          .withReferenceDate('2026-09-30')
          .withReceivedAt('2026-10-21')
          .withLines(WEG_ITR_3T26_LINES)
          .withShareCount('4197000000')
          .build(),
        aFinancialStatement()
          .withType('ANNUAL')
          .withReferenceDate('2025-12-31')
          .withReceivedAt('2026-02-25')
          .withLines(WEG_DFP_2025_LINES)
          .withShareCount('5000000')
          .build(),
      ]);

      const statement = await wegStatement('2026-10-30');

      expect(statement?.previousTotalShares).toBe('3511693');
    });

    it('PIT-02 ignores what was delivered after the as-of date, on the real path', async () => {
      await saveWegItrAndDfp();

      const beforeTheQuarterly = await wegStatement('2026-10-20');
      const beforeTheAnnual = await wegStatement('2026-02-24');

      expect(beforeTheQuarterly).toMatchObject({
        referenceDate: '2025-12-31',
        ebitTtm: '7998741000',
      });
      expect(beforeTheAnnual).toBeUndefined();
    });

    it('PIT-03 falls back on the real path when the delivered version has no lines', async () => {
      await saveWegItrAndDfp();
      await statements.saveAll([
        aFinancialStatement().withReferenceDate('2027-03-31').withReceivedAt('2027-04-20').build(),
      ]);

      const statement = await wegStatement('2027-04-25');

      expect(statement).toMatchObject({
        referenceDate: '2026-09-30',
        hasEmptyCurrentVersion: true,
      });
    });

    it('PIT-06 uses the individual scope on the real path when there is no consolidated account', async () => {
      await statements.saveAll([
        aFinancialStatement()
          .withType('ANNUAL')
          .withReferenceDate('2025-12-31')
          .withReceivedAt('2026-02-25')
          .withLines([
            aLine('1.01', '50', {
              scope: 'INDIVIDUAL',
              periodStart: localDate('2025-12-31'),
              periodEnd: localDate('2025-12-31'),
            }),
            aLine('3.05', '11', {
              scope: 'INDIVIDUAL',
              periodStart: localDate('2025-01-01'),
              periodEnd: localDate('2025-12-31'),
            }),
            aLine('3.05', '999', {
              periodStart: localDate('2025-01-01'),
              periodEnd: localDate('2025-12-31'),
            }),
          ])
          .build(),
      ]);

      expect(await wegStatement('2026-03-01')).toMatchObject({
        ebitTtm: '11',
        figures: { currentAssets: '50' },
      });
    });

    it('does not read a statement older than the 1200-day window', async () => {
      await statements.saveAll([
        aFinancialStatement()
          .withType('ANNUAL')
          .withReferenceDate('2024-01-01')
          .withReceivedAt('2024-02-01')
          .withLines([aLine('1.01', '1')])
          .build(),
      ]);

      expect(await wegStatement('2027-04-15')).toBeDefined();
      expect(await wegStatement('2027-04-16')).toBeUndefined();
    });

    it('PIT-07 returns the same result twice', async () => {
      await saveWegItrAndDfp();
      await records.saveQuotes([aQuoteOf('WEGE3', '2026-10-30')]);

      expect(await fundamentalsAsOf('2026-10-30')).toEqual(await fundamentalsAsOf('2026-10-30'));
    });
  });

  describe('MarketDataFacade', () => {
    const withFacade = async (test: (facade: MarketDataFacade) => Promise<void>) => {
      const testApp = await createTestApp({ database });
      try {
        await test(testApp.app.select(MarketDataModule).get(MarketDataFacade));
      } finally {
        await testApp.close();
      }
    };

    it('API-09 serves the fundamentals with string decimals and dates from the exported module', async () => {
      await statements.saveAll([
        aFinancialStatement()
          .withType('ANNUAL')
          .withReferenceDate('2025-12-31')
          .withReceivedAt('2026-02-25')
          .withLines(WEG_DFP_2025_LINES)
          .build(),
      ]);
      await records.saveQuotes([
        aQuoteOf('WEGE3', '2026-10-29', { close: '49.28' }),
        aQuoteOf('WEGE3', '2026-10-30', { close: '48.36' }),
      ]);

      await withFacade(async (facade) => {
        const companies = await facade.fundamentalsAsOf({
          asOf: '2026-10-29',
          liquidityWindowSessions: 42,
          lookbackSessions: 42,
          maxSessionsWithoutTrade: 5,
        });

        expect(companies).toHaveLength(1);
        expect(companies[0]).toMatchObject({
          cnpj: WEG,
          name: 'WEG SA',
          status: 'ATIVO',
          tickers: [{ ticker: 'WEGE3', lastClose: '49.28', averageVolume: '100' }],
          statement: { referenceDate: '2025-12-31', ebitTtm: '7998741000' },
        });
      });
    });

    it('API-09 answers the last session up to a date, or nothing', async () => {
      await records.saveQuotes([aQuoteOf('WEGE3', '2026-10-28'), aQuoteOf('WEGE3', '2026-10-30')]);

      await withFacade(async (facade) => {
        expect(await facade.lastSessionAsOf('2026-10-29')).toBe('2026-10-28');
        expect(await facade.lastSessionAsOf('2026-10-27')).toBeUndefined();
      });
    });

    it('rejects a malformed date as a programming error', async () => {
      await withFacade(async (facade) => {
        await expect(facade.lastSessionAsOf('30/10/2026')).rejects.toThrow();
      });
    });
  });
});
