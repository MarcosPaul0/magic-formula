import { z } from 'zod';

import { DecimalStringSchema } from '../common/decimal-string.js';
import { LocalDateStringSchema } from '../common/local-date-string.js';
import { TaxRegimeSchema } from './create-portfolio-plan.dto.js';
import { PositionSchema } from './position.dto.js';

/** SCH-10: "Pendente", "Recomendado" e "Comprado". */
export const TrancheStatusSchema = z.enum(['PENDING', 'RECOMMENDED', 'PURCHASED']);

export type TrancheStatusDto = z.infer<typeof TrancheStatusSchema>;

/** PLN-15: capital e aporte em `string`, sem arredondar. */
export const PlanSettingsSchema = z.object({
  totalCapital: DecimalStringSchema,
  targetPortfolioSize: z.number().int(),
  trancheIntervalMonths: z.number().int(),
  startDate: LocalDateStringSchema,
  taxRegime: TaxRegimeSchema,
  additionalContributionPerReplacement: DecimalStringSchema,
  keepIfStillTopRanked: z.boolean(),
  allowFractionalShares: z.boolean(),
});

export type PlanSettingsDto = z.infer<typeof PlanSettingsSchema>;

/** SCH-10: data já ajustada para dia útil da B3. */
export const TrancheSummarySchema = z.object({
  number: z.number().int().min(1),
  size: z.number().int().min(1),
  capital: DecimalStringSchema,
  scheduledDate: LocalDateStringSchema,
  status: TrancheStatusSchema,
});

export type TrancheSummaryDto = z.infer<typeof TrancheSummarySchema>;

/** RF-CAR-01, RF-CAR-02: `GET /api/v1/portfolio-plan`. */
export const PortfolioPlanSchema = z.object({
  id: z.string().min(1),
  settings: PlanSettingsSchema,
  /** PLN-10: instante do aceite, ISO 8601 UTC. */
  acknowledgedAt: z.iso.datetime(),
  /** PLN-12, PLN-13. */
  canBeDeleted: z.boolean(),
  tranches: z.array(TrancheSummarySchema),
  positions: z.array(PositionSchema),
  /** DEV-06. */
  deviationCount: z.number().int().min(0),
  /** HOL-07: anos das datas dos lotes sem feriado cadastrado. */
  yearsWithoutHolidays: z.array(z.number().int()),
});

export type PortfolioPlanDto = z.infer<typeof PortfolioPlanSchema>;
