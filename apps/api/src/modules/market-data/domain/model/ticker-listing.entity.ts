import { type Cnpj, Entity, type Ticker } from '@mf/shared-kernel';

export type ShareClass = 'ON' | 'PN' | 'UNIT' | 'BDR';

export interface TickerListingProps {
  readonly ticker: Ticker;
  /** Só por ID: cadastro e FCA chegam em qualquer ordem. */
  readonly cnpj: Cnpj;
  readonly shareClass: ShareClass;
  readonly market: string | undefined;
  readonly listingSegment: string | undefined;
  /** FCA-02: falso quando o FCA informa `Data_Fim_Negociacao`. */
  readonly isActive: boolean;
}

export class TickerListing extends Entity<string> {
  private constructor(private readonly props: TickerListingProps) {
    super(props.ticker.value);
  }

  static of(props: TickerListingProps): TickerListing {
    return new TickerListing(props);
  }

  get ticker(): Ticker {
    return this.props.ticker;
  }

  get cnpj(): Cnpj {
    return this.props.cnpj;
  }

  get shareClass(): ShareClass {
    return this.props.shareClass;
  }

  get market(): string | undefined {
    return this.props.market;
  }

  get listingSegment(): string | undefined {
    return this.props.listingSegment;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }
}
