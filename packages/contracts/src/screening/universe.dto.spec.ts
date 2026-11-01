import { describe, expect, it } from 'vitest';

import {
  ExclusionReasonSchema,
  UniverseQuerySchema,
  UniverseResponseSchema,
} from './universe.dto.js';

const anEligible = {
  cnpj: '84429695000111',
  name: 'WEG SA',
  ticker: 'WEGE3',
  sector: 'Bens Industriais',
  netWorkingCapital: '490',
  tangibleCapital: '1000',
  netDebt: '-40',
  enterpriseValue: '10000',
  ebitTtm: '300',
  marketCap: '10040',
  liquidity: '2000000.5',
  returnOnCapital: '0.3',
  earningsYield: '0.03',
  markers: ['resultado_recente'],
  isPurchaseBlocked: true,
  daysSinceResults: 3,
};

const anExcluded = {
  cnpj: '11111111000111',
  name: 'Baixa Liquidez SA',
  ticker: null,
  reasonCode: 'baixa_liquidez',
  reasonText: 'Liquidez abaixo do mínimo',
  evidence: [{ label: 'Liquidez mínima', value: '1000000' }],
};

const aResponse = {
  asOf: '2026-10-30',
  totals: { eligible: 1, excluded: 1 },
  eligible: [anEligible],
  excluded: [anExcluded],
  reasons: ExclusionReasonSchema.options.map((code) => ({ code, text: `Texto de ${code}` })),
};

describe('API-01 universe contracts', () => {
  it('API-01 accepts a complete response', () => {
    expect(UniverseResponseSchema.safeParse(aResponse).success).toBe(true);
  });

  it('API-11 requires the 12 reasons in the catalog', () => {
    const response = { ...aResponse, reasons: aResponse.reasons.slice(1) };

    expect(UniverseResponseSchema.safeParse(response).success).toBe(false);
  });

  it('API-01 accepts a company without sector', () => {
    const response = { ...aResponse, eligible: [{ ...anEligible, sector: null }] };

    expect(UniverseResponseSchema.safeParse(response).success).toBe(true);
  });

  it.each(Object.keys(anEligible))('API-01 requires the eligible field %s', (field) => {
    const eligible = Object.fromEntries(
      Object.entries(anEligible).filter(([name]) => name !== field),
    );

    const result = UniverseResponseSchema.safeParse({ ...aResponse, eligible: [eligible] });

    expect(result.success).toBe(false);
  });

  it.each(Object.keys(anExcluded))('API-01 requires the excluded field %s', (field) => {
    const excluded = Object.fromEntries(
      Object.entries(anExcluded).filter(([name]) => name !== field),
    );

    const result = UniverseResponseSchema.safeParse({ ...aResponse, excluded: [excluded] });

    expect(result.success).toBe(false);
  });

  it.each([300, '1e21', 'abc', ''])('API-01 refuses %s as a decimal', (marketCap) => {
    const response = { ...aResponse, eligible: [{ ...anEligible, marketCap }] };

    expect(UniverseResponseSchema.safeParse(response).success).toBe(false);
  });

  it('API-01 refuses an unknown marker', () => {
    const response = { ...aResponse, eligible: [{ ...anEligible, markers: ['outro'] }] };

    expect(UniverseResponseSchema.safeParse(response).success).toBe(false);
  });

  it('UNI-01 has exactly the 12 reasons of the specification', () => {
    expect(ExclusionReasonSchema.options).toEqual([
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
  });

  it('API-02 accepts a query without asOf', () => {
    expect(UniverseQuerySchema.parse({})).toEqual({});
  });

  it('API-04 accepts a date and refuses another format', () => {
    expect(UniverseQuerySchema.parse({ asOf: '2026-10-30' })).toEqual({ asOf: '2026-10-30' });
    expect(UniverseQuerySchema.safeParse({ asOf: '30/10/2026' }).success).toBe(false);
    expect(UniverseQuerySchema.safeParse({ asOf: '2026-02-30' }).success).toBe(false);
  });
});
