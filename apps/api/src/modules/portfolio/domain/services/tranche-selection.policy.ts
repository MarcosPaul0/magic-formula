import type {
  PricedRankingRow,
  RankingForSelection,
  RankingRow,
} from '../value-objects/ranking-for-selection.vo.js';

export interface TrancheSelectionInput {
  readonly ranking: RankingForSelection;
  /** Empresas entre as posições ativas. */
  readonly heldCnpjs: readonly string[];
  /** Empresas já recomendadas no lote ou recusadas (DEV-02). */
  readonly excludedCnpjs: readonly string[];
  readonly size: number;
}

/**
 * RF-CAR-03, 03 §4.3: percorre o ranking por posição final, sem filtro discricionário
 * (livro p. 109–110). Devolve menos linhas quando faltam aptas (REC-09).
 */
export const TrancheSelectionPolicy = {
  select(input: TrancheSelectionInput): readonly PricedRankingRow[] {
    const skipped = new Set([...input.heldCnpjs, ...input.excludedCnpjs]);
    const blockRecentResults = input.ranking.blockRecentResults;
    return input.ranking.rows
      .filter(isPriced)
      .filter((row) => !skipped.has(row.cnpj))
      .filter((row) => !row.hasNegativeEbit)
      .filter((row) => !(blockRecentResults && row.hasRecentResults))
      .slice(0, input.size);
  },
};

function isPriced(row: RankingRow): row is PricedRankingRow {
  return row.quote !== undefined;
}
