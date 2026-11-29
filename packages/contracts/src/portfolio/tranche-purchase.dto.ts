import { z } from 'zod';

import { OffListPurchaseRequestSchema } from './off-list-purchase.dto.js';
import { PurchaseRequestSchema } from './purchase.dto.js';

/** `POST /api/v1/portfolio-plan/tranches/:n/purchases`: item recomendado ou fora da lista. */
export const TranchePurchaseRequestSchema = z.union([
  OffListPurchaseRequestSchema,
  PurchaseRequestSchema,
]);

export type TranchePurchaseRequest = z.infer<typeof TranchePurchaseRequestSchema>;
