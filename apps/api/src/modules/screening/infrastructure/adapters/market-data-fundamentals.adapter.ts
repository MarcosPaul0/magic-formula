import { Decimal, LocalDate } from '@mf/shared-kernel';

import type { CompanyFundamentals, MarketDataFacade } from '../../../market-data/index.js';
import type {
  FundamentalsProvider,
  FundamentalsQuery,
} from '../../application/ports/fundamentals-provider.port.js';
import type {
  AccountSourceFacts,
  CompanyFacts,
  CompanyStatementFacts,
  EbitTermFacts,
  FigureSourcesFacts,
  SourceDocumentFacts,
} from '../../domain/value-objects/company-facts.vo.js';
import type { TickerFacts } from '../../domain/value-objects/ticker-facts.vo.js';

type FundamentalsFacade = Pick<MarketDataFacade, 'fundamentalsAsOf' | 'lastSessionAsOf'>;
type CompanyStatement = NonNullable<CompanyFundamentals['statement']>;
type CompanyTicker = CompanyFundamentals['tickers'][number];
type EbitTerm = CompanyStatement['ebitTerms'][number];
type FigureSources = CompanyStatement['figureSources'];
type FigureSource = EbitTerm['sources'][number];
type SourceDocument = EbitTerm['document'];

/** Decimal inválido vindo da base é dado corrompido, e não erro esperado. */
function toDecimal(value: string): Decimal {
  const decimal = Decimal.fromString(value);
  if (!decimal.ok) throw decimal.error;
  return decimal.value;
}

function toOptionalDecimal(value: string | undefined): Decimal | undefined {
  return value === undefined ? undefined : toDecimal(value);
}

function toDate(value: string): LocalDate {
  const date = LocalDate.parse(value);
  if (!date.ok) throw date.error;
  return date.value;
}

function toOptionalDate(value: string | undefined): LocalDate | undefined {
  return value === undefined ? undefined : toDate(value);
}

function toDocument(document: SourceDocument): SourceDocumentFacts {
  return {
    type: document.type,
    referenceDate: toDate(document.referenceDate),
    version: document.version,
    receivedAt: toDate(document.receivedAt),
    link: document.link,
  };
}

function toSource(source: FigureSource): AccountSourceFacts {
  return {
    accountCode: source.accountCode,
    description: source.description,
    value: toDecimal(source.value),
    document: toDocument(source.document),
  };
}

function toEbitTerm(term: EbitTerm): EbitTermFacts {
  return {
    term: term.term,
    value: toDecimal(term.value),
    document: toDocument(term.document),
    sources: term.sources.map(toSource),
  };
}

const FIGURE_NAMES = [
  'currentAssets',
  'cash',
  'financialInvestments',
  'currentLiabilities',
  'currentLoans',
  'nonCurrentLoans',
  'fixedAssets',
  'equity',
  'minorityInterest',
  'leaseLiabilities',
] as const satisfies readonly (keyof FigureSourcesFacts)[];

function toFigureSources(figureSources: FigureSources): FigureSourcesFacts {
  const facts: { [name in keyof FigureSourcesFacts]: FigureSourcesFacts[name] } = {};
  for (const name of FIGURE_NAMES) {
    const sources = figureSources[name];
    if (sources) facts[name] = sources.map(toSource);
  }
  return facts;
}

function toTickerFacts(ticker: CompanyTicker): TickerFacts {
  return {
    ticker: ticker.ticker,
    shareClass: ticker.shareClass,
    isActive: ticker.isActive,
    market: ticker.market,
    specification: ticker.specification,
    lastClose: toOptionalDecimal(ticker.lastClose),
    lastTradeDate: toOptionalDate(ticker.lastTradeDate),
    averageVolume: toDecimal(ticker.averageVolume),
    averageQuantity: toDecimal(ticker.averageQuantity),
  };
}

function toStatementFacts(statement: CompanyStatement): CompanyStatementFacts {
  const { figures, shares } = statement;
  return {
    document: toDocument(statement),
    referenceDate: toDate(statement.referenceDate),
    currentVersionReceivedAt: toDate(statement.currentVersionReceivedAt),
    hasEmptyCurrentVersion: statement.hasEmptyCurrentVersion,
    ebitTtm: toOptionalDecimal(statement.ebitTtm),
    ebitTerms: statement.ebitTerms.map(toEbitTerm),
    missingFigures: statement.missingFigures,
    figures: {
      currentAssets: toOptionalDecimal(figures.currentAssets),
      cash: toOptionalDecimal(figures.cash),
      financialInvestments: toOptionalDecimal(figures.financialInvestments),
      currentLiabilities: toOptionalDecimal(figures.currentLiabilities),
      currentLoans: toOptionalDecimal(figures.currentLoans),
      nonCurrentLoans: toOptionalDecimal(figures.nonCurrentLoans),
      fixedAssets: toOptionalDecimal(figures.fixedAssets),
      equity: toOptionalDecimal(figures.equity),
      minorityInterest: toOptionalDecimal(figures.minorityInterest),
      leaseLiabilities: toDecimal(figures.leaseLiabilities),
    },
    figureSources: toFigureSources(statement.figureSources),
    shares: shares && {
      commonOutstanding: toDecimal(shares.commonOutstanding),
      preferredOutstanding: toDecimal(shares.preferredOutstanding),
    },
    previousTotalShares: toOptionalDecimal(statement.previousTotalShares),
  };
}

function toCompanyFacts(company: CompanyFundamentals): CompanyFacts {
  return {
    cnpj: company.cnpj,
    name: company.name,
    status: company.status,
    issuerStatus: company.issuerStatus,
    cvmSector: company.cvmSector,
    market: company.market,
    b3EconomicSector: company.b3EconomicSector,
    tickers: company.tickers.map(toTickerFacts),
    statement: company.statement && toStatementFacts(company.statement),
  };
}

/** API-09 (ACL): único ponto em que `screening` conhece `market-data`, e só pelo `index.ts`. */
export class MarketDataFundamentalsAdapter implements FundamentalsProvider {
  constructor(private readonly facade: FundamentalsFacade) {}

  async fundamentalsAsOf(query: FundamentalsQuery): Promise<readonly CompanyFacts[]> {
    const companies = await this.facade.fundamentalsAsOf({
      ...query,
      asOf: query.asOf.toString(),
    });
    return companies.map(toCompanyFacts);
  }

  async lastSessionAsOf(date: LocalDate): Promise<LocalDate | undefined> {
    const session = await this.facade.lastSessionAsOf(date.toString());
    return session === undefined ? undefined : toDate(session);
  }
}
