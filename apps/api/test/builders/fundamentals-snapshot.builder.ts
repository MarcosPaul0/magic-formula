import type {
  CompanyListing,
  CompanyRecord,
  EconomicSectorRecord,
  FundamentalsSnapshot,
  TickerActivity,
} from '../../src/modules/market-data/application/ports/fundamentals-reader.port.js';
import type { StatementFacts } from '../../src/modules/market-data/domain/value-objects/statement-facts.vo.js';
import { localDate } from './dates.js';
import { decimal } from './statement-facts.builder.js';

export const WEG_CNPJ = '84429695000111';

export function aCompanyRecord(overrides: Partial<CompanyRecord> = {}): CompanyRecord {
  return {
    cnpj: WEG_CNPJ,
    name: 'WEG S.A.',
    status: 'ATIVO',
    issuerStatus: 'FASE OPERACIONAL',
    cvmSector: 'Máquinas, Equipamentos, Veículos e Peças',
    market: 'BOLSA',
    ...overrides,
  };
}

export function aCompanyListing(overrides: Partial<CompanyListing> = {}): CompanyListing {
  return {
    cnpj: WEG_CNPJ,
    ticker: 'WEGE3',
    shareClass: 'ON',
    isActive: true,
    market: 'Bolsa',
    ...overrides,
  };
}

export interface TickerActivityOptions {
  readonly ticker?: string;
  readonly specification?: string;
  readonly lastClose?: string;
  readonly lastTradeDate?: string;
  readonly sessionsSinceLastTrade?: number;
  readonly averageVolume?: string;
  readonly averageQuantity?: string;
}

export function aTickerActivity(options: TickerActivityOptions = {}): TickerActivity {
  return {
    ticker: options.ticker ?? 'WEGE3',
    specification: options.specification ?? 'ON      NM',
    lastClose: decimal(options.lastClose ?? '48.36'),
    lastTradeDate: localDate(options.lastTradeDate ?? '2026-10-30'),
    sessionsSinceLastTrade: options.sessionsSinceLastTrade ?? 0,
    averageVolume: decimal(options.averageVolume ?? '822028790'),
    averageQuantity: decimal(options.averageQuantity ?? '16840900'),
  };
}

class FundamentalsSnapshotBuilder {
  private companies: readonly CompanyRecord[] = [aCompanyRecord()];
  private listings: readonly CompanyListing[] = [aCompanyListing()];
  private statements: readonly StatementFacts[] = [];
  private activity: readonly TickerActivity[] = [];
  private sectors: readonly EconomicSectorRecord[] = [];

  withCompanies(...companies: readonly CompanyRecord[]): this {
    this.companies = companies;
    return this;
  }

  withListings(...listings: readonly CompanyListing[]): this {
    this.listings = listings;
    return this;
  }

  /** Demonstrações da empresa padrão. */
  withStatements(...statements: readonly StatementFacts[]): this {
    this.statements = statements;
    return this;
  }

  withActivity(...activity: readonly TickerActivity[]): this {
    this.activity = activity;
    return this;
  }

  withEconomicSectors(...sectors: readonly EconomicSectorRecord[]): this {
    this.sectors = sectors;
    return this;
  }

  build(): FundamentalsSnapshot {
    return {
      companies: this.companies,
      listings: this.listings,
      statements: this.statements.map((facts) => ({ cnpj: WEG_CNPJ, facts })),
      tickerActivity: this.activity,
      economicSectors: this.sectors,
    };
  }
}

export function aFundamentalsSnapshot(): FundamentalsSnapshotBuilder {
  return new FundamentalsSnapshotBuilder();
}
