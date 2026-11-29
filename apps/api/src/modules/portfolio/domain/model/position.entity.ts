import { type Decimal, Entity, type LocalDate } from '@mf/shared-kernel';

import type { BusinessDayCalendar } from '../value-objects/business-day-calendar.vo.js';
import type { Purchase } from '../value-objects/purchase.vo.js';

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

export interface OpenPositionInput {
  readonly id: string;
  readonly trancheNumber: number;
  readonly ticker: string;
  readonly cnpj: string;
  readonly purchase: Purchase;
  readonly isOffList: boolean;
}

/** Livro p. 104, Passo 6; 03 §4.5: venda prevista = compra + 12 meses, no próximo dia útil. */
const HOLDING_PERIOD_MONTHS = 12;

function plannedSaleDateOf(purchase: Purchase, calendar: BusinessDayCalendar): LocalDate {
  // BUY-02: o ajuste didático dos EUA (p. 102) depende do resultado na venda e fica para a E4b.
  return calendar.nextBusinessDayOnOrAfter(purchase.purchaseDate.plusMonths(HOLDING_PERIOD_MONTHS));
}

/** RF-CAR-04: ação comprada e mantida na carteira; imutável, o agregado troca a instância. */
export class Position extends Entity<string> {
  private constructor(private readonly props: PositionProps) {
    super(props.id);
  }

  /** BUY-01, BUY-02. */
  static open(input: OpenPositionInput, calendar: BusinessDayCalendar): Position {
    const { purchase, ...identity } = input;
    return new Position({
      ...identity,
      purchaseDate: purchase.purchaseDate,
      quantity: purchase.quantity,
      averagePrice: purchase.averagePrice,
      costs: purchase.costs,
      plannedSaleDate: plannedSaleDateOf(purchase, calendar),
    });
  }

  /** BUY-04: novos valores e nova data de venda prevista. */
  edited(purchase: Purchase, calendar: BusinessDayCalendar): Position {
    return new Position({
      ...this.props,
      purchaseDate: purchase.purchaseDate,
      quantity: purchase.quantity,
      averagePrice: purchase.averagePrice,
      costs: purchase.costs,
      plannedSaleDate: plannedSaleDateOf(purchase, calendar),
    });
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
