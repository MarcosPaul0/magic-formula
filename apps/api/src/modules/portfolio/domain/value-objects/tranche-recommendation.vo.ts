import { Decimal, type LocalDate, ValueObject } from '@mf/shared-kernel';

import { EqualWeightQuantitySizer } from '../services/equal-weight-quantity.sizer.js';
import type { RecommendationItem, RecommendationItemStatus } from './recommendation-item.vo.js';

export interface TrancheRecommendationProps {
  readonly snapshotId: string;
  readonly rankingAsOf: LocalDate;
  /** Data do lote ajustada para dia útil no momento da recomendação (HOL-06). */
  readonly adjustedDate: LocalDate;
  readonly recommendedAt: Date;
  readonly items: readonly RecommendationItem[];
}

/** RF-CAR-03: recomendação do lote, vinculada a um snapshot (REC-01). */
export class TrancheRecommendation extends ValueObject<TrancheRecommendationProps> {
  private constructor(props: TrancheRecommendationProps) {
    super({ ...props, items: Object.freeze([...props.items]) });
  }

  static of(props: TrancheRecommendationProps): TrancheRecommendation {
    return new TrancheRecommendation(props);
  }

  get snapshotId(): string {
    return this.props.snapshotId;
  }

  get rankingAsOf(): LocalDate {
    return this.props.rankingAsOf;
  }

  get adjustedDate(): LocalDate {
    return this.props.adjustedDate;
  }

  get recommendedAt(): Date {
    return new Date(this.props.recommendedAt.getTime());
  }

  get items(): readonly RecommendationItem[] {
    return this.props.items;
  }

  /** REC-13: travada depois da primeira compra confirmada ou "Não comprei". */
  get isLocked(): boolean {
    return this.props.items.some((item) => !item.isOpen);
  }

  /** BUY-07: toda ação confirmada ou marcada "Não comprei". */
  get isResolved(): boolean {
    return this.props.items.length > 0 && this.props.items.every((item) => !item.isOpen);
  }

  /** REC-06: Σ valor das ações recomendadas. */
  get total(): Decimal {
    return this.props.items.reduce((sum, item) => sum.plus(item.suggestedValue), Decimal.ZERO);
  }

  /** REC-05: sobra = capital do lote − Σ valor. */
  leftover(capital: Decimal): Decimal {
    return EqualWeightQuantitySizer.leftover(
      capital,
      this.props.items.map((item) => item.suggestedValue),
    );
  }

  findItem(ticker: string): RecommendationItem | undefined {
    return this.props.items.find((item) => item.ticker === ticker);
  }

  withItemStatus(ticker: string, status: RecommendationItemStatus): TrancheRecommendation {
    return this.withItems(
      this.props.items.map((item) => (item.ticker === ticker ? item.withStatus(status) : item)),
    );
  }

  withAddedItem(item: RecommendationItem): TrancheRecommendation {
    return this.withItems([...this.props.items, item]);
  }

  private withItems(items: readonly RecommendationItem[]): TrancheRecommendation {
    return new TrancheRecommendation({ ...this.props, items });
  }
}
