import type { PurchaseValues } from '../confirm-purchase/confirm-purchase.command.js';

export interface EditPurchaseCommand extends PurchaseValues {
  readonly positionId: string;
}
