import type { Decimal } from '@mf/shared-kernel';

import type { RankingMarker, RankPositions } from '../value-objects/ranking-marker.vo.js';
import type { UniverseMarker } from '../value-objects/universe-candidate.vo.js';

/** Livro p. 102: as 30 primeiras. */
export const TOP_RANKED_SIZE = 30;
export const DECILE_COUNT = 10;

export interface RankableCompany {
  /** Ticker representativo: é o desempate (c) de 03 §3. */
  readonly ticker: string;
  readonly returnOnCapital: Decimal;
  readonly earningsYield: Decimal;
  readonly ebitTtm: Decimal;
  readonly markers: readonly UniverseMarker[];
}

export type RankedRow<T extends RankableCompany> = T & {
  readonly positions: RankPositions;
  readonly isTopRanked: boolean;
  /** As marcações do universo e, quando o EBIT LTM é ≤ 0, `ebit_negativo` no fim. */
  readonly rankingMarkers: readonly RankingMarker[];
};

type Indicator = (company: RankableCompany) => Decimal;

function byTickerCode(left: RankableCompany, right: RankableCompany): number {
  if (left.ticker === right.ticker) return 0;
  return left.ticker < right.ticker ? -1 : 1;
}

/** 03 §3: posição 1 para o maior valor; empates com o método "min" (1, 2, 2, 4). */
function positionsBy<T extends RankableCompany>(
  companies: readonly T[],
  indicator: Indicator,
): ReadonlyMap<T, number> {
  const sorted = [...companies].sort((left, right) => indicator(right).compareTo(indicator(left)));
  const positions = new Map<T, number>();
  let position = 0;
  let previous: Decimal | undefined;
  sorted.forEach((company, index) => {
    const value = indicator(company);
    if (!previous?.equals(value)) position = index + 1;
    positions.set(company, position);
    previous = value;
  });
  return positions;
}

function isNonPositiveEbit(company: RankableCompany): boolean {
  return !company.ebitTtm.isPositive();
}

/** 03 §3: ceil(10 × posição / n) em aritmética inteira. */
function decileOf(finalPosition: number, size: number): number {
  return Math.floor((DECILE_COUNT * finalPosition + size - 1) / size);
}

interface Scored<T> {
  readonly company: T;
  readonly rocPosition: number;
  readonly eyPosition: number;
  readonly combinedRank: number;
}

/**
 * 03 §3, passo 4: pontuação crescente; desempates (a) maior EY, (b) maior ROC, (c) ticker.
 * [Adaptação B3] Os desempates não estão no livro; existem para o resultado ser determinístico.
 */
function byMagicFormulaOrder<T extends RankableCompany>(left: Scored<T>, right: Scored<T>): number {
  return (
    left.combinedRank - right.combinedRank ||
    right.company.earningsYield.compareTo(left.company.earningsYield) ||
    right.company.returnOnCapital.compareTo(left.company.returnOnCapital) ||
    byTickerCode(left.company, right.company)
  );
}

function scoreOf<T extends RankableCompany>(companies: readonly T[]): readonly Scored<T>[] {
  const rocPositions = positionsBy(companies, (company) => company.returnOnCapital);
  const eyPositions = positionsBy(companies, (company) => company.earningsYield);
  return companies.map((company) => {
    const rocPosition = rocPositions.get(company) ?? 0;
    const eyPosition = eyPositions.get(company) ?? 0;
    return { company, rocPosition, eyPosition, combinedRank: rocPosition + eyPosition };
  });
}

/** RF-RNK-01, livro p. 51–52. Tudo em `Decimal`; só as posições são inteiros. */
export const MagicFormulaRanker = {
  rank<T extends RankableCompany>(companies: readonly T[]): readonly RankedRow<T>[] {
    const ordered = [...scoreOf(companies)].sort(byMagicFormulaOrder);
    let topRankedCount = 0;
    return ordered.map((scored, index) => {
      const finalPosition = index + 1;
      const isNegative = isNonPositiveEbit(scored.company);
      // RNK-09: `ebit_negativo` fica fora do Top 30; `resultado_recente` conta.
      const isTopRanked = !isNegative && topRankedCount < TOP_RANKED_SIZE;
      if (isTopRanked) topRankedCount += 1;
      const rankingMarkers: readonly RankingMarker[] = isNegative
        ? [...scored.company.markers, 'ebit_negativo']
        : scored.company.markers;
      return {
        ...scored.company,
        positions: {
          rocPosition: scored.rocPosition,
          eyPosition: scored.eyPosition,
          combinedRank: scored.combinedRank,
          finalPosition,
          decile: decileOf(finalPosition, ordered.length),
        },
        isTopRanked,
        rankingMarkers,
      };
    });
  },
};
