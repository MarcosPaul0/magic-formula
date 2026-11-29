import { Decimal, LocalDate } from '@mf/shared-kernel';

import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type {
  CompanyListing,
  CompanyRecord,
  CompanyStatementFacts,
  EconomicSectorRecord,
  FundamentalsReader,
  FundamentalsReadRequest,
  FundamentalsSnapshot,
  TickerActivity,
} from '../../application/ports/fundamentals-reader.port.js';
import type { OutstandingShares } from '../../domain/value-objects/statement-facts.vo.js';
import {
  type CvmStatementRow,
  translateStatementFigures,
} from '../gateways/cvm/cvm-statement-figures.translator.js';
import { storedEnum } from './stored-enum.js';

/**
 * RNF-DES-01 [Adaptação B3]: limita as linhas lidas. Cobre a demonstração vigente na idade máxima
 * aceita (730 dias) e a DFP e o ITR do ano anterior usados no EBIT dos últimos 12 meses.
 */
const STATEMENT_WINDOW_DAYS = 1200;

const SHARE_CLASSES = ['ON', 'PN', 'UNIT', 'BDR'] as const;
const STATEMENT_TYPES = ['QUARTERLY', 'ANNUAL'] as const;
const SCOPES = ['CONSOLIDATED', 'INDIVIDUAL'] as const;
const PERIOD_ORDERS = ['LATEST', 'PREVIOUS'] as const;

function storedDate(stored: string): LocalDate {
  const date = LocalDate.parse(stored);
  if (!date.ok) throw date.error;
  return date.value;
}

function storedDecimal(stored: string): Decimal {
  const value = Decimal.fromString(stored);
  if (!value.ok) throw value.error;
  return value.value;
}

function statementKey(row: {
  readonly cnpj: string;
  readonly referenceDate: string;
  readonly version: number;
  readonly type: string;
}): string {
  return [row.cnpj, row.referenceDate, String(row.version), row.type].join('|');
}

interface ShareCountRow {
  readonly commonPaidIn: string;
  readonly preferredPaidIn: string;
  readonly commonTreasury: string;
  readonly preferredTreasury: string;
}

function outstandingShares(row: ShareCountRow | undefined): OutstandingShares | undefined {
  if (!row) return undefined;
  return {
    commonOutstanding: storedDecimal(row.commonPaidIn).minus(storedDecimal(row.commonTreasury)),
    preferredOutstanding: storedDecimal(row.preferredPaidIn).minus(
      storedDecimal(row.preferredTreasury),
    ),
  };
}

interface QuoteRow {
  readonly ticker: string;
  readonly sessionDate: string;
  readonly close: string;
  readonly volume: string;
  readonly quantity: string;
  readonly specification: string;
}

function average(total: Decimal, count: number): Decimal {
  const result = total.dividedBy(Decimal.fromInteger(count));
  if (!result.ok) throw result.error;
  return result.value;
}

/** Recebe as cotações do pregão mais recente para o mais antigo. */
function toTickerActivity(
  quotes: readonly QuoteRow[],
  sessions: readonly string[],
  liquidityWindowSessions: number,
): TickerActivity | undefined {
  const [lastQuote] = quotes;
  if (!lastQuote) return undefined;
  const windowSessions = new Set(sessions.slice(0, liquidityWindowSessions));
  const windowQuotes = quotes.filter((quote) => windowSessions.has(quote.sessionDate));
  const sumOf = (valueOf: (quote: QuoteRow) => string) =>
    windowQuotes.reduce((sum, quote) => sum.plus(storedDecimal(valueOf(quote))), Decimal.ZERO);
  return {
    ticker: lastQuote.ticker,
    specification: lastQuote.specification,
    lastClose: storedDecimal(lastQuote.close),
    lastTradeDate: storedDate(lastQuote.sessionDate),
    sessionsSinceLastTrade: sessions.indexOf(lastQuote.sessionDate),
    // UNI-11: pregão sem cotação do ticker conta zero, porque o divisor são os pregões da janela.
    averageVolume: average(
      sumOf((quote) => quote.volume),
      windowSessions.size,
    ),
    averageQuantity: average(
      sumOf((quote) => quote.quantity),
      windowSessions.size,
    ),
  };
}

export class PrismaFundamentalsReader implements FundamentalsReader {
  constructor(private readonly prisma: PrismaService) {}

  async read(request: FundamentalsReadRequest): Promise<FundamentalsSnapshot> {
    return {
      companies: await this.readCompanies(),
      listings: await this.readListings(),
      statements: await this.readStatements(request.asOf),
      tickerActivity: await this.readTickerActivity(request),
      economicSectors: await this.readEconomicSectors(),
    };
  }

  async lastSessionAsOf(date: LocalDate): Promise<LocalDate | undefined> {
    const { _max } = await this.prisma.client().dailyQuote.aggregate({
      where: { sessionDate: { lte: date.toString() } },
      _max: { sessionDate: true },
    });
    return _max.sessionDate === null ? undefined : storedDate(_max.sessionDate);
  }

  private async readCompanies(): Promise<readonly CompanyRecord[]> {
    const rows = await this.prisma.client().company.findMany({
      select: {
        cnpj: true,
        legalName: true,
        status: true,
        issuerStatus: true,
        sector: true,
        market: true,
      },
      orderBy: { cnpj: 'asc' },
    });
    return rows.map((row) => ({
      cnpj: row.cnpj,
      name: row.legalName,
      status: row.status,
      issuerStatus: row.issuerStatus ?? undefined,
      cvmSector: row.sector ?? undefined,
      market: row.market ?? undefined,
    }));
  }

  private async readListings(): Promise<readonly CompanyListing[]> {
    const rows = await this.prisma.client().tickerListing.findMany({
      select: { ticker: true, cnpj: true, shareClass: true, isActive: true, market: true },
      orderBy: { ticker: 'asc' },
    });
    return rows.map((row) => ({
      cnpj: row.cnpj,
      ticker: row.ticker,
      shareClass: storedEnum(row.shareClass, SHARE_CLASSES),
      isActive: row.isActive,
      market: row.market ?? undefined,
    }));
  }

  private async readEconomicSectors(): Promise<readonly EconomicSectorRecord[]> {
    return this.prisma.client().sectorClassification.findMany({
      select: { issuerCode: true, economicSector: true },
      orderBy: { issuerCode: 'asc' },
    });
  }

  private async readStatements(asOf: LocalDate): Promise<readonly CompanyStatementFacts[]> {
    const referenceDate = {
      gte: asOf.plusDays(-STATEMENT_WINDOW_DAYS).toString(),
      lte: asOf.toString(),
    };
    const receivedAt = { lte: asOf.toString() };
    const client = this.prisma.client();
    // Sem `select` aninhado: o Prisma buscaria a relação com um parâmetro por coluna da chave de
    // cada demonstração, o que estoura o limite do SQLite na base real (milhares de demonstrações).
    const [headers, shareCounts, lines] = [
      await client.financialStatement.findMany({
        where: { referenceDate, receivedAt },
        select: {
          cnpj: true,
          referenceDate: true,
          version: true,
          type: true,
          receivedAt: true,
          link: true,
        },
        orderBy: [{ cnpj: 'asc' }, { referenceDate: 'asc' }, { version: 'asc' }, { type: 'asc' }],
      }),
      await client.shareCount.findMany({
        where: { referenceDate, statement: { receivedAt } },
        select: {
          cnpj: true,
          referenceDate: true,
          version: true,
          type: true,
          commonPaidIn: true,
          preferredPaidIn: true,
          commonTreasury: true,
          preferredTreasury: true,
        },
      }),
      await client.statementLine.findMany({
        where: { referenceDate, statement: { receivedAt } },
        select: {
          cnpj: true,
          referenceDate: true,
          version: true,
          type: true,
          scope: true,
          accountCode: true,
          periodOrder: true,
          periodStart: true,
          periodEnd: true,
          description: true,
          value: true,
        },
      }),
    ];
    const shareCountByStatement = new Map(shareCounts.map((row) => [statementKey(row), row]));
    const rowsByStatement = new Map<string, CvmStatementRow[]>();
    for (const line of lines) {
      const rows = rowsByStatement.get(statementKey(line)) ?? [];
      rows.push({
        scope: storedEnum(line.scope, SCOPES),
        accountCode: line.accountCode,
        periodOrder: storedEnum(line.periodOrder, PERIOD_ORDERS),
        periodStart: storedDate(line.periodStart),
        periodEnd: storedDate(line.periodEnd),
        description: line.description,
        value: storedDecimal(line.value),
      });
      rowsByStatement.set(statementKey(line), rows);
    }
    return headers.map((header) => ({
      cnpj: header.cnpj,
      facts: {
        type: storedEnum(header.type, STATEMENT_TYPES),
        referenceDate: storedDate(header.referenceDate),
        version: header.version,
        receivedAt: storedDate(header.receivedAt),
        link: header.link,
        lines: translateStatementFigures(rowsByStatement.get(statementKey(header)) ?? []),
        shares: outstandingShares(shareCountByStatement.get(statementKey(header))),
      },
    }));
  }

  private async readTickerActivity(
    request: FundamentalsReadRequest,
  ): Promise<readonly TickerActivity[]> {
    const sessions = await this.readSessions(request);
    const oldestSession = sessions.at(-1);
    if (oldestSession === undefined) return [];
    const quotes = await this.prisma.client().dailyQuote.findMany({
      where: { sessionDate: { gte: oldestSession, lte: request.asOf.toString() } },
      select: {
        ticker: true,
        sessionDate: true,
        close: true,
        volume: true,
        quantity: true,
        specification: true,
      },
      orderBy: [{ ticker: 'asc' }, { sessionDate: 'desc' }],
    });
    const quotesByTicker = new Map<string, QuoteRow[]>();
    for (const quote of quotes) {
      const tickerQuotes = quotesByTicker.get(quote.ticker) ?? [];
      tickerQuotes.push(quote);
      quotesByTicker.set(quote.ticker, tickerQuotes);
    }
    return [...quotesByTicker.values()].flatMap((tickerQuotes) => {
      const activity = toTickerActivity(tickerQuotes, sessions, request.liquidityWindowSessions);
      return activity ? [activity] : [];
    });
  }

  /** Pregão é uma data com alguma cotação importada, do mais recente para o mais antigo. */
  private async readSessions(request: FundamentalsReadRequest): Promise<readonly string[]> {
    const rows = await this.prisma.client().dailyQuote.groupBy({
      by: ['sessionDate'],
      where: { sessionDate: { lte: request.asOf.toString() } },
      orderBy: { sessionDate: 'desc' },
      take: Math.max(request.liquidityWindowSessions, request.lookbackSessions),
    });
    return rows.map((row) => row.sessionDate);
  }
}
