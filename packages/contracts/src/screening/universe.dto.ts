import { z } from 'zod';

import { DecimalStringSchema } from '../common/decimal-string.js';
import { LocalDateStringSchema } from '../common/local-date-string.js';

/** 03 §1.1: os 12 motivos de exclusão, na ordem U1→U10. */
export const ExclusionReasonSchema = z.enum([
  'nao_listada',
  'sem_ticker_acao',
  'estrangeira_bdr',
  'setor_financeiro',
  'setor_utilidade_publica',
  'dados_desatualizados',
  'dados_incompletos',
  'baixa_liquidez',
  'valor_mercado_abaixo_minimo',
  'recuperacao_judicial',
  'capital_tangivel_nao_positivo',
  'ev_nao_positivo',
]);

export const UniverseMarkerSchema = z.enum([
  'resultado_recente',
  'preco_estimado',
  'quantidade_acoes_inferida',
  'quantidade_acoes_suspeita',
  'versao_vigente_sem_linhas',
  'setor_indefinido',
]);

/** API-02 e API-04: `asOf` é opcional, e o formato inválido responde 400. */
export const UniverseQuerySchema = z.object({ asOf: LocalDateStringSchema.optional() });

export const EligibleCompanySchema = z.object({
  cnpj: z.string().min(1),
  name: z.string().min(1),
  ticker: z.string().min(1),
  sector: z.string().nullable(),
  netWorkingCapital: DecimalStringSchema,
  tangibleCapital: DecimalStringSchema,
  netDebt: DecimalStringSchema,
  enterpriseValue: DecimalStringSchema,
  ebitTtm: DecimalStringSchema,
  marketCap: DecimalStringSchema,
  liquidity: DecimalStringSchema,
  returnOnCapital: DecimalStringSchema,
  earningsYield: DecimalStringSchema,
  markers: z.array(UniverseMarkerSchema),
  isPurchaseBlocked: z.boolean(),
  daysSinceResults: z.number().int().nonnegative(),
});

/** UNI-21: o código, o texto e os valores que causaram a exclusão. */
export const ExcludedCompanySchema = z.object({
  cnpj: z.string().min(1),
  name: z.string().min(1),
  ticker: z.string().nullable(),
  reasonCode: ExclusionReasonSchema,
  reasonText: z.string().min(1),
  evidence: z.array(z.object({ label: z.string().min(1), value: z.string() })),
});

/** O catálogo dos 12 motivos, na ordem U1→U10: a tela oferece até os que não têm empresa (WEB-09). */
export const ExclusionReasonEntrySchema = z.object({
  code: ExclusionReasonSchema,
  text: z.string().min(1),
});

/** API-01. */
export const UniverseResponseSchema = z.object({
  asOf: LocalDateStringSchema,
  totals: z.object({
    eligible: z.number().int().nonnegative(),
    excluded: z.number().int().nonnegative(),
  }),
  eligible: z.array(EligibleCompanySchema),
  excluded: z.array(ExcludedCompanySchema),
  reasons: z.array(ExclusionReasonEntrySchema).length(ExclusionReasonSchema.options.length),
});

export type ExclusionReasonDto = z.infer<typeof ExclusionReasonSchema>;
export type ExclusionReasonEntryDto = z.infer<typeof ExclusionReasonEntrySchema>;
export type UniverseMarkerDto = z.infer<typeof UniverseMarkerSchema>;
export type EligibleCompanyDto = z.infer<typeof EligibleCompanySchema>;
export type ExcludedCompanyDto = z.infer<typeof ExcludedCompanySchema>;
export type UniverseResponse = z.infer<typeof UniverseResponseSchema>;
