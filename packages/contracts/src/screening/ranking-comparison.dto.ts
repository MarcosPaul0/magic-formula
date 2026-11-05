import { z } from 'zod';

import { LocalDateStringSchema } from '../common/local-date-string.js';
import { RankingSnapshotSummarySchema } from './ranking-snapshot.dto.js';

/** CMP-06: os ids são texto livre; um id que não existe responde 404, não 400. */
export const RankingComparisonQuerySchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
});

const PositionSchema = z.number().int().positive();

/** A posição é `null` no lado em que a empresa não está. */
export const ComparedCompanySchema = z.object({
  cnpj: z.string().min(1),
  ticker: z.string().min(1),
  name: z.string().min(1),
  fromPosition: PositionSchema.nullable(),
  toPosition: PositionSchema.nullable(),
});

/** CMP-02: `variation = fromPosition − toPosition`, positiva quando a empresa subiu. */
export const PositionChangeSchema = ComparedCompanySchema.extend({
  fromPosition: PositionSchema,
  toPosition: PositionSchema,
  variation: z.number().int(),
});

/** CMP-04. */
export const OnlyInSnapshotSchema = z.object({
  asOf: LocalDateStringSchema,
  companies: z.array(ComparedCompanySchema),
});

/** RF-RNK-03 CA2, calculada na API (CMP-07). */
export const RankingComparisonSchema = z.object({
  from: RankingSnapshotSummarySchema,
  to: RankingSnapshotSummarySchema,
  enteredTopRanked: z.array(ComparedCompanySchema),
  leftTopRanked: z.array(ComparedCompanySchema),
  movers: z.array(PositionChangeSchema),
  onlyInFrom: OnlyInSnapshotSchema,
  onlyInTo: OnlyInSnapshotSchema,
});

export type RankingComparisonQuery = z.infer<typeof RankingComparisonQuerySchema>;
export type ComparedCompanyDto = z.infer<typeof ComparedCompanySchema>;
export type PositionChangeDto = z.infer<typeof PositionChangeSchema>;
export type OnlyInSnapshotDto = z.infer<typeof OnlyInSnapshotSchema>;
export type RankingComparisonDto = z.infer<typeof RankingComparisonSchema>;
