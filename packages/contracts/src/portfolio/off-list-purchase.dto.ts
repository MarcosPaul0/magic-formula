import { z } from 'zod';

import { EditPurchaseRequestSchema } from './edit-purchase.dto.js';

/** DEV-04: compra de um ticker do snapshot do lote que não está na recomendação. */
export const OffListPurchaseRequestSchema = EditPurchaseRequestSchema.extend({
  ticker: z.string().trim().toUpperCase().min(1),
  isOffList: z.literal(true),
});

export type OffListPurchaseRequest = z.infer<typeof OffListPurchaseRequestSchema>;
