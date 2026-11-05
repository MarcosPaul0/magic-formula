import { z } from 'zod';

import { DecimalStringSchema } from '../common/decimal-string.js';
import { LocalDateStringSchema } from '../common/local-date-string.js';
import { ScreeningParametersResponseSchema } from './screening-parameters.dto.js';
import { UniverseMarkerSchema } from './universe.dto.js';

/** SNP-10: sem `asOf`, vale o último pregão importado; o formato inválido responde 400. */
export const CalculateRankingRequestSchema = z.object({ asOf: LocalDateStringSchema.optional() });

/** 03 §3: as marcações do universo mais `ebit_negativo`, que só existe no ranking. */
export const RankingMarkerSchema = z.enum([...UniverseMarkerSchema.options, 'ebit_negativo']);

const PositionSchema = z.number().int().positive();

/** SNP-12. */
export const RankingSnapshotSummarySchema = z.object({
  id: z.string().min(1),
  asOf: LocalDateStringSchema,
  createdAt: z.iso.datetime(),
  algorithmVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  universeSize: z.number().int().nonnegative(),
});

/** RF-IND-05: o documento entregue à CVM de onde veio um valor (ITR → QUARTERLY, DFP → ANNUAL). */
export const SourceDocumentSchema = z.object({
  type: z.enum(['QUARTERLY', 'ANNUAL']),
  referenceDate: LocalDateStringSchema,
  version: z.number().int().positive(),
  receivedAt: LocalDateStringSchema,
  link: z.string(),
});

const EbitTermNameSchema = z.enum(['ebitYtd', 'ebitAnnual', 'ebitPreviousYtd']);

/** DET-01: o valor da fórmula que a conta alimenta. */
export const MemoryAccountUseSchema = z.enum([
  ...EbitTermNameSchema.options,
  'currentAssets',
  'cash',
  'financialInvestments',
  'currentLiabilities',
  'currentLoans',
  'nonCurrentLoans',
  'fixedAssets',
  'equity',
  'minorityInterest',
  'leaseLiabilities',
]);

/** DET-01. */
export const MemoryAccountSchema = z.object({
  usedFor: MemoryAccountUseSchema,
  accountCode: z.string().min(1),
  description: z.string(),
  value: DecimalStringSchema,
  document: SourceDocumentSchema,
});

/** DET-02. */
export const MarketCapPriceSchema = z.object({
  ticker: z.string().min(1),
  shareClass: z.enum(['ON', 'PN']),
  price: DecimalStringSchema,
  tradeDate: LocalDateStringSchema.nullable(),
  outstandingShares: DecimalStringSchema,
});

export const MemoryEbitTermSchema = z.object({
  term: EbitTermNameSchema,
  value: DecimalStringSchema,
  document: SourceDocumentSchema,
});

/** DET-03: um passo da fórmula com o valor obtido, sem arredondar. */
export const CalculationStepSchema = z.object({
  name: z.enum([
    'ebitTtm',
    'netWorkingCapital',
    'tangibleCapital',
    'returnOnCapital',
    'marketCap',
    'netDebt',
    'enterpriseValue',
    'earningsYield',
  ]),
  formula: z.string().min(1),
  value: DecimalStringSchema,
});

/** DET-04. */
export const RankPositionsSchema = z.object({
  rocPosition: PositionSchema,
  eyPosition: PositionSchema,
  combinedRank: z.number().int().min(2),
  finalPosition: PositionSchema,
  decile: z.number().int().min(1).max(10),
});

/** RF-IND-05: a memória gravada no snapshot no momento do cálculo. */
export const CalculationMemorySchema = z.object({
  accounts: z.array(MemoryAccountSchema),
  prices: z.array(MarketCapPriceSchema),
  ebitTerms: z.array(MemoryEbitTermSchema),
  steps: z.array(CalculationStepSchema),
  positions: RankPositionsSchema,
});

/** SNP-02: uma linha do snapshot. */
export const RankedCompanySchema = RankPositionsSchema.extend({
  ticker: z.string().min(1),
  cnpj: z.string().min(1),
  name: z.string().min(1),
  sector: z.string().nullable(),
  returnOnCapital: DecimalStringSchema,
  earningsYield: DecimalStringSchema,
  marketCap: DecimalStringSchema,
  liquidity: DecimalStringSchema,
  markers: z.array(RankingMarkerSchema),
  isTopRanked: z.boolean(),
  memory: CalculationMemorySchema,
});

/** RF-RNK-03: o snapshot completo, com as linhas na ordem da posição final. */
export const RankingSnapshotSchema = RankingSnapshotSummarySchema.extend({
  contentHash: z.string().regex(/^[0-9a-f]{64}$/),
  parameters: ScreeningParametersResponseSchema,
  companies: z.array(RankedCompanySchema),
});

export const RankingSnapshotListSchema = z.array(RankingSnapshotSummarySchema);

/** RF-EXP-01: só CSV e XLSX; outro formato responde 400 (EXP-08). */
export const RankingExportQuerySchema = z.object({ format: z.enum(['csv', 'xlsx']) });

export type CalculateRankingRequest = z.infer<typeof CalculateRankingRequestSchema>;
export type RankingMarkerDto = z.infer<typeof RankingMarkerSchema>;
export type RankingSnapshotSummaryDto = z.infer<typeof RankingSnapshotSummarySchema>;
export type SourceDocumentDto = z.infer<typeof SourceDocumentSchema>;
export type MemoryAccountDto = z.infer<typeof MemoryAccountSchema>;
export type MarketCapPriceDto = z.infer<typeof MarketCapPriceSchema>;
export type MemoryEbitTermDto = z.infer<typeof MemoryEbitTermSchema>;
export type CalculationStepDto = z.infer<typeof CalculationStepSchema>;
export type CalculationMemoryDto = z.infer<typeof CalculationMemorySchema>;
export type RankedCompanyDto = z.infer<typeof RankedCompanySchema>;
export type RankingSnapshotDto = z.infer<typeof RankingSnapshotSchema>;
export type RankingExportQuery = z.infer<typeof RankingExportQuerySchema>;
export type RankingExportFormatDto = RankingExportQuery['format'];
