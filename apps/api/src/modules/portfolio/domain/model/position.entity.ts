import { type Decimal, Entity, type LocalDate } from '@mf/shared-kernel';

export interface PositionProps {
  readonly id: string;
  readonly trancheNumber: number;
  readonly ticker: string;
  readonly cnpj: string;
  readonly purchaseDate: LocalDate;
  /** Ações são inteiras. */
  readonly quantity: number;
  readonly averagePrice: Decimal;
  readonly costs: Decimal;
  readonly plannedSaleDate: LocalDate;
  /** Compra fora da recomendação (DEV-04). */
  readonly isOffList: boolean;
}

/** RF-CAR-04: ação comprada e mantida na carteira. */
export class Position extends Entity<string> {
  private constructor(private readonly props: PositionProps) {
    super(props.id);
  }

  static restore(props: PositionProps): Position {
    return new Position(props);
  }

  get trancheNumber(): number {
    return this.props.trancheNumber;
  }

  get ticker(): string {
    return this.props.ticker;
  }

  get cnpj(): string {
    return this.props.cnpj;
  }

  get purchaseDate(): LocalDate {
    return this.props.purchaseDate;
  }

  get quantity(): number {
    return this.props.quantity;
  }

  get averagePrice(): Decimal {
    return this.props.averagePrice;
  }

  get costs(): Decimal {
    return this.props.costs;
  }

  get plannedSaleDate(): LocalDate {
    return this.props.plannedSaleDate;
  }

  get isOffList(): boolean {
    return this.props.isOffList;
  }
}
