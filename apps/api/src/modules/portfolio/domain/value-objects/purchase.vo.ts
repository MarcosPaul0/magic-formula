import { type Decimal, err, type LocalDate, ok, type Result, ValueObject } from '@mf/shared-kernel';

import { InvalidPurchaseError } from '../errors/invalid-purchase.error.js';

export interface PurchaseProps {
  readonly purchaseDate: LocalDate;
  /** Ações são inteiras. */
  readonly quantity: number;
  readonly averagePrice: Decimal;
  readonly costs: Decimal;
}

/** Datas aceitas para uma compra: do início do plano até hoje. */
export interface PurchaseWindow {
  readonly startDate: LocalDate;
  readonly today: LocalDate;
}

function brazilianDate(date: LocalDate): string {
  return date.toString().split('-').reverse().join('/');
}

function violation(props: PurchaseProps, window: PurchaseWindow): InvalidPurchaseError | undefined {
  if (!Number.isInteger(props.quantity) || props.quantity <= 0) {
    return new InvalidPurchaseError(
      'quantity',
      'A quantidade deve ser um número inteiro maior que zero',
    );
  }
  if (!props.averagePrice.isPositive()) {
    return new InvalidPurchaseError('averagePrice', 'O preço médio deve ser maior que zero');
  }
  if (props.costs.isNegative()) {
    return new InvalidPurchaseError('costs', 'Os custos não podem ser negativos');
  }
  if (props.purchaseDate.isBefore(window.startDate) || props.purchaseDate.isAfter(window.today)) {
    return new InvalidPurchaseError(
      'purchaseDate',
      `A data da compra deve estar entre o início do plano (${brazilianDate(window.startDate)}) e hoje`,
    );
  }
  return undefined;
}

/** RF-CAR-04: o que o usuário comprou de fato (BUY-01, BUY-05). */
export class Purchase extends ValueObject<PurchaseProps> {
  private constructor(props: PurchaseProps) {
    super(props);
  }

  static create(
    props: PurchaseProps,
    window: PurchaseWindow,
  ): Result<Purchase, InvalidPurchaseError> {
    const invalid = violation(props, window);
    if (invalid) return err(invalid);
    return ok(new Purchase(props));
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
}
