import { DomainError } from '@mf/shared-kernel';

export type PurchaseField = 'purchaseDate' | 'quantity' | 'averagePrice' | 'costs';

/** BUY-05: valor inválido num campo da compra; `details.field` diz qual. */
export class InvalidPurchaseError extends DomainError {
  constructor(field: PurchaseField, message: string) {
    super('PORTFOLIO_INVALID_PURCHASE', message, { field });
  }
}
