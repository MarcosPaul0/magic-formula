import { z } from 'zod';

import { DecimalStringSchema } from '../common/decimal-string.js';
import { LocalDateStringSchema } from '../common/local-date-string.js';
import { TrancheStatusSchema } from './portfolio-plan.dto.js';
import { PositionSchema } from './position.dto.js';
import { RecommendationItemSchema } from './recommendation-item.dto.js';

/** `:n` das rotas `/api/v1/portfolio-plan/tranches/:n`. */
export const TrancheNumberParamSchema = z.coerce.number().int().min(1);

/** REC-06, REC-08: recomendação vinculada ao snapshot, com total e sobra. */
export const TrancheRecommendationSchema = z.object({
  snapshotId: z.string().min(1),
  rankingAsOf: LocalDateStringSchema,
  recommendedAt: z.iso.datetime(),
  /** REC-13: "Gerar novamente" só enquanto nada foi comprado nem pulado. */
  isLocked: z.boolean(),
  items: z.array(RecommendationItemSchema),
  total: DecimalStringSchema,
  leftover: DecimalStringSchema,
});

export type TrancheRecommendationDto = z.infer<typeof TrancheRecommendationSchema>;

/** RF-CAR-03: `GET /api/v1/portfolio-plan/tranches/:n` e a resposta da recomendação. */
export const TrancheSchema = z.object({
  number: z.number().int().min(1),
  size: z.number().int().min(1),
  capital: DecimalStringSchema,
  scheduledDate: LocalDateStringSchema,
  status: TrancheStatusSchema,
  /** REC-12: hoje é anterior à data prevista. */
  isBeforeScheduledDate: z.boolean(),
  recommendation: TrancheRecommendationSchema.nullable(),
  /** DEV-02: substituta de uma ação marcada "Não comprei" ainda não reposta. */
  substituteOffer: RecommendationItemSchema.nullable(),
  positions: z.array(PositionSchema),
});

export type TrancheDto = z.infer<typeof TrancheSchema>;
