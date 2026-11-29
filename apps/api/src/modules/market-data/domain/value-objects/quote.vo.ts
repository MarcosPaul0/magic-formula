import { type Decimal, type LocalDate, ValueObject } from '@mf/shared-kernel';

export interface QuoteProps {
  /** `CODNEG` cru: o COTAHIST também traz códigos fora do padrão do VO `Ticker`, como opções e recibos. */
  readonly ticker: string;
  readonly sessionDate: LocalDate;
  /** COT-03: em R$ por ação, já dividido pelo fator de cotação. */
  readonly close: Decimal;
  readonly volume: Decimal;
  readonly tradeCount: number;
  readonly quantity: Decimal;
  readonly specification: string;
  readonly isin: string;
}

/** Fechamento oficial de um ticker em um pregão (COT-04). */
export class Quote extends ValueObject<QuoteProps> {
  private constructor(props: QuoteProps) {
    super(props);
  }

  static of(props: QuoteProps): Quote {
    return new Quote(props);
  }

  get ticker(): string {
    return this.props.ticker;
  }

  get sessionDate(): LocalDate {
    return this.props.sessionDate;
  }

  get close(): Decimal {
    return this.props.close;
  }

  get volume(): Decimal {
    return this.props.volume;
  }

  get tradeCount(): number {
    return this.props.tradeCount;
  }

  get quantity(): Decimal {
    return this.props.quantity;
  }

  get specification(): string {
    return this.props.specification;
  }

  get isin(): string {
    return this.props.isin;
  }
}
