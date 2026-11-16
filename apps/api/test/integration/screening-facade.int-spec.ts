import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { Cnpj, Ticker } from '@mf/shared-kernel';

import { TickerListing } from '../../src/modules/market-data/domain/model/ticker-listing.entity.js';
import { Quote } from '../../src/modules/market-data/domain/value-objects/quote.vo.js';
import { StatementLine } from '../../src/modules/market-data/domain/value-objects/statement-line.vo.js';
import { PrismaFinancialStatementRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-financial-statement.repository.js';
import { PrismaMarketRecordsRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.js';
import { ScreeningFacade } from '../../src/modules/screening/index.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { CLOCK } from '../../src/shared/shared.tokens.js';
import { aCompany } from '../builders/company.builder.js';
import { localDate } from '../builders/dates.js';
import { aFinancialStatement } from '../builders/financial-statement.builder.js';
import { decimal } from '../builders/statement-facts.builder.js';
import { FixedClock } from '../fakes/fixed-clock.js';
import { createTestApp, type TestApp } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

/** Domingo; o último pregão importado é a sexta 2026-10-30. */
const SUNDAY = '2026-11-01';
const LAST_SESSION = '2026-10-30';

function checkDigit(digits: readonly number[]): number {
  const sum = digits.reduce((total, digit, index) => {
    const weight = ((digits.length - 1 - index) % 8) + 2;
    return total + digit * weight;
  }, 0);
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

function cnpjFor(number: number): Cnpj {
  const base = Array.from(`${String(number).padStart(8, '0')}0001`, Number);
  const first = checkDigit(base);
  const second = checkDigit([...base, first]);
  const cnpj = Cnpj.create([...base, first, second].join(''));
  if (!cnpj.ok) throw cnpj.error;
  return cnpj.value;
}

/** Capital tangível 1 bi e EV 2 bi, como no teste dos snapshots; o EBIT muda as posições. */
const ACCOUNTS: Readonly<Record<string, string>> = {
  '1.01': '1000000000',
  '1.01.01': '100000000',
  '1.01.02': '50000000',
  '2.01': '400000000',
  '2.01.04': '40000000',
  '2.02.01': '70000000',
  '1.02.03': '510000000',
  '2.03': '900000000',
};

function aLine(accountCode: string, value: string): StatementLine {
  return StatementLine.of({
    scope: 'CONSOLIDATED',
    accountCode,
    periodOrder: 'LATEST',
    periodStart: localDate(accountCode === '3.05' ? '2025-07-01' : '2026-06-30'),
    periodEnd: localDate('2026-06-30'),
    description: accountCode === '3.05' ? 'Resultado Antes do Resultado Financeiro' : 'Conta',
    value: decimal(value),
  });
}

interface CompanySeed {
  readonly number: number;
  readonly name: string;
  readonly ticker: string;
  readonly ebit: string;
  readonly close: string;
  readonly receivedAt: string;
}

const ALFA: CompanySeed = {
  number: 1,
  name: 'Alfa SA',
  ticker: 'ALFA3',
  ebit: '300000000',
  close: '20.4',
  receivedAt: '2026-08-12',
};
/** Resultado entregue a 2 dias do pregão: marcação `resultado_recente` (7 dias por padrão). */
const BETA: CompanySeed = {
  number: 2,
  name: 'Beta SA',
  ticker: 'BETA3',
  ebit: '200000000',
  close: '31.05',
  receivedAt: '2026-10-28',
};

describe('RF-CAR-03 ScreeningFacade', () => {
  let testApp: TestApp;
  let prisma: PrismaService;
  let facade: ScreeningFacade;

  async function seedCompany(seed: CompanySeed): Promise<void> {
    const records = new PrismaMarketRecordsRepository(prisma);
    const cnpj = cnpjFor(seed.number);
    await records.saveCompanies([aCompany({ cnpj, legalName: seed.name, tradeName: seed.name })]);
    await new PrismaFinancialStatementRepository(prisma).saveAll([
      aFinancialStatement()
        .withCnpj(cnpj.value)
        .withType('ANNUAL')
        .withVersion(1)
        .withReferenceDate('2026-06-30')
        .withReceivedAt(seed.receivedAt)
        .withShareCount('101488307')
        .withLines(
          Object.entries({ ...ACCOUNTS, '3.05': seed.ebit }).map(([code, value]) =>
            aLine(code, value),
          ),
        )
        .build(),
    ]);
    const ticker = Ticker.create(seed.ticker);
    if (!ticker.ok) throw ticker.error;
    await records.saveTickerListings([
      TickerListing.of({
        ticker: ticker.value,
        cnpj,
        shareClass: 'ON',
        market: 'Bolsa',
        listingSegment: undefined,
        isActive: true,
      }),
    ]);
    await records.saveQuotes([
      Quote.of({
        ticker: seed.ticker,
        sessionDate: localDate(LAST_SESSION),
        close: decimal(seed.close),
        volume: decimal('2000000'),
        tradeCount: 1,
        quantity: decimal('10000'),
        specification: 'ON      NM',
        isin: `BR${seed.ticker}`,
      }),
    ]);
  }

  beforeAll(async () => {
    testApp = await createTestApp({
      overrides: [{ provide: CLOCK, useValue: new FixedClock(localDate('2026-11-02')) }],
    });
    prisma = testApp.app.get(PrismaService);
    facade = testApp.app.get(ScreeningFacade);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('REC-01 resolves a weekend date to the previous trading session', async () => {
    await seedCompany(ALFA);
    await seedCompany(BETA);

    const result = await facade.rankingOnOrBefore(SUNDAY);

    if (!result.ok) throw result.error;
    expect(result.value.asOf).toBe(LAST_SESSION);
    const stored = await prisma.client().rankingSnapshotRow.findMany();
    expect(stored.map((row) => [row.id, row.asOf])).toEqual([
      [result.value.snapshotId, LAST_SESSION],
    ]);
  });

  it('REC-01 reuses the same snapshot when the data did not change', async () => {
    await seedCompany(ALFA);
    await seedCompany(BETA);

    const first = await facade.rankingOnOrBefore(SUNDAY);
    const second = await facade.rankingOnOrBefore(LAST_SESSION);

    if (!first.ok || !second.ok) throw new Error('ranking esperado');
    expect(second.value.snapshotId).toBe(first.value.snapshotId);
    expect(await prisma.client().rankingSnapshotRow.count()).toBe(1);
  });

  it('REC-06 returns each row with its position, markers, price and price session', async () => {
    await seedCompany(ALFA);
    await seedCompany(BETA);

    const result = await facade.rankingOnOrBefore(SUNDAY);

    if (!result.ok) throw result.error;
    expect(result.value.blockRecentResults).toBe(true);
    expect(result.value.companies).toEqual([
      {
        ticker: 'ALFA3',
        cnpj: cnpjFor(1).value,
        name: 'Alfa SA',
        finalPosition: 1,
        markers: [],
        price: '20.4',
        priceDate: LAST_SESSION,
      },
      {
        ticker: 'BETA3',
        cnpj: cnpjFor(2).value,
        name: 'Beta SA',
        finalPosition: 2,
        markers: ['resultado_recente'],
        price: '31.05',
        priceDate: LAST_SESSION,
      },
    ]);
  });

  it('REC-01 rankingOf returns the same ranking for an existing snapshot', async () => {
    await seedCompany(ALFA);
    await seedCompany(BETA);
    const calculated = await facade.rankingOnOrBefore(SUNDAY);
    if (!calculated.ok) throw calculated.error;

    const read = await facade.rankingOf(calculated.value.snapshotId);

    expect(read).toEqual(calculated.value);
    expect(await facade.rankingOf('unknown')).toBeUndefined();
  });

  it('REC-10 answers an error when no session exists on or before the date', async () => {
    const result = await facade.rankingOnOrBefore(SUNDAY);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('SCREENING_NO_QUOTES');
    expect(await prisma.client().rankingSnapshotRow.count()).toBe(0);
  });
});
