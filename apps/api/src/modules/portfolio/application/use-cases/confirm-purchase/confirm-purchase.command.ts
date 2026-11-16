import type { Decimal, LocalDate } from '@mf/shared-kernel';

/** BUY-01: o que o usuário comprou de fato. */
export interface PurchaseValues {
  readonly purchaseDate: LocalDate;
  /** Ações são inteiras. */
  readonly quantity: number;
  readonly averagePrice: Decimal;
  readonly costs: Decimal;
}

export interface ConfirmPurchaseCommand extends PurchaseValues {
  readonly trancheNumber: number;
  readonly ticker: string;
}
