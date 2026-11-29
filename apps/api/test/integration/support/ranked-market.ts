import { Cnpj, Ticker } from '@mf/shared-kernel';

import { TickerListing } from '../../../src/modules/market-data/domain/model/ticker-listing.entity.js';
import { Quote } from '../../../src/modules/market-data/domain/value-objects/quote.vo.js';
import { StatementLine } from '../../../src/modules/market-data/domain/value-objects/statement-line.vo.js';
import { PrismaFinancialStatementRepository } from '../../../src/modules/market-data/infrastructure/persistence/prisma-financial-statement.repository.js';
import { PrismaMarketRecordsRepository } from '../../../src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.js';
import type { PrismaService } from '../../../src/shared/infrastructure/prisma/prisma.service.js';
import { aCompany } from '../../builders/company.builder.js';
import { localDate } from '../../builders/dates.js';
import { aFinancialStatement } from '../../builders/financial-statement.builder.js';
import { decimal } from '../../builders/statement-facts.builder.js';

/** Sexta-feira: único pregão importado. */
export const LAST_SESSION = '2026-10-30';

/** Capital tangível 1 bi e EV 2 bi, como nos testes do ranking; o EBIT muda as posições. */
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

export interface RankedCompanySeed {
  readonly number: number;
  readonly ticker: string;
  readonly ebit: string;
  readonly close: string;
}

/** Sete empresas aptas, nesta ordem de posição final; todas a R$ 20,40 no último pregão. */
export const RANKED_COMPANIES: readonly RankedCompanySeed[] = [
  'AAAA3',
  'BBBB3',
  'CCCC3',
  'DDDD3',
  'EEEE3',
  'FFFF3',
  'GGGG3',
].map((ticker, index) => ({
  number: index + 1,
  ticker,
  ebit: String(300_000_000 - index * 10_000_000),
  close: '20.4',
}));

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

async function seedRankedCompany(prisma: PrismaService, seed: RankedCompanySeed): Promise<void> {
  const records = new PrismaMarketRecordsRepository(prisma);
  const cnpj = cnpjFor(seed.number);
  const name = `Empresa ${seed.ticker}`;
  await records.saveCompanies([aCompany({ cnpj, legalName: name, tradeName: name })]);
  await new PrismaFinancialStatementRepository(prisma).saveAll([
    aFinancialStatement()
      .withCnpj(cnpj.value)
      .withType('ANNUAL')
      .withVersion(1)
      .withReferenceDate('2026-06-30')
      .withReceivedAt('2026-08-12')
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

/** Base com cotações e balanços para que o `screening` calcule um ranking no último pregão. */
export async function seedRankedMarket(prisma: PrismaService): Promise<void> {
  for (const seed of RANKED_COMPANIES) await seedRankedCompany(prisma, seed);
}
