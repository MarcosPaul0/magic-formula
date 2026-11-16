import { Decimal, type LocalDate, ValueObject } from '@mf/shared-kernel';

/** Aberta para confirmação, comprada (BUY-01) ou marcada "Não comprei" (DEV-01). */
export type RecommendationItemStatus = 'OPEN' | 'CONFIRMED' | 'NOT_BOUGHT';

export interface RecommendationItemProps {
  readonly ticker: string;
  readonly cnpj: string;
  readonly name: string;
  readonly finalPosition: number;
  readonly referencePrice: Decimal;
  readonly priceDate: LocalDate;
  /** Ações são inteiras (03 §4.4). */
  readonly suggestedQuantity: number;
  readonly status: RecommendationItemStatus;
  /** Ticker que esta substituta repõe (DEV-03). */
  readonly substituteFor: string | undefined;
}

/** RF-CAR-03: uma ação recomendada no lote, com quantidade sugerida. */
export class RecommendationItem extends ValueObject<RecommendationItemProps> {
  private constructor(props: RecommendationItemProps) {
    super(props);
  }

  static of(props: RecommendationItemProps): RecommendationItem {
    return new RecommendationItem(props);
  }

  get ticker(): string {
    return this.props.ticker;
  }

  get cnpj(): string {
    return this.props.cnpj;
  }

  get name(): string {
    return this.props.name;
  }

  get finalPosition(): number {
    return this.props.finalPosition;
  }

  get referencePrice(): Decimal {
    return this.props.referencePrice;
  }

  get priceDate(): LocalDate {
    return this.props.priceDate;
  }

  get suggestedQuantity(): number {
    return this.props.suggestedQuantity;
  }

  get status(): RecommendationItemStatus {
    return this.props.status;
  }

  get substituteFor(): string | undefined {
    return this.props.substituteFor;
  }

  get isOpen(): boolean {
    return this.props.status === 'OPEN';
  }

  /** REC-05: valor = quantidade × preço. */
  get suggestedValue(): Decimal {
    return this.props.referencePrice.times(Decimal.fromInteger(this.props.suggestedQuantity));
  }

  withStatus(status: RecommendationItemStatus): RecommendationItem {
    return new RecommendationItem({ ...this.props, status });
  }

  withSubstituteFor(skippedTicker: string): RecommendationItem {
    return new RecommendationItem({ ...this.props, substituteFor: skippedTicker });
  }
}
