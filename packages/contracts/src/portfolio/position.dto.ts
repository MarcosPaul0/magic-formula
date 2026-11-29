import { z } from 'zod';

import { DecimalStringSchema } from '../common/decimal-string.js';
import { LocalDateStringSchema } from '../common/local-date-string.js';

/** BUY-09: posição ativa; decimais em `string`, datas `AAAA-MM-DD`. */
export const PositionSchema = z.object({
  id: z.string().min(1),
  trancheNumber: z.number().int().min(1),
  ticker: z.string().min(1),
  purchaseDate: LocalDateStringSchema,
  quantity: z.number().int().min(1),
  averagePrice: DecimalStringSchema,
  costs: DecimalStringSchema,
  plannedSaleDate: LocalDateStringSchema,
  isOffList: z.boolean(),
});

export type PositionDto = z.infer<typeof PositionSchema>;

/** BUY-03: as posições criadas por "Confirmar lote com os valores sugeridos". */
export const PositionListSchema = z.array(PositionSchema);
