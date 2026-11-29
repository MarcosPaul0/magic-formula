import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import {
  aCompanyListing,
  aCompanyRecord,
  aFundamentalsSnapshot,
  aTickerActivity,
} from '../../../../../../test/builders/fundamentals-snapshot.builder.js';
import {
  aFigureLine,
  aStatementFacts,
  decimal,
} from '../../../../../../test/builders/statement-facts.builder.js';
import { FakeFundamentalsReader } from '../../../../../../test/fakes/fake-fundamentals.reader.js';
import type { StatementFacts } from '../../../domain/value-objects/statement-facts.vo.js';
import type { FundamentalsSnapshot } from '../../ports/fundamentals-reader.port.js';
import { GetFundamentalsAsOfHandler } from './get-fundamentals-as-of.handler.js';

const AS_OF = '2026-10-30';

async function fundamentals(
  snapshot: FundamentalsSnapshot,
  corrections: ReadonlyMap<string, string> = new Map(),
) {
  const reader = new FakeFundamentalsReader(snapshot);
  const handler = new GetFundamentalsAsOfHandler(reader, corrections);
  const companies = await handler.execute({
    asOf: localDate(AS_OF),
    liquidityWindowSessions: 42,
    lookbackSessions: 60,
    maxSessionsWithoutTrade: 5,
  });
  return { companies, reader };
}

const delayedTicker = async (sessionsSinceLastTrade: number) => {
  const { companies } = await fundamentals(
    aFundamentalsSnapshot().withActivity(aTickerActivity({ sessionsSinceLastTrade })).build(),
  );
  return companies[0]?.tickers[0];
};

const balanceLine = (figure: Parameters<typeof aFigureLine>[0]) =>
  aFigureLine({ periodStart: '2026-09-30', periodEnd: '2026-09-30', ...figure });

const COMPLETE_BALANCE = [
  balanceLine({ figure: 'currentAssets', value: '100' }),
  balanceLine({ figure: 'cash', value: '10' }),
  balanceLine({ figure: 'financialInvestments', value: '20' }),
  balanceLine({ figure: 'currentLiabilities', value: '50' }),
  balanceLine({ figure: 'currentLoans', value: '5' }),
  balanceLine({ figure: 'nonCurrentLoans', value: '7' }),
  balanceLine({ figure: 'fixedAssets', value: '30' }),
  balanceLine({ figure: 'equity', value: '60' }),
  balanceLine({ figure: 'minorityInterest', value: '1' }),
  balanceLine({ figure: 'leaseLiabilities', value: '4' }),
];

const ANNUAL = aStatementFacts()
  .annual('2025-12-31')
  .withReceivedAt('2026-02-25')
  .withLines(aFigureLine({ periodStart: '2025-01-01', periodEnd: '2025-12-31', value: '1000' }))
  .build();

const QUARTERLY = aStatementFacts()
  .quarterly('2026-09-30')
  .withReceivedAt('2026-10-21')
  .withShares('4197000000', '0')
  .withLines(
    ...COMPLETE_BALANCE,
    aFigureLine({ periodStart: '2026-01-01', periodEnd: '2026-09-30', value: '300' }),
    aFigureLine({
      periodOrder: 'PREVIOUS',
      periodStart: '2025-01-01',
      periodEnd: '2025-09-30',
      value: '200',
    }),
  )
  .build();

function documentOf(statement: StatementFacts) {
  return {
    type: statement.type,
    referenceDate: statement.referenceDate.toString(),
    version: statement.version,
    receivedAt: statement.receivedAt.toString(),
    link: statement.link,
  };
}

const ebitSource = (value: string) => [
  {
    accountCode: '3.05',
    description: 'Resultado Antes do Resultado Financeiro',
    value: decimal(value),
  },
];

describe('GetFundamentalsAsOfHandler', () => {
  it('PIT-05 drops the price when the last trade is beyond the allowed delay', async () => {
    const ticker = await delayedTicker(6);

    expect(ticker?.lastClose).toBeUndefined();
    expect(ticker?.sessionsSinceLastTrade).toBe(6);
  });

  it('PIT-05 keeps the price when the delay is exactly the allowed one', async () => {
    const ticker = await delayedTicker(5);

    expect(ticker?.lastClose).toBe('48.36');
  });

  it('PIT-05 keeps the price of a ticker traded in the last session', async () => {
    const ticker = await delayedTicker(0);

    expect(ticker).toEqual({
      ticker: 'WEGE3',
      shareClass: 'ON',
      isActive: true,
      market: 'Bolsa',
      specification: 'ON      NM',
      lastClose: '48.36',
      lastTradeDate: '2026-10-30',
      sessionsSinceLastTrade: 0,
      averageVolume: '822028790',
      averageQuantity: '16840900',
    });
  });

  it('PIT-05 leaves a ticker without quotes with no price and zero averages', async () => {
    const { companies } = await fundamentals(aFundamentalsSnapshot().build());

    expect(companies[0]?.tickers).toEqual([
      {
        ticker: 'WEGE3',
        shareClass: 'ON',
        isActive: true,
        market: 'Bolsa',
        specification: undefined,
        lastClose: undefined,
        lastTradeDate: undefined,
        sessionsSinceLastTrade: undefined,
        averageVolume: '0',
        averageQuantity: '0',
      },
    ]);
  });

  it('asks the reader for the requested windows', async () => {
    const { reader } = await fundamentals(aFundamentalsSnapshot().build());

    expect(reader.lastRequest).toEqual({
      asOf: localDate(AS_OF),
      liquidityWindowSessions: 42,
      lookbackSessions: 60,
    });
  });

  it('builds the statement facts of the current statement in the chosen scope', async () => {
    const snapshot = aFundamentalsSnapshot().withStatements(ANNUAL, QUARTERLY).build();

    const { companies } = await fundamentals(snapshot);

    expect(companies[0]?.statement).toEqual({
      type: 'QUARTERLY',
      referenceDate: '2026-09-30',
      version: 1,
      receivedAt: '2026-10-21',
      currentVersionReceivedAt: '2026-10-21',
      link: QUARTERLY.link,
      hasEmptyCurrentVersion: false,
      ebitTtm: '1100',
      ebitTerms: [
        { term: 'ebitYtd', value: '300', document: documentOf(QUARTERLY), sources: [] },
        { term: 'ebitAnnual', value: '1000', document: documentOf(ANNUAL), sources: [] },
        { term: 'ebitPreviousYtd', value: '200', document: documentOf(QUARTERLY), sources: [] },
      ],
      missingFigures: [],
      figures: {
        currentAssets: '100',
        cash: '10',
        financialInvestments: '20',
        currentLiabilities: '50',
        currentLoans: '5',
        nonCurrentLoans: '7',
        fixedAssets: '30',
        equity: '60',
        minorityInterest: '1',
        leaseLiabilities: '4',
      },
      figureSources: {
        currentAssets: [],
        cash: [],
        financialInvestments: [],
        currentLiabilities: [],
        currentLoans: [],
        nonCurrentLoans: [],
        fixedAssets: [],
        equity: [],
        minorityInterest: [],
        leaseLiabilities: [],
      },
      shares: { commonOutstanding: '4197000000', preferredOutstanding: '0' },
    });
  });

  it('reports the missing terms and accounts instead of failing', async () => {
    const individualOnly = aStatementFacts()
      .quarterly('2026-09-30')
      .withReceivedAt('2026-10-21')
      .withLines(balanceLine({ figure: 'currentAssets', scope: 'INDIVIDUAL', value: '100' }))
      .build();
    const snapshot = aFundamentalsSnapshot().withStatements(individualOnly).build();

    const { companies } = await fundamentals(snapshot);
    const statement = companies[0]?.statement;

    expect(statement?.ebitTtm).toBeUndefined();
    expect(statement?.missingFigures).toEqual([
      'ebitYtd',
      'cash',
      'financialInvestments',
      'currentLiabilities',
      'currentLoans',
      'nonCurrentLoans',
      'fixedAssets',
    ]);
    expect(statement?.figures.currentAssets).toBe('100');
    expect(statement?.figures.leaseLiabilities).toBe('0');
    expect(statement?.shares).toBeUndefined();
  });

  it('marks the empty current version and uses the previous statement', async () => {
    const emptyCurrent = aStatementFacts()
      .quarterly('2026-09-30')
      .withVersion(2)
      .withReceivedAt('2026-10-28')
      .build();
    const snapshot = aFundamentalsSnapshot()
      .withStatements(ANNUAL, QUARTERLY, emptyCurrent)
      .build();

    const { companies } = await fundamentals(snapshot);

    expect(companies[0]?.statement?.hasEmptyCurrentVersion).toBe(true);
    expect(companies[0]?.statement?.version).toBe(1);
    expect(companies[0]?.statement?.currentVersionReceivedAt).toBe('2026-10-28');
  });

  it('leaves the statement undefined when the company has none', async () => {
    const { companies } = await fundamentals(aFundamentalsSnapshot().build());

    expect(companies[0]?.statement).toBeUndefined();
  });

  it('TKR-01 applies the table it receives to the quoted tickers', async () => {
    const csn = aCompanyRecord({ cnpj: '33042730000104', name: 'CSN' });
    const snapshot = aFundamentalsSnapshot()
      .withCompanies(csn)
      .withListings()
      .withActivity(aTickerActivity({ ticker: 'CSNA3', specification: 'ON      ' }))
      .build();

    const { companies } = await fundamentals(snapshot, new Map([['33042730000104', 'CSNA']]));

    expect(companies[0]?.tickers.map((ticker) => ticker.ticker)).toEqual(['CSNA3']);
    expect(companies[0]?.tickers[0]?.lastClose).toBe('48.36');
  });

  it('TKR-02 prices the tickers added by prefix (Klabin with only KLBN11 in the FCA)', async () => {
    const klabin = '89637490000145';
    const snapshot = aFundamentalsSnapshot()
      .withCompanies(aCompanyRecord({ cnpj: klabin, name: 'KLABIN S.A.' }))
      .withListings(aCompanyListing({ cnpj: klabin, ticker: 'KLBN11', shareClass: 'UNIT' }))
      .withActivity(
        aTickerActivity({ ticker: 'KLBN11', specification: 'UNT     N2', lastClose: '20' }),
        aTickerActivity({ ticker: 'KLBN3', specification: 'ON      N2', lastClose: '4' }),
        aTickerActivity({ ticker: 'KLBN4', specification: 'PN      N2', lastClose: '4.1' }),
      )
      .build();

    const { companies } = await fundamentals(snapshot);

    expect(
      companies[0]?.tickers.map(({ ticker, shareClass, lastClose }) => [
        ticker,
        shareClass,
        lastClose,
      ]),
    ).toEqual([
      ['KLBN11', 'UNIT', '20'],
      ['KLBN3', 'ON', '4'],
      ['KLBN4', 'PN', '4.1'],
    ]);
  });

  it('matches the B3 economic sector by the issuer code of the tickers', async () => {
    const snapshot = aFundamentalsSnapshot()
      .withEconomicSectors(
        { issuerCode: 'PETR', economicSector: 'Petróleo, Gás e Biocombustíveis' },
        { issuerCode: 'WEGE', economicSector: 'Bens Industriais' },
      )
      .build();

    const { companies } = await fundamentals(snapshot);

    expect(companies[0]?.b3EconomicSector).toBe('Bens Industriais');
  });

  it('leaves the B3 economic sector undefined when no ticker is classified', async () => {
    const { companies } = await fundamentals(aFundamentalsSnapshot().build());

    expect(companies[0]?.b3EconomicSector).toBeUndefined();
  });

  it('returns one company per CNPJ ordered by CNPJ, keeping its register data', async () => {
    const snapshot = aFundamentalsSnapshot()
      .withCompanies(
        aCompanyRecord({ cnpj: '84429695000111' }),
        aCompanyRecord({
          cnpj: '33000167000101',
          name: 'PETROBRAS',
          issuerStatus: undefined,
          cvmSector: undefined,
        }),
      )
      .build();

    const { companies } = await fundamentals(snapshot);

    expect(companies.map(({ cnpj }) => cnpj)).toEqual(['33000167000101', '84429695000111']);
    expect(companies[0]).toMatchObject({
      name: 'PETROBRAS',
      status: 'ATIVO',
      issuerStatus: undefined,
      cvmSector: undefined,
      tickers: [],
    });
  });
  it('DET-01 returns code, description, value and document of each account used', async () => {
    const quarterly = aStatementFacts()
      .quarterly('2026-09-30')
      .withReceivedAt('2026-10-21')
      .withLines(
        balanceLine({
          figure: 'currentAssets',
          value: '100',
          sources: [
            { accountCode: '1.01', description: 'Ativo Circulante', value: decimal('100') },
          ],
        }),
        balanceLine({
          figure: 'fixedAssets',
          value: '30',
          sources: [{ accountCode: '1.02.03', description: 'Imobilizado', value: decimal('30') }],
        }),
        balanceLine({
          figure: 'leaseLiabilities',
          value: '10',
          sources: [
            { accountCode: '2.01.05.02.04', description: 'Arrendamentos', value: decimal('6') },
            { accountCode: '2.02.02.02.03', description: 'Arrendamentos', value: decimal('4') },
          ],
        }),
        balanceLine({
          figure: 'cash',
          scope: 'INDIVIDUAL',
          value: '99',
          sources: ebitSource('99'),
        }),
      )
      .build();
    const snapshot = aFundamentalsSnapshot().withStatements(quarterly).build();

    const { companies } = await fundamentals(snapshot);

    const document = documentOf(quarterly);
    expect(companies[0]?.statement?.figureSources).toEqual({
      currentAssets: [
        { accountCode: '1.01', description: 'Ativo Circulante', value: '100', document },
      ],
      fixedAssets: [{ accountCode: '1.02.03', description: 'Imobilizado', value: '30', document }],
      leaseLiabilities: [
        { accountCode: '2.01.05.02.04', description: 'Arrendamentos', value: '6', document },
        { accountCode: '2.02.02.02.03', description: 'Arrendamentos', value: '4', document },
      ],
    });
  });

  it('DET-01 points the accounts to the previous statement when the current version is empty', async () => {
    const withSources = aStatementFacts()
      .quarterly('2026-09-30')
      .withReceivedAt('2026-10-21')
      .withLines(
        balanceLine({
          figure: 'currentAssets',
          value: '100',
          sources: [
            { accountCode: '1.01', description: 'Ativo Circulante', value: decimal('100') },
          ],
        }),
      )
      .build();
    const emptyCurrent = aStatementFacts()
      .quarterly('2026-09-30')
      .withVersion(2)
      .withReceivedAt('2026-10-28')
      .build();
    const snapshot = aFundamentalsSnapshot().withStatements(withSources, emptyCurrent).build();

    const { companies } = await fundamentals(snapshot);

    expect(companies[0]?.statement?.figureSources.currentAssets?.[0]?.document).toEqual(
      documentOf(withSources),
    );
  });

  it('DET-02 returns the session date of the last trade of each ticker', async () => {
    const snapshot = aFundamentalsSnapshot()
      .withActivity(aTickerActivity({ lastClose: '46.16', lastTradeDate: '2026-10-27' }))
      .build();

    const { companies } = await fundamentals(snapshot);

    expect(companies[0]?.tickers[0]).toMatchObject({
      lastClose: '46.16',
      lastTradeDate: '2026-10-27',
    });
  });

  it('DET-03 returns each LTM EBIT term with its document and accounts', async () => {
    const annual = aStatementFacts()
      .annual('2025-12-31')
      .withReceivedAt('2026-02-25')
      .withLines(
        aFigureLine({
          periodStart: '2025-01-01',
          periodEnd: '2025-12-31',
          value: '7998741000',
          sources: ebitSource('7998741000'),
        }),
      )
      .build();
    const quarterly = aStatementFacts()
      .quarterly('2026-06-30')
      .withReceivedAt('2026-07-22')
      .withLines(
        balanceLine({
          figure: 'currentAssets',
          periodStart: '2026-06-30',
          periodEnd: '2026-06-30',
        }),
        aFigureLine({ value: '3805395000', sources: ebitSource('3805395000') }),
        aFigureLine({
          periodOrder: 'PREVIOUS',
          periodStart: '2025-01-01',
          periodEnd: '2025-06-30',
          value: '3965329000',
          sources: ebitSource('3965329000'),
        }),
      )
      .build();
    const snapshot = aFundamentalsSnapshot().withStatements(annual, quarterly).build();

    const { companies } = await fundamentals(snapshot);

    const term = (name: string, value: string, statement: StatementFacts) => ({
      term: name,
      value,
      document: documentOf(statement),
      sources: [
        {
          accountCode: '3.05',
          description: 'Resultado Antes do Resultado Financeiro',
          value,
          document: documentOf(statement),
        },
      ],
    });
    expect(companies[0]?.statement?.ebitTtm).toBe('7838807000');
    expect(companies[0]?.statement?.ebitTerms).toEqual([
      term('ebitYtd', '3805395000', quarterly),
      term('ebitAnnual', '7998741000', annual),
      term('ebitPreviousYtd', '3965329000', quarterly),
    ]);
  });

  it('DET-03 returns no terms when the LTM EBIT cannot be calculated', async () => {
    const quarterly = aStatementFacts()
      .quarterly('2026-06-30')
      .withReceivedAt('2026-07-22')
      .withLines(aFigureLine({ value: '300', sources: ebitSource('300') }))
      .build();
    const snapshot = aFundamentalsSnapshot().withStatements(quarterly).build();

    const { companies } = await fundamentals(snapshot);

    expect(companies[0]?.statement?.ebitTtm).toBeUndefined();
    expect(companies[0]?.statement?.ebitTerms).toEqual([]);
  });
});
