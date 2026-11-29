import { Decimal, err, LocalDate, ok, type Result } from '@mf/shared-kernel';

import type {
  PublicRankedCompany,
  PublicRanking,
  ScreeningFacade,
} from '../../../screening/index.js';
import type { RankingProvider } from '../../application/ports/ranking-provider.port.js';
import { NoQuotesForRecommendationError } from '../../domain/errors/no-quotes-for-recommendation.error.js';
import {
  RankingForSelection,
  type RankingRow,
  type ReferenceQuote,
} from '../../domain/value-objects/ranking-for-selection.vo.js';

type RankingFacade = Pick<ScreeningFacade, 'rankingOnOrBefore' | 'rankingOf'>;

/** Marcações do `screening` (03 §3) que o `portfolio` usa na seleção. */
const NEGATIVE_EBIT_MARKER = 'ebit_negativo';
const RECENT_RESULTS_MARKER = 'resultado_recente';

/** Decimal ou data inválida vinda de um snapshot é dado corrompido, e não erro esperado. */
function toDecimal(value: string): Decimal {
  const decimal = Decimal.fromString(value);
  if (!decimal.ok) throw decimal.error;
  return decimal.value;
}

function toDate(value: string): LocalDate {
  const date = LocalDate.parse(value);
  if (!date.ok) throw date.error;
  return date.value;
}

function quoteOf(company: PublicRankedCompany): ReferenceQuote | undefined {
  if (company.price === undefined || company.priceDate === undefined) return undefined;
  return { price: toDecimal(company.price), date: toDate(company.priceDate) };
}

function rowOf(company: PublicRankedCompany): RankingRow {
  return {
    ticker: company.ticker,
    cnpj: company.cnpj,
    name: company.name,
    finalPosition: company.finalPosition,
    hasNegativeEbit: company.markers.includes(NEGATIVE_EBIT_MARKER),
    hasRecentResults: company.markers.includes(RECENT_RESULTS_MARKER),
    quote: quoteOf(company),
  };
}

function rankingOf(ranking: PublicRanking): RankingForSelection {
  return RankingForSelection.of({
    snapshotId: ranking.snapshotId,
    asOf: toDate(ranking.asOf),
    blockRecentResults: ranking.blockRecentResults,
    rows: ranking.companies.map(rowOf),
  });
}

/** ACL: o ranking do `screening` na linguagem do `portfolio` (RF-CAR-03). */
export class ScreeningRankingProviderAdapter implements RankingProvider {
  constructor(private readonly screening: RankingFacade) {}

  /** REC-10: sem pregão ≤ a data, o erro do `screening` vira o do `portfolio`. */
  async rankingOnOrBefore(
    date: LocalDate,
  ): Promise<Result<RankingForSelection, NoQuotesForRecommendationError>> {
    const ranking = await this.screening.rankingOnOrBefore(date.toString());
    if (!ranking.ok) return err(new NoQuotesForRecommendationError(date));
    return ok(rankingOf(ranking.value));
  }

  async rankingOf(
    snapshotId: string,
  ): Promise<Result<RankingForSelection, NoQuotesForRecommendationError>> {
    const ranking = await this.screening.rankingOf(snapshotId);
    // Snapshot é imutável e nunca apagado: o da recomendação gravada sempre existe.
    if (!ranking) throw new Error(`Snapshot ${snapshotId} da recomendação não encontrado`);
    return ok(rankingOf(ranking));
  }
}
