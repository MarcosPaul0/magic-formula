import { err, LocalDate, ok, type Result } from '@mf/shared-kernel';

import type { FundamentalsProvider } from './application/ports/fundamentals-provider.port.js';
import type { RankingSnapshotReader } from './application/ports/ranking-snapshot-reader.port.js';
import type {
  RankedCompanyReadModel,
  RankingSnapshotReadModel,
} from './application/read-models/ranking-snapshot.read-model.js';
import type { CalculateRankingUseCase } from './application/use-cases/calculate-ranking/calculate-ranking.use-case.js';
import { NoQuotesError } from './domain/errors/no-quotes.error.js';

/** Uma linha do ranking para outros contextos; decimais em `string`, datas `AAAA-MM-DD`. */
export interface PublicRankedCompany {
  readonly ticker: string;
  readonly cnpj: string;
  readonly name: string;
  readonly finalPosition: number;
  /** Marcações do snapshot, como `ebit_negativo` e `resultado_recente` (03 §3). */
  readonly markers: readonly string[];
  /** Preço que o snapshot usou para o ticker representativo; ausente sem cotação. */
  readonly price?: string;
  /** Pregão do preço; ausente quando o snapshot não o conhece. */
  readonly priceDate?: string;
}

/** RF-CAR-03: o ranking de um snapshot, sem expor o domínio do `screening`. */
export interface PublicRanking {
  readonly snapshotId: string;
  readonly asOf: string;
  readonly blockRecentResults: boolean;
  /** Em ordem de posição final. */
  readonly companies: readonly PublicRankedCompany[];
}

/** Data inválida é bug do chamador, que valida a entrada antes de chegar aqui. */
function parseDate(iso: string): LocalDate {
  const date = LocalDate.parse(iso);
  if (!date.ok) throw date.error;
  return date.value;
}

function companyOf(company: RankedCompanyReadModel): PublicRankedCompany {
  const quote = company.memory.prices.find((price) => price.ticker === company.ticker);
  const row: PublicRankedCompany = {
    ticker: company.ticker,
    cnpj: company.cnpj,
    name: company.name,
    finalPosition: company.finalPosition,
    markers: [...company.markers],
  };
  if (!quote?.tradeDate) return row;
  return { ...row, price: quote.price, priceDate: quote.tradeDate };
}

function rankingOf(snapshot: RankingSnapshotReadModel): PublicRanking {
  return {
    snapshotId: snapshot.id,
    asOf: snapshot.asOf,
    blockRecentResults: snapshot.parameters.values.blockRecentResults,
    companies: snapshot.companies.map(companyOf),
  };
}

/** API pública de `screening`: o ranking de uma data para o `portfolio` (RF-CAR-03). */
export class ScreeningFacade {
  constructor(
    private readonly calculateRanking: CalculateRankingUseCase,
    private readonly snapshots: RankingSnapshotReader,
    private readonly fundamentals: FundamentalsProvider,
  ) {}

  /**
   * REC-01: ranking no último pregão ≤ `date`, reaproveitando o snapshot de mesmo hash (SNP-05).
   * O pregão é resolvido aqui porque o caso de uso grava a data pedida mesmo sem pregão nela.
   */
  async rankingOnOrBefore(date: string): Promise<Result<PublicRanking, NoQuotesError>> {
    const requested = parseDate(date);
    const session = await this.fundamentals.lastSessionAsOf(requested);
    if (!session) return err(new NoQuotesError(requested));
    const calculated = await this.calculateRanking.execute({ asOf: session });
    if (!calculated.ok) return this.noQuotesOrThrow(calculated.error);
    const ranking = await this.rankingOf(calculated.value.snapshotId);
    // O snapshot acabou de ser gravado ou reaproveitado: não achá-lo é bug.
    if (!ranking) throw new Error(`Snapshot ${calculated.value.snapshotId} não encontrado`);
    return ok(ranking);
  }

  /** DEV-02, DEV-04: o ranking de um snapshot já calculado; indefinido se não existe. */
  async rankingOf(snapshotId: string): Promise<PublicRanking | undefined> {
    const snapshot = await this.snapshots.findById(snapshotId);
    return snapshot ? rankingOf(snapshot) : undefined;
  }

  /** Data-base no futuro não acontece: o pregão resolvido nunca passa da data pedida. */
  private noQuotesOrThrow(error: Error): Result<PublicRanking, NoQuotesError> {
    if (error instanceof NoQuotesError) return err(error);
    throw error;
  }
}
