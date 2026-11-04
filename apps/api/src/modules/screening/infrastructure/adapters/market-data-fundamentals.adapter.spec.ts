import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import type { CompanyFundamentals, FundamentalsAsOfQuery } from '../../../market-data/index.js';
import { MarketDataFundamentalsAdapter } from './market-data-fundamentals.adapter.js';

const COMPANY: CompanyFundamentals = {
  cnpj: '84429695000111',
  name: 'WEG SA',
  status: 'ATIVO',
  issuerStatus: 'FASE OPERACIONAL',
  market: 'BOLSA',
  cvmSector: 'Máquinas',
  b3EconomicSector: 'Bens Industriais',
  tickers: [
    {
      ticker: 'WEGE3',
      shareClass: 'ON',
      isActive: true,
      market: 'Bolsa',
      specification: 'ON      NM',
      lastClose: '46.16',
      lastTradeDate: '2026-10-27',
      sessionsSinceLastTrade: 0,
      averageVolume: '1003920441.5',
      averageQuantity: '21748.25',
    },
    {
      ticker: 'WEGE4',
      shareClass: 'PN',
      isActive: false,
      market: undefined,
      specification: undefined,
      lastClose: undefined,
      lastTradeDate: undefined,
      sessionsSinceLastTrade: undefined,
      averageVolume: '0',
      averageQuantity: '0',
    },
  ],
  statement: {
    type: 'QUARTERLY',
    referenceDate: '2026-06-30',
    version: 2,
    receivedAt: '2026-08-12',
    currentVersionReceivedAt: '2026-08-12',
    link: 'http://www.rad.cvm.gov.br/documento',
    hasEmptyCurrentVersion: true,
    ebitTtm: '7804262000',
    ebitTerms: [],
    missingFigures: ['fixedAssets'],
    figures: {
      currentAssets: '1000.5',
      cash: '100',
      financialInvestments: '50',
      currentLiabilities: '400',
      currentLoans: '40',
      nonCurrentLoans: '70',
      fixedAssets: undefined,
      equity: '900',
      minorityInterest: '9',
      leaseLiabilities: '14',
    },
    figureSources: {},
    shares: { commonOutstanding: '4197317998', preferredOutstanding: '12' },
    previousTotalShares: undefined,
  },
};

class FakeFacade {
  readonly queries: FundamentalsAsOfQuery[] = [];

  constructor(
    private readonly companies: readonly CompanyFundamentals[],
    private readonly session?: string,
  ) {}

  fundamentalsAsOf(query: FundamentalsAsOfQuery): Promise<readonly CompanyFundamentals[]> {
    this.queries.push(query);
    return Promise.resolve(this.companies);
  }

  lastSessionAsOf(): Promise<string | undefined> {
    return Promise.resolve(this.session);
  }
}

const QUERY = {
  asOf: localDate('2026-10-30'),
  liquidityWindowSessions: 42,
  lookbackSessions: 6,
  maxSessionsWithoutTrade: 5,
};

async function factsOf(company: CompanyFundamentals) {
  const [facts] = await new MarketDataFundamentalsAdapter(
    new FakeFacade([company]),
  ).fundamentalsAsOf(QUERY);
  if (!facts) throw new Error('deveria traduzir a empresa');
  return facts;
}

describe('RF-IND MarketDataFundamentalsAdapter', () => {
  it('API-09 passes the as-of date and the windows to the facade as plain values', async () => {
    const facade = new FakeFacade([]);

    await new MarketDataFundamentalsAdapter(facade).fundamentalsAsOf(QUERY);

    expect(facade.queries).toEqual([
      {
        asOf: '2026-10-30',
        liquidityWindowSessions: 42,
        lookbackSessions: 6,
        maxSessionsWithoutTrade: 5,
      },
    ]);
  });

  it('API-09 translates the company registry fields', async () => {
    const facts = await factsOf(COMPANY);

    expect(facts).toMatchObject({
      cnpj: '84429695000111',
      name: 'WEG SA',
      status: 'ATIVO',
      issuerStatus: 'FASE OPERACIONAL',
      cvmSector: 'Máquinas',
      b3EconomicSector: 'Bens Industriais',
    });
  });

  it('API-09 translates the tickers into decimals, keeping what is undefined', async () => {
    const { tickers } = await factsOf(COMPANY);

    expect(tickers[0]).toMatchObject({
      ticker: 'WEGE3',
      shareClass: 'ON',
      isActive: true,
      market: 'Bolsa',
      specification: 'ON      NM',
    });
    expect(tickers[0]?.lastClose?.toString()).toBe('46.16');
    expect(tickers[0]?.averageVolume.toString()).toBe('1003920441.5');
    expect(tickers[0]?.averageQuantity.toString()).toBe('21748.25');
    expect(tickers[1]).toMatchObject({
      isActive: false,
      market: undefined,
      specification: undefined,
      lastClose: undefined,
    });
    expect(tickers[1]?.averageVolume.isZero()).toBe(true);
  });

  it('API-09 translates the statement into dates and decimals', async () => {
    const { statement } = await factsOf(COMPANY);

    expect(statement?.referenceDate.toString()).toBe('2026-06-30');
    expect(statement?.currentVersionReceivedAt.toString()).toBe('2026-08-12');
    expect(statement?.hasEmptyCurrentVersion).toBe(true);
    expect(statement?.ebitTtm?.toString()).toBe('7804262000');
    expect(statement?.missingFigures).toEqual(['fixedAssets']);
    expect(statement?.shares?.commonOutstanding.toString()).toBe('4197317998');
    expect(statement?.shares?.preferredOutstanding.toString()).toBe('12');
    const figures = statement?.figures;
    expect(figures?.currentAssets?.toString()).toBe('1000.5');
    expect(figures?.cash?.toString()).toBe('100');
    expect(figures?.financialInvestments?.toString()).toBe('50');
    expect(figures?.currentLiabilities?.toString()).toBe('400');
    expect(figures?.currentLoans?.toString()).toBe('40');
    expect(figures?.nonCurrentLoans?.toString()).toBe('70');
    expect(figures?.fixedAssets).toBeUndefined();
    expect(figures?.equity?.toString()).toBe('900');
    expect(figures?.minorityInterest?.toString()).toBe('9');
    expect(figures?.leaseLiabilities.toString()).toBe('14');
  });

  it('API-09 keeps a company without a statement and a statement without shares', async () => {
    const withoutStatement = await factsOf({ ...COMPANY, statement: undefined });
    const statement = COMPANY.statement;
    if (!statement) throw new Error('a fixture tem demonstração');
    const withoutShares = await factsOf({
      ...COMPANY,
      statement: { ...statement, shares: undefined },
    });

    expect(withoutStatement.statement).toBeUndefined();
    expect(withoutShares.statement?.shares).toBeUndefined();
  });

  it('API-09 throws on a corrupted decimal', async () => {
    const [ticker] = COMPANY.tickers;
    if (!ticker) throw new Error('a fixture tem ticker');
    const corrupted = { ...COMPANY, tickers: [{ ...ticker, averageVolume: 'abc' }] };

    await expect(factsOf(corrupted)).rejects.toThrow();
  });

  it('API-09 translates the last session into a date, or nothing', async () => {
    const found = await new MarketDataFundamentalsAdapter(
      new FakeFacade([], '2026-10-30'),
    ).lastSessionAsOf(localDate('2026-10-31'));
    const none = await new MarketDataFundamentalsAdapter(new FakeFacade([])).lastSessionAsOf(
      localDate('2026-10-31'),
    );

    expect(found?.toString()).toBe('2026-10-30');
    expect(none).toBeUndefined();
  });
});
