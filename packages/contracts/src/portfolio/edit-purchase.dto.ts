import { z } from 'zod';

import { DecimalStringSchema } from '../common/decimal-string.js';
import { LocalDateStringSchema } from '../common/local-date-string.js';

/**
 * BUY-04: `PUT /api/v1/portfolio-plan/positions/:id`. Só a forma: quantidade inteira > 0, preço
 * > 0, custos ≥ 0 e a data entre o início do plano e hoje ficam no domínio (BUY-05, 422).
 */
export const EditPurchaseRequestSchema = z.object({
  purchaseDate: LocalDateStringSchema,
  quantity: z.number(),
  averagePrice: DecimalStringSchema,
  costs: DecimalStringSchema,
});

export type EditPurchaseRequest = z.infer<typeof EditPurchaseRequestSchema>;
