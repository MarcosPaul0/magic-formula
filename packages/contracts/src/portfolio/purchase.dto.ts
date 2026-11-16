import { z } from 'zod';

import { EditPurchaseRequestSchema } from './edit-purchase.dto.js';

/** BUY-01: confirma uma ação aberta da recomendação do lote. */
export const PurchaseRequestSchema = EditPurchaseRequestSchema.extend({
  ticker: z.string().trim().toUpperCase().min(1),
  isOffList: z.literal(false).optional(),
});

export type PurchaseRequest = z.infer<typeof PurchaseRequestSchema>;
