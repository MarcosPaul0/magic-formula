import type { Cnpj, LocalDate } from '@mf/shared-kernel';

import type { Company } from '../model/company.aggregate.js';
import type { TickerListing } from '../model/ticker-listing.entity.js';
import type { BenchmarkName, BenchmarkPoint } from '../value-objects/benchmark-point.vo.js';
import type { Quote } from '../value-objects/quote.vo.js';
import type { SectorClassification } from '../value-objects/sector-classification.vo.js';

/** Registros de chave natural: reimportar termina com uma linha por chave, sem apagar as demais. */
export interface MarketRecordsRepository {
  saveCompanies(companies: readonly Company[]): Promise<void>;
  saveTickerListings(listings: readonly TickerListing[]): Promise<void>;
  deleteTickerListingsOf(companies: readonly Cnpj[]): Promise<void>;
  saveQuotes(quotes: readonly Quote[]): Promise<void>;
  saveBenchmarkPoints(points: readonly BenchmarkPoint[]): Promise<void>;
  /** SET-04: a planilha nova substitui a anterior inteira. */
  replaceSectorClassifications(classifications: readonly SectorClassification[]): Promise<void>;
  lastSessionDate(): Promise<LocalDate | undefined>;
  lastBenchmarkDate(benchmark: BenchmarkName): Promise<LocalDate | undefined>;
}
