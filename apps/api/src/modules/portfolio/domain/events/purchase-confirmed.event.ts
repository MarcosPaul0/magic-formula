import type { DomainEvent } from '@mf/shared-kernel';

/** BUY-10: compra confirmada; payload serializável. */
export class PurchaseConfirmed implements DomainEvent {
  readonly eventName = 'portfolio.purchase-confirmed';

  constructor(
    readonly planId: string,
    readonly positionId: string,
    readonly ticker: string,
    readonly purchaseDate: string,
    readonly plannedSaleDate: string,
  ) {}
}
