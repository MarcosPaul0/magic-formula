import { z } from 'zod';

import { DecimalStringSchema } from '../common/decimal-string.js';
import { LocalDateStringSchema } from '../common/local-date-string.js';

export const RecommendationItemStatusSchema = z.enum(['OPEN', 'CONFIRMED', 'NOT_BOUGHT']);

export type RecommendationItemStatusDto = z.infer<typeof RecommendationItemStatusSchema>;

/** REC-06: uma ação da recomendação; decimais em `string`, datas `AAAA-MM-DD`. */
export const RecommendationItemSchema = z.object({
  ticker: z.string().min(1),
  name: z.string(),
  finalPosition: z.number().int().min(1),
  referencePrice: DecimalStringSchema,
  priceDate: LocalDateStringSchema,
  /** REC-14: pode ser 0. */
  suggestedQuantity: z.number().int().min(0),
  suggestedValue: DecimalStringSchema,
  status: RecommendationItemStatusSchema,
  /** DEV-03: ticker marcado "Não comprei" que esta substituta repõe. */
  substituteFor: z.string().nullable(),
});

export type RecommendationItemDto = z.infer<typeof RecommendationItemSchema>;
