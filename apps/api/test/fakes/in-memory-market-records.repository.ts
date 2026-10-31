import type { Cnpj, LocalDate } from '@mf/shared-kernel';

import type { Company } from '../../src/modules/market-data/domain/model/company.aggregate.js';
import type { TickerListing } from '../../src/modules/market-data/domain/model/ticker-listing.entity.js';
import type { MarketRecordsRepository } from '../../src/modules/market-data/domain/repositories/market-records.repository.js';
import type {
  BenchmarkName,
  BenchmarkPoint,
} from '../../src/modules/market-data/domain/value-objects/benchmark-point.vo.js';
import type { Quote } from '../../src/modules/market-data/domain/value-objects/quote.vo.js';
import type { SectorClassification } from '../../src/modules/market-data/domain/value-objects/sector-classification.vo.js';

function latest(dates: readonly LocalDate[]): LocalDate | undefined {
  return [...dates].sort((left, right) => left.compareTo(right)).at(-1);
}

export class InMemoryMarketRecordsRepository implements MarketRecordsRepository {
  companies: readonly Company[] = [];
  listings: readonly TickerListing[] = [];
  quotes: readonly Quote[] = [];
  points: readonly BenchmarkPoint[] = [];
  classifications: readonly SectorClassification[] = [];

  saveCompanies(companies: readonly Company[]): Promise<void> {
    this.companies = [...this.companies, ...companies];
    return Promise.resolve();
  }

  saveTickerListings(listings: readonly TickerListing[]): Promise<void> {
    this.listings = [...this.listings, ...listings];
    return Promise.resolve();
  }

  deleteTickerListingsOf(companies: readonly Cnpj[]): Promise<void> {
    const cnpjs = new Set(companies.map((company) => company.value));
    this.listings = this.listings.filter((listing) => !cnpjs.has(listing.cnpj.value));
    return Promise.resolve();
  }

  saveQuotes(quotes: readonly Quote[]): Promise<void> {
    this.quotes = [...this.quotes, ...quotes];
    return Promise.resolve();
  }

  saveBenchmarkPoints(points: readonly BenchmarkPoint[]): Promise<void> {
    this.points = [...this.points, ...points];
    return Promise.resolve();
  }

  replaceSectorClassifications(classifications: readonly SectorClassification[]): Promise<void> {
    this.classifications = classifications;
    return Promise.resolve();
  }

  lastSessionDate(): Promise<LocalDate | undefined> {
    return Promise.resolve(latest(this.quotes.map((quote) => quote.sessionDate)));
  }

  lastBenchmarkDate(benchmark: BenchmarkName): Promise<LocalDate | undefined> {
    const dates = this.points
      .filter((point) => point.benchmark === benchmark)
      .map((point) => point.date);
    return Promise.resolve(latest(dates));
  }
}
