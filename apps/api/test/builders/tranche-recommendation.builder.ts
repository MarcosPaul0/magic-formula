import {
  RecommendationItem,
  type RecommendationItemProps,
} from '../../src/modules/portfolio/domain/value-objects/recommendation-item.vo.js';
import {
  TrancheRecommendation,
  type TrancheRecommendationProps,
} from '../../src/modules/portfolio/domain/value-objects/tranche-recommendation.vo.js';
import { localDate } from './dates.js';
import { TOP_TEN_TICKERS } from './ranking-for-selection.builder.js';
import { decimal } from './statement-facts.builder.js';

/** 72 WEGE3 a R$ 46,16 (REC-07), aberta para confirmação. */
export function aRecommendationItem(
  overrides: Partial<RecommendationItemProps> = {},
): RecommendationItem {
  const ticker = overrides.ticker ?? 'WEGE3';
  return RecommendationItem.of({
    ticker,
    cnpj: `cnpj-${ticker}`,
    name: `Empresa ${ticker}`,
    finalPosition: 1,
    referencePrice: decimal('46.16'),
    priceDate: localDate('2026-12-30'),
    suggestedQuantity: 72,
    status: 'OPEN',
    substituteFor: undefined,
    ...overrides,
  });
}

/** Recomendação do `snapshot-1` com data ajustada 04/01/2027 e uma ação aberta. */
export function aTrancheRecommendation(
  overrides: Partial<TrancheRecommendationProps> = {},
): TrancheRecommendation {
  return TrancheRecommendation.of({
    snapshotId: 'snapshot-1',
    rankingAsOf: localDate('2026-12-30'),
    adjustedDate: localDate('2027-01-04'),
    recommendedAt: new Date('2027-01-04T12:00:00.000Z'),
    items: [aRecommendationItem()],
    ...overrides,
  });
}

/**
 * O que `aRankingForSelection()` dá ao lote 1 de `aPortfolioPlan()`: as 6 primeiras a R$ 10,00,
 * 333 ações cada (R$ 20.000 / 6 / R$ 10).
 */
export function aTopSixRecommendation(
  overrides: Partial<TrancheRecommendationProps> = {},
): TrancheRecommendation {
  return aTrancheRecommendation({
    items: TOP_TEN_TICKERS.slice(0, 6).map((ticker, index) =>
      aRecommendationItem({
        ticker,
        finalPosition: index + 1,
        referencePrice: decimal('10'),
        suggestedQuantity: 333,
      }),
    ),
    ...overrides,
  });
}
