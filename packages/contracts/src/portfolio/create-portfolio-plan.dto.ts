import { z } from 'zod';

import { DecimalStringSchema } from '../common/decimal-string.js';
import { LocalDateStringSchema } from '../common/local-date-string.js';

/** Nota 43: Brasil (padrão) ou a regra didática dos EUA do livro. */
export const TaxRegimeSchema = z.enum(['BR', 'US_DIDACTIC']);

export type TaxRegimeDto = z.infer<typeof TaxRegimeSchema>;

/**
 * RF-CAR-01: `POST /api/v1/portfolio-plan`. Só a forma: as faixas (PLN-03 a PLN-06) e o aceite
 * (PLN-09) ficam no domínio, que responde 422 com a mensagem do campo.
 */
export const CreatePortfolioPlanRequestSchema = z.object({
  totalCapital: DecimalStringSchema,
  targetPortfolioSize: z.number().int(),
  trancheIntervalMonths: z.union([z.literal(2), z.literal(3)]),
  /** Ausente: hoje (PLN-01). */
  startDate: LocalDateStringSchema.optional(),
  taxRegime: TaxRegimeSchema,
  additionalContributionPerReplacement: DecimalStringSchema,
  keepIfStillTopRanked: z.boolean(),
  allowFractionalShares: z.boolean(),
  /** PLN-08, PLN-09: "Li e entendi os pontos acima". */
  isAcknowledged: z.boolean(),
});

export type CreatePortfolioPlanRequest = z.infer<typeof CreatePortfolioPlanRequestSchema>;
