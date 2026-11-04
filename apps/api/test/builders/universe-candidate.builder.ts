import type { TickerFacts } from '../../src/modules/screening/domain/value-objects/ticker-facts.vo.js';
import type { UniverseCandidate } from '../../src/modules/screening/domain/value-objects/universe-candidate.vo.js';
import { localDate } from './dates.js';
import { decimal } from './statement-facts.builder.js';

export function aTickerFacts(overrides: Partial<TickerFacts> = {}): TickerFacts {
  return {
    ticker: 'WEGE3',
    shareClass: 'ON',
    isActive: true,
    market: 'Bolsa',
    specification: 'ON      NM',
    lastClose: decimal('10'),
    lastTradeDate: localDate('2026-10-30'),
    averageVolume: decimal('2000000'),
    averageQuantity: decimal('200000'),
    ...overrides,
  };
}

/** Candidato que passa em todos os filtros com os parâmetros padrão. */
export function aUniverseCandidate(overrides: Partial<UniverseCandidate> = {}): UniverseCandidate {
  return {
    cnpj: '84429695000111',
    name: 'WEG SA',
    status: 'ATIVO',
    issuerStatus: 'FASE OPERACIONAL',
    market: 'BOLSA',
    sector: 'Bens Industriais',
    sectorExclusion: { kind: 'kept', isUndefinedSector: false },
    tickers: [aTickerFacts()],
    representativeTicker: 'WEGE3',
    statementReferenceDate: localDate('2026-06-30'),
    missingTerms: [],
    liquidity: decimal('2000000'),
    marketCap: decimal('5000000000'),
    ebitTtm: decimal('500'),
    netWorkingCapital: decimal('100'),
    tangibleCapital: decimal('1000'),
    netDebt: decimal('-50'),
    enterpriseValue: decimal('4999999950'),
    returnOnCapital: decimal('0.5'),
    earningsYield: decimal('0.0000001'),
    markers: [],
    isPurchaseBlocked: false,
    daysSinceResults: 80,
    ...overrides,
  };
}
