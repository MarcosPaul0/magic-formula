import type { Company } from '../../domain/model/company.aggregate.js';
import type { TickerListing } from '../../domain/model/ticker-listing.entity.js';
import type { BenchmarkPoint } from '../../domain/value-objects/benchmark-point.vo.js';
import type { Quote } from '../../domain/value-objects/quote.vo.js';
import type { SectorClassification } from '../../domain/value-objects/sector-classification.vo.js';
import type { UpsertTarget } from './batched-upsert.js';

export const COMPANY_TARGET: UpsertTarget<Company> = {
  table: 'market_data_company',
  columns: [
    'cnpj',
    'cvm_code',
    'legal_name',
    'trade_name',
    'sector',
    'status',
    'issuer_status',
    'market',
  ],
  keyColumns: ['cnpj'],
  toValues: (company) => [
    company.cnpj.value,
    company.cvmCode,
    company.legalName,
    company.tradeName ?? null,
    company.sector ?? null,
    company.status,
    company.issuerStatus ?? null,
    company.market ?? null,
  ],
};

export const TICKER_LISTING_TARGET: UpsertTarget<TickerListing> = {
  table: 'market_data_ticker_listing',
  columns: ['ticker', 'cnpj', 'share_class', 'market', 'listing_segment', 'is_active'],
  keyColumns: ['ticker'],
  toValues: (listing) => [
    listing.ticker.value,
    listing.cnpj.value,
    listing.shareClass,
    listing.market ?? null,
    listing.listingSegment ?? null,
    listing.isActive ? 1 : 0,
  ],
};

export const QUOTE_TARGET: UpsertTarget<Quote> = {
  table: 'market_data_daily_quote',
  columns: [
    'ticker',
    'session_date',
    'close',
    'volume',
    'trade_count',
    'quantity',
    'specification',
    'isin',
  ],
  keyColumns: ['ticker', 'session_date'],
  toValues: (quote) => [
    quote.ticker,
    quote.sessionDate.toString(),
    quote.close.toString(),
    quote.volume.toString(),
    quote.tradeCount,
    quote.quantity.toString(),
    quote.specification,
    quote.isin,
  ],
};

export const BENCHMARK_POINT_TARGET: UpsertTarget<BenchmarkPoint> = {
  table: 'market_data_benchmark_point',
  columns: ['benchmark', 'point_date', 'value'],
  keyColumns: ['benchmark', 'point_date'],
  toValues: (point) => [point.benchmark, point.date.toString(), point.value.toString()],
};

export const SECTOR_CLASSIFICATION_TARGET: UpsertTarget<SectorClassification> = {
  table: 'market_data_sector_classification',
  columns: [
    'issuer_code',
    'economic_sector',
    'subsector',
    'segment',
    'trading_name',
    'listing_segment',
  ],
  keyColumns: ['issuer_code'],
  toValues: (classification) => [
    classification.issuerCode,
    classification.economicSector,
    classification.subsector,
    classification.segment,
    classification.tradingName,
    classification.listingSegment ?? null,
  ],
};
