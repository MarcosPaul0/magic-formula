import { Decimal, LocalDate } from '@mf/shared-kernel';

import type { CompanyFundamentals, MarketDataFacade } from '../../../market-data/index.js';
import type {
  FundamentalsProvider,
  FundamentalsQuery,
} from '../../application/ports/fundamentals-provider.port.js';
import type {
  CompanyFacts,
  CompanyStatementFacts,
} from '../../domain/value-objects/company-facts.vo.js';
import type { TickerFacts } from '../../domain/value-objects/ticker-facts.vo.js';

type FundamentalsFacade = Pick<MarketDataFacade, 'fundamentalsAsOf' | 'lastSessionAsOf'>;
type CompanyStatement = NonNullable<CompanyFundamentals['statement']>;
type CompanyTicker = CompanyFundamentals['tickers'][number];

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

function toTickerFacts(ticker: CompanyTicker): TickerFacts {
  return {
    ticker: ticker.ticker,
    shareClass: ticker.shareClass,
    isActive: ticker.isActive,
    market: ticker.market,
    specification: ticker.specification,
    lastClose: toOptionalDecimal(ticker.lastClose),
    averageVolume: toDecimal(ticker.averageVolume),
    averageQuantity: toDecimal(ticker.averageQuantity),
  };
}

function toStatementFacts(statement: CompanyStatement): CompanyStatementFacts {
  const { figures, shares } = statement;
  return {
    referenceDate: toDate(statement.referenceDate),
    currentVersionReceivedAt: toDate(statement.currentVersionReceivedAt),
    hasEmptyCurrentVersion: statement.hasEmptyCurrentVersion,
    ebitTtm: toOptionalDecimal(statement.ebitTtm),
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
