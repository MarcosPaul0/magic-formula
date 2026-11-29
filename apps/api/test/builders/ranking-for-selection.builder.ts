import {
  RankingForSelection,
  type RankingForSelectionProps,
  type RankingRow,
} from '../../src/modules/portfolio/domain/value-objects/ranking-for-selection.vo.js';
import { localDate } from './dates.js';
import { decimal } from './statement-facts.builder.js';

/** Linha apta na posição 1, preço R$ 10,00 no pregão de 30/12/2026; CNPJ sai do ticker. */
export function aRankingRow(overrides: Partial<RankingRow> = {}): RankingRow {
  const ticker = overrides.ticker ?? 'WEGE3';
  return {
    ticker,
    cnpj: `cnpj-${ticker}`,
    name: `Empresa ${ticker}`,
    finalPosition: 1,
    hasNegativeEbit: false,
    hasRecentResults: false,
    quote: { price: decimal('10'), date: localDate('2026-12-30') },
    ...overrides,
  };
}

/** Uma linha apta por ticker, nas posições 1..n. */
export function rankingRows(...tickers: readonly string[]): readonly RankingRow[] {
  return tickers.map((ticker, index) => aRankingRow({ ticker, finalPosition: index + 1 }));
}

export const TOP_TEN_TICKERS: readonly string[] = [
  'AAAA3',
  'BBBB3',
  'CCCC3',
  'DDDD3',
  'EEEE3',
  'FFFF3',
  'GGGG3',
  'HHHH3',
  'IIII3',
  'JJJJ3',
];

/** Snapshot `snapshot-1` de 30/12/2026, com bloqueio de resultado recente e 10 linhas aptas. */
export function aRankingForSelection(
  overrides: Partial<RankingForSelectionProps> = {},
): RankingForSelection {
  return RankingForSelection.of({
    snapshotId: 'snapshot-1',
    asOf: localDate('2026-12-30'),
    blockRecentResults: true,
    rows: rankingRows(...TOP_TEN_TICKERS),
    ...overrides,
  });
}
