import { type Cnpj, LocalDate } from '@mf/shared-kernel';

import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type { Company } from '../../domain/model/company.aggregate.js';
import type { TickerListing } from '../../domain/model/ticker-listing.entity.js';
import type { MarketRecordsRepository } from '../../domain/repositories/market-records.repository.js';
import type {
  BenchmarkName,
  BenchmarkPoint,
} from '../../domain/value-objects/benchmark-point.vo.js';
import type { Quote } from '../../domain/value-objects/quote.vo.js';
import type { SectorClassification } from '../../domain/value-objects/sector-classification.vo.js';
import { upsertInBatches } from './batched-upsert.js';
import {
  BENCHMARK_POINT_TARGET,
  COMPANY_TARGET,
  QUOTE_TARGET,
  SECTOR_CLASSIFICATION_TARGET,
  TICKER_LISTING_TARGET,
} from './market-records.mapper.js';

function toLocalDate(stored: string | null): LocalDate | undefined {
  if (stored === null) return undefined;
  const date = LocalDate.parse(stored);
  if (!date.ok) throw date.error;
  return date.value;
}

export class PrismaMarketRecordsRepository implements MarketRecordsRepository {
  constructor(private readonly prisma: PrismaService) {}

  saveCompanies(companies: readonly Company[]): Promise<void> {
    return upsertInBatches(this.prisma.client(), COMPANY_TARGET, companies);
  }

  saveTickerListings(listings: readonly TickerListing[]): Promise<void> {
    return upsertInBatches(this.prisma.client(), TICKER_LISTING_TARGET, listings);
  }

  async deleteTickerListingsOf(companies: readonly Cnpj[]): Promise<void> {
    const cnpjs = companies.map((company) => company.value);
    await this.prisma.client().tickerListing.deleteMany({ where: { cnpj: { in: cnpjs } } });
  }

  saveQuotes(quotes: readonly Quote[]): Promise<void> {
    return upsertInBatches(this.prisma.client(), QUOTE_TARGET, quotes);
  }

  saveBenchmarkPoints(points: readonly BenchmarkPoint[]): Promise<void> {
    return upsertInBatches(this.prisma.client(), BENCHMARK_POINT_TARGET, points);
  }

  async replaceSectorClassifications(
    classifications: readonly SectorClassification[],
  ): Promise<void> {
    const client = this.prisma.client();
    await client.sectorClassification.deleteMany();
    await upsertInBatches(client, SECTOR_CLASSIFICATION_TARGET, classifications);
  }

  /** Datas são `YYYY-MM-DD`: o maior texto é a data mais recente. */
  async lastSessionDate(): Promise<LocalDate | undefined> {
    const { _max } = await this.prisma.client().dailyQuote.aggregate({
      _max: { sessionDate: true },
    });
    return toLocalDate(_max.sessionDate);
  }

  async lastBenchmarkDate(benchmark: BenchmarkName): Promise<LocalDate | undefined> {
    const { _max } = await this.prisma.client().benchmarkPoint.aggregate({
      where: { benchmark },
      _max: { pointDate: true },
    });
    return toLocalDate(_max.pointDate);
  }
}
