import { Decimal, type LocalDate } from '@mf/shared-kernel';

import {
  issuerCodeOf,
  type ListedTicker,
  TickerCompletionPolicy,
} from '../../../domain/policies/ticker-completion.policy.js';
import {
  CurrentStatementSelector,
  type SelectedStatement,
} from '../../../domain/services/current-statement.selector.js';
import { TrailingTwelveMonthsCalculator } from '../../../domain/services/trailing-twelve-months.calculator.js';
import type {
  StatementFacts,
  StatementFigureName,
} from '../../../domain/value-objects/statement-facts.vo.js';
import type {
  CompanyListing,
  CompanyRecord,
  FundamentalsReader,
  FundamentalsSnapshot,
  TickerActivity,
} from '../../ports/fundamentals-reader.port.js';
import type {
  CompanyFundamentalsReadModel,
  CompanyStatementReadModel,
  CompanyTickerReadModel,
  StatementFiguresReadModel,
} from '../../read-models/company-fundamentals.read-model.js';
import type { GetFundamentalsAsOfQuery } from './get-fundamentals-as-of.query.js';

/** 03 §2.2 e §2.4. Patrimônio e minoritários são opcionais aqui: só `screening` sabe se os usa. */
const REQUIRED_FIGURES = [
  'currentAssets',
  'cash',
  'financialInvestments',
  'currentLiabilities',
  'currentLoans',
  'nonCurrentLoans',
  'fixedAssets',
] as const;

function groupBy<T>(items: readonly T[], keyOf: (item: T) => string): ReadonlyMap<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const group = groups.get(keyOf(item));
    if (group) group.push(item);
    else groups.set(keyOf(item), [item]);
  }
  return groups;
}

function figuresOf(selected: SelectedStatement): StatementFiguresReadModel {
  const figure = (name: StatementFigureName) =>
    selected.statement.lines
      .find(
        (line) =>
          line.figure === name && line.scope === selected.scope && line.periodOrder === 'LATEST',
      )
      ?.value.toString();
  return {
    currentAssets: figure('currentAssets'),
    cash: figure('cash'),
    financialInvestments: figure('financialInvestments'),
    currentLiabilities: figure('currentLiabilities'),
    currentLoans: figure('currentLoans'),
    nonCurrentLoans: figure('nonCurrentLoans'),
    fixedAssets: figure('fixedAssets'),
    equity: figure('equity'),
    minorityInterest: figure('minorityInterest'),
    leaseLiabilities: figure('leaseLiabilities') ?? '0',
  };
}

function statementOf(
  statements: readonly StatementFacts[],
  asOf: LocalDate,
): CompanyStatementReadModel | undefined {
  const selected = CurrentStatementSelector.select(statements, asOf);
  if (!selected) return undefined;
  const { statement, scope, hasEmptyCurrentVersion, currentVersionReceivedAt, previousShares } =
    selected;
  const ebitTtm = TrailingTwelveMonthsCalculator.calculate({
    current: statement,
    scope,
    statements,
    asOf,
  });
  const figures = figuresOf(selected);
  return {
    type: statement.type,
    referenceDate: statement.referenceDate.toString(),
    version: statement.version,
    receivedAt: statement.receivedAt.toString(),
    currentVersionReceivedAt: currentVersionReceivedAt.toString(),
    link: statement.link,
    hasEmptyCurrentVersion,
    ebitTtm: ebitTtm.ok ? ebitTtm.value.toString() : undefined,
    missingFigures: [
      ...(ebitTtm.ok ? [] : ebitTtm.error.missingTerms),
      ...REQUIRED_FIGURES.filter((name) => figures[name] === undefined),
    ],
    figures,
    shares: statement.shares && {
      commonOutstanding: statement.shares.commonOutstanding.toString(),
      preferredOutstanding: statement.shares.preferredOutstanding.toString(),
    },
    previousTotalShares: previousShares?.commonOutstanding
      .plus(previousShares.preferredOutstanding)
      .toString(),
  };
}

function tickerOf(
  listing: ListedTicker,
  activity: TickerActivity | undefined,
  maxSessionsWithoutTrade: number,
): CompanyTickerReadModel {
  const hasRecentTrade =
    activity !== undefined && activity.sessionsSinceLastTrade <= maxSessionsWithoutTrade;
  return {
    ticker: listing.ticker,
    shareClass: listing.shareClass,
    isActive: listing.isActive,
    market: listing.market,
    specification: activity?.specification,
    lastClose: hasRecentTrade ? activity.lastClose.toString() : undefined,
    sessionsSinceLastTrade: activity?.sessionsSinceLastTrade,
    averageVolume: (activity?.averageVolume ?? Decimal.ZERO).toString(),
    averageQuantity: (activity?.averageQuantity ?? Decimal.ZERO).toString(),
  };
}

/** Monta um `CompanyFundamentals` por CNPJ, em ordem de CNPJ (PIT-07). */
export class GetFundamentalsAsOfHandler {
  constructor(
    private readonly reader: FundamentalsReader,
    private readonly issuerCodeCorrections: ReadonlyMap<string, string>,
  ) {}

  async execute(query: GetFundamentalsAsOfQuery): Promise<readonly CompanyFundamentalsReadModel[]> {
    const snapshot = await this.reader.read({
      asOf: query.asOf,
      liquidityWindowSessions: query.liquidityWindowSessions,
      lookbackSessions: query.lookbackSessions,
    });
    const listingsByCnpj = groupBy(snapshot.listings, (listing) => listing.cnpj);
    const statementsByCnpj = groupBy(snapshot.statements, (statement) => statement.cnpj);
    const activityByTicker = new Map(
      snapshot.tickerActivity.map((activity) => [activity.ticker, activity]),
    );
    const sectorByIssuerCode = new Map(
      snapshot.economicSectors.map((sector) => [sector.issuerCode, sector.economicSector]),
    );
    return [...snapshot.companies]
      .sort((left, right) => (left.cnpj < right.cnpj ? -1 : 1))
      .map((company) => {
        const listings = this.completeTickers(company, listingsByCnpj, snapshot);
        return {
          ...company,
          b3EconomicSector: listings
            .map(({ ticker }) => sectorByIssuerCode.get(issuerCodeOf(ticker)))
            .find((sector) => sector !== undefined),
          tickers: listings.map((listing) =>
            tickerOf(listing, activityByTicker.get(listing.ticker), query.maxSessionsWithoutTrade),
          ),
          statement: statementOf(
            (statementsByCnpj.get(company.cnpj) ?? []).map(({ facts }) => facts),
            query.asOf,
          ),
        };
      });
  }

  private completeTickers(
    company: CompanyRecord,
    listingsByCnpj: ReadonlyMap<string, readonly CompanyListing[]>,
    snapshot: FundamentalsSnapshot,
  ): readonly ListedTicker[] {
    return TickerCompletionPolicy.complete({
      cnpj: company.cnpj,
      listings: listingsByCnpj.get(company.cnpj) ?? [],
      quotedTickers: snapshot.tickerActivity,
      issuerCodeCorrections: this.issuerCodeCorrections,
    });
  }
}
