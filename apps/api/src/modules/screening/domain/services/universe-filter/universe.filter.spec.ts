import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import { aScreeningParameters } from '../../../../../../test/builders/screening-parameters.builder.js';
import { decimal } from '../../../../../../test/builders/statement-facts.builder.js';
import {
  aCalculationProvenance,
  aTickerFacts,
  aUniverseCandidate,
} from '../../../../../../test/builders/universe-candidate.builder.js';
import {
  EXCLUSION_REASONS,
  type ExclusionReason,
} from '../../value-objects/exclusion-reason.vo.js';
import type { UniverseCandidate } from '../../value-objects/universe-candidate.vo.js';
import { UniverseFilter } from './universe.filter.js';

const SETTINGS = { parameters: aScreeningParameters(), asOf: localDate('2026-10-30') };

/** Quebra só uma regra de cada vez, com os valores que aparecem na evidência. */
const BREAKING_ONE_RULE: Readonly<Record<ExclusionReason, Partial<UniverseCandidate>>> = {
  nao_listada: { status: 'CANCELADA' },
  sem_ticker_acao: { tickers: [] },
  estrangeira_bdr: {
    tickers: [aTickerFacts(), aTickerFacts({ ticker: 'ABCD34', shareClass: 'BDR' })],
  },
  setor_financeiro: {
    sector: 'Financeiro',
    sectorExclusion: { kind: 'excluded', group: 'FINANCIAL' },
  },
  setor_utilidade_publica: {
    sector: 'Utilidade Pública',
    sectorExclusion: { kind: 'excluded', group: 'UTILITIES' },
  },
  dados_desatualizados: { statementReferenceDate: localDate('2025-12-31') },
  dados_incompletos: { missingTerms: ['cash'] },
  baixa_liquidez: { liquidity: decimal('999999') },
  valor_mercado_abaixo_minimo: { marketCap: decimal('999999999') },
  recuperacao_judicial: { issuerStatus: 'EM RECUPERAÇÃO JUDICIAL' },
  capital_tangivel_nao_positivo: { tangibleCapital: decimal('0') },
  ev_nao_positivo: { enterpriseValue: decimal('-1') },
};

const EXPECTED_EVIDENCE: Readonly<
  Record<ExclusionReason, readonly { readonly label: string; readonly value: string }[]>
> = {
  nao_listada: [{ label: 'Situação na CVM', value: 'CANCELADA' }],
  sem_ticker_acao: [{ label: 'Tickers no cadastro', value: 'nenhum' }],
  estrangeira_bdr: [{ label: 'Tickers de BDR', value: 'ABCD34' }],
  setor_financeiro: [{ label: 'Setor', value: 'Financeiro' }],
  setor_utilidade_publica: [{ label: 'Setor', value: 'Utilidade Pública' }],
  dados_desatualizados: [
    { label: 'Data de referência da demonstração', value: '2025-12-31' },
    { label: 'Idade máxima (dias)', value: '200' },
  ],
  dados_incompletos: [{ label: 'Termo faltante', value: 'Caixa e equivalentes' }],
  baixa_liquidez: [
    { label: 'Volume médio diário', value: '999999' },
    { label: 'Liquidez mínima', value: '1000000' },
  ],
  valor_mercado_abaixo_minimo: [
    { label: 'Valor de mercado', value: '999999999' },
    { label: 'Valor de mercado mínimo', value: '1000000000' },
  ],
  recuperacao_judicial: [{ label: 'Situação do emissor', value: 'EM RECUPERAÇÃO JUDICIAL' }],
  capital_tangivel_nao_positivo: [{ label: 'Capital tangível', value: '0' }],
  ev_nao_positivo: [{ label: 'Valor da empresa', value: '-1' }],
};

function candidatesWithOneReasonEach(): readonly UniverseCandidate[] {
  return EXCLUSION_REASONS.map((reason, index) =>
    aUniverseCandidate({
      cnpj: String(index).padStart(14, '0'),
      name: `Empresa ${reason}`,
      ...BREAKING_ONE_RULE[reason],
    }),
  );
}

describe('RF-UNI-01 UniverseFilter', () => {
  it('UNI-01 generates each of the 12 reasons exactly once, one company per reason', () => {
    const { eligible, excluded } = UniverseFilter.apply(candidatesWithOneReasonEach(), SETTINGS);

    expect(eligible).toEqual([]);
    expect(excluded.map(({ reason }) => reason).sort()).toEqual([...EXCLUSION_REASONS].sort());
    expect(excluded.map(({ name, reason }) => [name, reason])).toEqual(
      expect.arrayContaining(EXCLUSION_REASONS.map((reason) => [`Empresa ${reason}`, reason])),
    );
  });

  it('UNI-01 records only the first reason, in the order U1 to U10', () => {
    const reasons = EXCLUSION_REASONS.map((_, firstBroken) => {
      const fixed = EXCLUSION_REASONS.slice(0, firstBroken);
      const candidate = aUniverseCandidate({
        status: fixed.includes('nao_listada') ? 'ATIVO' : 'CANCELADA',
        tickers: tickersFixing(fixed),
        sector: 'Setor',
        sectorExclusion: sectorExclusionFixing(fixed),
        statementReferenceDate: fixed.includes('dados_desatualizados')
          ? localDate('2026-06-30')
          : localDate('2025-12-31'),
        missingTerms: fixed.includes('dados_incompletos') ? [] : ['cash'],
        liquidity: decimal(fixed.includes('baixa_liquidez') ? '1000000' : '999999'),
        marketCap: decimal(fixed.includes('valor_mercado_abaixo_minimo') ? '1000000000' : '1'),
        issuerStatus: fixed.includes('recuperacao_judicial') ? 'FASE OPERACIONAL' : 'FALIDA',
        tangibleCapital: decimal(fixed.includes('capital_tangivel_nao_positivo') ? '1' : '0'),
        enterpriseValue: decimal('-1'),
      });
      return UniverseFilter.apply([candidate], SETTINGS).excluded[0]?.reason;
    });

    expect(reasons).toEqual(EXCLUSION_REASONS);
  });

  it('UNI-01 keeps the last company eligible once every rule is satisfied', () => {
    const { eligible, excluded } = UniverseFilter.apply([aUniverseCandidate()], SETTINGS);

    expect(excluded).toEqual([]);
    expect(eligible).toHaveLength(1);
  });

  it('UNI-02 lists each CNPJ once, as eligible or as excluded', () => {
    const { eligible, excluded } = UniverseFilter.apply(
      [
        aUniverseCandidate({ cnpj: '1', status: 'CANCELADA' }),
        aUniverseCandidate({ cnpj: '1', status: 'CANCELADA' }),
        aUniverseCandidate({ cnpj: '2' }),
        aUniverseCandidate({ cnpj: '2' }),
      ],
      SETTINGS,
    );

    expect(excluded.map(({ cnpj }) => cnpj)).toEqual(['1']);
    expect(eligible.map(({ cnpj }) => cnpj)).toEqual(['2']);
  });

  it.each(EXCLUSION_REASONS)('UNI-21 returns the code, the text and the values of %s', (reason) => {
    const candidate = aUniverseCandidate({ name: 'Empresa', ...BREAKING_ONE_RULE[reason] });

    const [excluded] = UniverseFilter.apply([candidate], SETTINGS).excluded;

    expect(excluded?.reason).toBe(reason);
    expect(excluded?.reasonText).toMatch(/\S/);
    expect(excluded?.evidence).toEqual(EXPECTED_EVIDENCE[reason]);
    expect(excluded).toMatchObject({
      cnpj: '84429695000111',
      name: 'Empresa',
      ticker: 'WEGE3',
    });
  });

  it('UNI-21 has a distinct pt-BR text for each reason', () => {
    const { excluded } = UniverseFilter.apply(candidatesWithOneReasonEach(), SETTINGS);

    expect(new Set(excluded.map(({ reasonText }) => reasonText)).size).toBe(12);
    const textOf = (reason: ExclusionReason) =>
      excluded.find((company) => company.reason === reason)?.reasonText;
    expect(textOf('baixa_liquidez')).toBe('Liquidez abaixo do mínimo');
    expect(textOf('dados_incompletos')).toBe('Faltam dados para calcular os indicadores');
  });

  it('returns every indicator of an eligible company', () => {
    const [eligible] = UniverseFilter.apply(
      [
        aUniverseCandidate({
          markers: ['resultado_recente'],
          isPurchaseBlocked: true,
          daysSinceResults: 3,
        }),
      ],
      SETTINGS,
    ).eligible;

    expect(eligible).toMatchObject({
      cnpj: '84429695000111',
      name: 'WEG SA',
      ticker: 'WEGE3',
      sector: 'Bens Industriais',
      markers: ['resultado_recente'],
      isPurchaseBlocked: true,
      daysSinceResults: 3,
    });
    expect(eligible?.netWorkingCapital.toString()).toBe('100');
    expect(eligible?.tangibleCapital.toString()).toBe('1000');
    expect(eligible?.netDebt.toString()).toBe('-50');
    expect(eligible?.enterpriseValue.toString()).toBe('4999999950');
    expect(eligible?.ebitTtm.toString()).toBe('500');
    expect(eligible?.marketCap.toString()).toBe('5000000000');
    expect(eligible?.liquidity.toString()).toBe('2000000');
    expect(eligible?.returnOnCapital.toString()).toBe('0.5');
    expect(eligible?.earningsYield.toString()).toBe('0.0000001');
  });

  it('DET-01 carries the provenance of an eligible company', () => {
    const provenance = aCalculationProvenance({ ebitTerms: [] });

    const [eligible] = UniverseFilter.apply(
      [aUniverseCandidate({ provenance })],
      SETTINGS,
    ).eligible;

    expect(eligible?.provenance).toBe(provenance);
  });

  it('applies the stored parameters', () => {
    const lenient = {
      ...SETTINGS,
      parameters: aScreeningParameters({
        maxStatementAgeDays: 400,
        minDailyLiquidity: decimal('1'),
        minMarketCap: decimal('1'),
        excludeJudicialRecovery: false,
      }),
    };
    const candidates = [
      aUniverseCandidate({ cnpj: '1', statementReferenceDate: localDate('2025-12-31') }),
      aUniverseCandidate({ cnpj: '2', liquidity: decimal('1') }),
      aUniverseCandidate({ cnpj: '3', marketCap: decimal('1') }),
      aUniverseCandidate({ cnpj: '4', issuerStatus: 'FALIDA' }),
    ];

    expect(UniverseFilter.apply(candidates, SETTINGS).eligible).toEqual([]);
    expect(UniverseFilter.apply(candidates, lenient).eligible).toHaveLength(4);
  });

  it('orders eligible companies by ticker and excluded ones by name, with CNPJ as tiebreaker', () => {
    const { eligible, excluded } = UniverseFilter.apply(
      [
        aUniverseCandidate({ cnpj: '4', representativeTicker: 'VALE3' }),
        aUniverseCandidate({ cnpj: '3', representativeTicker: 'ABEV3' }),
        aUniverseCandidate({ cnpj: '2', representativeTicker: 'ABEV3' }),
        aUniverseCandidate({ cnpj: '7', name: 'Zeta', status: 'CANCELADA' }),
        aUniverseCandidate({ cnpj: '6', name: 'Ágil', status: 'CANCELADA' }),
        aUniverseCandidate({ cnpj: '8', name: 'Beta', status: 'CANCELADA' }),
        aUniverseCandidate({ cnpj: '5', name: 'Beta', status: 'CANCELADA' }),
      ],
      SETTINGS,
    );

    expect(eligible.map(({ cnpj }) => cnpj)).toEqual(['2', '3', '4']);
    expect(excluded.map(({ cnpj }) => cnpj)).toEqual(['6', '5', '8', '7']);
  });
});

function tickersFixing(fixed: readonly ExclusionReason[]): UniverseCandidate['tickers'] {
  if (!fixed.includes('sem_ticker_acao')) return [];
  if (!fixed.includes('estrangeira_bdr')) return [aTickerFacts({ specification: 'DRN' })];
  return [aTickerFacts()];
}

function sectorExclusionFixing(
  fixed: readonly ExclusionReason[],
): UniverseCandidate['sectorExclusion'] {
  if (!fixed.includes('setor_financeiro')) return { kind: 'excluded', group: 'FINANCIAL' };
  if (!fixed.includes('setor_utilidade_publica')) return { kind: 'excluded', group: 'UTILITIES' };
  return { kind: 'kept', isUndefinedSector: false };
}

describe('UNI-24 UniverseFilter', () => {
  it('leaves a company without stock exchange evidence out of both lists', () => {
    const outsider = aUniverseCandidate({
      cnpj: '12528708000107',
      market: 'BALCÃO ORGANIZADO',
      tickers: [],
    });

    const listing = UniverseFilter.apply([outsider], {
      parameters: aScreeningParameters(),
      asOf: localDate('2026-10-30'),
    });

    expect(listing.eligible).toEqual([]);
    expect(listing.excluded).toEqual([]);
  });

  it('keeps a BOLSA company without tickers in the excluded list', () => {
    const listing = UniverseFilter.apply([aUniverseCandidate({ tickers: [] })], {
      parameters: aScreeningParameters(),
      asOf: localDate('2026-10-30'),
    });

    expect(listing.excluded.map(({ reason }) => reason)).toEqual(['sem_ticker_acao']);
  });
});
