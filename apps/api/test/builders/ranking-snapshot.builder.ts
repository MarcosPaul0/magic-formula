import {
  RankedCompany,
  type RankedCompanyProps,
} from '../../src/modules/screening/domain/model/ranked-company.entity.js';
import {
  RankingSnapshot,
  type RankingSnapshotProps,
} from '../../src/modules/screening/domain/model/ranking-snapshot.aggregate.js';
import { CalculationMemoryFactory } from '../../src/modules/screening/domain/services/calculation-memory.factory.js';
import { AlgorithmVersion } from '../../src/modules/screening/domain/value-objects/algorithm-version.vo.js';
import type { RankPositions } from '../../src/modules/screening/domain/value-objects/ranking-marker.vo.js';
import { localDate } from './dates.js';
import { anEligibleCompany } from './eligible-company.builder.js';
import { aScreeningParameters } from './screening-parameters.builder.js';

function positionsAt(finalPosition: number): RankPositions {
  return {
    rocPosition: finalPosition,
    eyPosition: finalPosition,
    combinedRank: 2 * finalPosition,
    finalPosition,
    decile: 1,
  };
}

export interface RankedCompanyOptions extends Partial<Omit<RankedCompanyProps, 'positions'>> {
  readonly finalPosition?: number;
  readonly positions?: RankPositions;
}

/** Linha na posição 1 com a memória de `anEligibleCompany()`. */
export function aRankedCompany(options: RankedCompanyOptions = {}): RankedCompany {
  const { finalPosition = 1, ...overrides } = options;
  const positions = overrides.positions ?? positionsAt(finalPosition);
  const ticker = overrides.ticker ?? 'WEGE3';
  // Cada ticker é uma empresa: o CNPJ padrão sai do ticker.
  const company = anEligibleCompany({ ticker, cnpj: `cnpj-${ticker}` });
  return RankedCompany.of({
    ticker: company.ticker,
    cnpj: company.cnpj,
    name: company.name,
    sector: company.sector,
    returnOnCapital: company.returnOnCapital,
    earningsYield: company.earningsYield,
    marketCap: company.marketCap,
    liquidity: company.liquidity,
    markers: [],
    isTopRanked: true,
    memory: CalculationMemoryFactory.build({
      company,
      positions,
      settings: aScreeningParameters(),
    }),
    ...overrides,
    positions,
  });
}

/** Uma linha por ticker, nas posições 1..n e todas no Top 30. */
export function rankedCompanies(...tickers: readonly string[]): readonly RankedCompany[] {
  return tickers.map((ticker, index) => aRankedCompany({ ticker, finalPosition: index + 1 }));
}

export function aRankingSnapshotProps(
  overrides: Partial<RankingSnapshotProps> = {},
): RankingSnapshotProps {
  return {
    id: 'snapshot-1',
    asOf: localDate('2026-10-30'),
    parameters: aScreeningParameters(),
    algorithmVersion: AlgorithmVersion.current(),
    contentHash: 'hash-1',
    createdAt: new Date('2026-10-30T21:00:00.000Z'),
    companies: rankedCompanies('WEGE3', 'VALE3'),
    ...overrides,
  };
}

/** Snapshot reidratado, sem eventos. */
export function aRankingSnapshot(overrides: Partial<RankingSnapshotProps> = {}): RankingSnapshot {
  return RankingSnapshot.restore(aRankingSnapshotProps(overrides));
}
