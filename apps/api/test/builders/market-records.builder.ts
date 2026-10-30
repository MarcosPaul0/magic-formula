import { Decimal } from '@mf/shared-kernel';

import { BenchmarkPoint } from '../../src/modules/market-data/domain/value-objects/benchmark-point.vo.js';
import { Quote } from '../../src/modules/market-data/domain/value-objects/quote.vo.js';
import { SectorClassification } from '../../src/modules/market-data/domain/value-objects/sector-classification.vo.js';
import { localDate } from './dates.js';

function decimal(input: string): Decimal {
  const value = Decimal.fromString(input);
  if (!value.ok) throw value.error;
  return value.value;
}

export function aQuote(sessionDate = '2026-10-27', close = '46.16', ticker = 'WEGE3'): Quote {
  return Quote.of({
    ticker,
    sessionDate: localDate(sessionDate),
    close: decimal(close),
    volume: decimal('1003920441'),
    tradeCount: 10,
    quantity: decimal('100'),
    specification: 'ON NM',
    isin: 'BRWEGEACNOR0',
  });
}

export function aCdiPoint(date = '2026-09-01', value = '0.00050788'): BenchmarkPoint {
  return BenchmarkPoint.of({ benchmark: 'CDI', date: localDate(date), value: decimal(value) });
}

export function anIbovespaPoint(date = '2025-04-01', value = '131147.29'): BenchmarkPoint {
  return BenchmarkPoint.of({
    benchmark: 'IBOVESPA',
    date: localDate(date),
    value: decimal(value),
  });
}

export function aSectorClassification(
  issuerCode = 'PETR',
  economicSector = 'Petróleo, Gás e Biocombustíveis',
): SectorClassification {
  return SectorClassification.of({
    issuerCode,
    economicSector,
    subsector: 'Petróleo, Gás e Biocombustíveis',
    segment: 'Exploração, Refino e Distribuição',
    tradingName: 'PETROBRAS',
    listingSegment: 'N2',
  });
}
