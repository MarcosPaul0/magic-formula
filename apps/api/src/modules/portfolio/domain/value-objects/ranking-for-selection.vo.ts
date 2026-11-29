import type { Decimal, LocalDate } from '@mf/shared-kernel';
import { ValueObject } from '@mf/shared-kernel';

/** Preço que o snapshot usou para o ticker representativo e o pregão dele. */
export interface ReferenceQuote {
  readonly price: Decimal;
  readonly date: LocalDate;
}

/** Linha do ranking na linguagem do `portfolio`; o adapter traduz as marcações do `screening`. */
export interface RankingRow {
  readonly ticker: string;
  readonly cnpj: string;
  readonly name: string;
  readonly finalPosition: number;
  /** Marcação `ebit_negativo` (03 §3). */
  readonly hasNegativeEbit: boolean;
  /** Marcação `resultado_recente` (livro p. 105). */
  readonly hasRecentResults: boolean;
  readonly quote: ReferenceQuote | undefined;
}

export interface PricedRankingRow extends RankingRow {
  readonly quote: ReferenceQuote;
}

export interface RankingForSelectionProps {
  readonly snapshotId: string;
  readonly asOf: LocalDate;
  readonly blockRecentResults: boolean;
  readonly rows: readonly RankingRow[];
}

/** RF-CAR-03: ranking de um snapshot, em ordem de posição final. */
export class RankingForSelection extends ValueObject<RankingForSelectionProps> {
  private constructor(props: RankingForSelectionProps) {
    super(props);
  }

  static of(props: RankingForSelectionProps): RankingForSelection {
    const rows = [...props.rows].sort((left, right) => left.finalPosition - right.finalPosition);
    return new RankingForSelection({ ...props, rows });
  }

  get snapshotId(): string {
    return this.props.snapshotId;
  }

  get asOf(): LocalDate {
    return this.props.asOf;
  }

  get blockRecentResults(): boolean {
    return this.props.blockRecentResults;
  }

  get rows(): readonly RankingRow[] {
    return this.props.rows;
  }

  findByTicker(ticker: string): RankingRow | undefined {
    return this.props.rows.find((row) => row.ticker === ticker);
  }
}
