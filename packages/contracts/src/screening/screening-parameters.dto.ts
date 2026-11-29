import { z } from 'zod';

import { DecimalStringSchema } from '../common/decimal-string.js';

export const ExcludableSectorSchema = z.enum(['FINANCIAL', 'UTILITIES']);

const parameterFields = {
  minDailyLiquidity: DecimalStringSchema,
  liquidityWindowSessions: z.number(),
  minMarketCap: DecimalStringSchema,
  maxStatementAgeDays: z.number(),
  recentResultsDays: z.number(),
  blockRecentResults: z.boolean(),
  floorNegativeWorkingCapital: z.boolean(),
  includeLeasesInDebt: z.boolean(),
  includeMinorityInterestInEv: z.boolean(),
  maxSessionsWithoutTrade: z.number(),
  excludeJudicialRecovery: z.boolean(),
};

/** API-07: só a forma. As faixas ficam no domínio, que responde 422 dizendo qual é a faixa (CFG-03). */
export const UpdateScreeningParametersRequestSchema = z.object({
  ...parameterFields,
  excludedSectors: z.array(z.string()),
});

export const ScreeningParameterValuesSchema = z.object({
  ...parameterFields,
  excludedSectors: z.array(ExcludableSectorSchema),
});

export const ScreeningParameterNameSchema = z.enum([
  'minDailyLiquidity',
  'liquidityWindowSessions',
  'minMarketCap',
  'maxStatementAgeDays',
  'recentResultsDays',
  'blockRecentResults',
  'floorNegativeWorkingCapital',
  'includeLeasesInDebt',
  'includeMinorityInterestInEv',
  'maxSessionsWithoutTrade',
  'excludeJudicialRecovery',
  'excludedSectors',
]);

/** CFG-10. `defaultValue` tem o formato de `values`; `defaultDescription` é o texto da tela. */
export const ScreeningParameterDescriptionSchema = z.object({
  name: ScreeningParameterNameSchema,
  label: z.string().min(1),
  defaultValue: z.union([z.string(), z.number(), z.boolean(), z.array(ExcludableSectorSchema)]),
  defaultDescription: z.string().min(1),
  rangeDescription: z.string().min(1),
  reference: z.enum(['Livro', 'Adaptação B3']),
});

/** API-06, API-07 e API-08. */
export const ScreeningParametersResponseSchema = z.object({
  values: ScreeningParameterValuesSchema,
  parameters: z.array(ScreeningParameterDescriptionSchema),
});

export type UpdateScreeningParametersRequest = z.infer<
  typeof UpdateScreeningParametersRequestSchema
>;
export type ExcludableSectorDto = z.infer<typeof ExcludableSectorSchema>;
export type ScreeningParameterValues = z.infer<typeof ScreeningParameterValuesSchema>;
export type ScreeningParameterNameDto = z.infer<typeof ScreeningParameterNameSchema>;
export type ScreeningParameterDescription = z.infer<typeof ScreeningParameterDescriptionSchema>;
export type ScreeningParametersResponse = z.infer<typeof ScreeningParametersResponseSchema>;
