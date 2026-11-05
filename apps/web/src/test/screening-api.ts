import {
  type CalculationMemoryDto,
  type CalculationStepDto,
  type EligibleCompanyDto,
  type ExcludedCompanyDto,
  type ExclusionReasonEntryDto,
  ExclusionReasonSchema,
  type MarketCapPriceDto,
  type MemoryAccountDto,
  type PositionHistoryEntryDto,
  type RankedCompanyDto,
  type RankingComparisonDto,
  type RankingSnapshotDto,
  type RankingSnapshotSummaryDto,
  type ScreeningParameterDescription,
  type ScreeningParametersResponse,
  type ScreeningParameterValues,
  type UniverseResponse,
} from '@mf/contracts';

const API = 'http://localhost:3000/api/v1';

export const screeningUrls = {
  universe: `${API}/universe`,
  parameters: `${API}/screening-parameters`,
  restoreDefaults: `${API}/screening-parameters/restore-defaults`,
};

export function anEligibleCompany(overrides: Partial<EligibleCompanyDto> = {}): EligibleCompanyDto {
  return {
    cnpj: '84429695000111',
    name: 'WEG SA',
    ticker: 'WEGE3',
    sector: 'Bens Industriais',
    netWorkingCapital: '490000000',
    tangibleCapital: '1000000000',
    netDebt: '-40000000',
    enterpriseValue: '2000000000',
    ebitTtm: '300000000',
    marketCap: '2040000000',
    liquidity: '2000000.5',
    returnOnCapital: '0.3',
    earningsYield: '0.15',
    markers: [],
    isPurchaseBlocked: false,
    daysSinceResults: 79,
    ...overrides,
  };
}

export function anExcludedCompany(overrides: Partial<ExcludedCompanyDto> = {}): ExcludedCompanyDto {
  return {
    cnpj: '11111111000191',
    name: 'Ilíquida SA',
    ticker: 'ILIQ3',
    reasonCode: 'baixa_liquidez',
    reasonText: 'Liquidez abaixo do mínimo',
    evidence: [
      { label: 'Volume médio diário', value: '10' },
      { label: 'Liquidez mínima', value: '1000000' },
    ],
    ...overrides,
  };
}

const REASON_TEXTS_IN_TESTS: Partial<Record<ExclusionReasonEntryDto['code'], string>> = {
  nao_listada: 'Empresa sem registro ativo na CVM',
  baixa_liquidez: 'Liquidez abaixo do mínimo',
  setor_financeiro: 'Setor financeiro, excluído pelo livro (p. 105)',
  ev_nao_positivo: 'Valor da empresa zero ou negativo',
};

/** O catálogo de `reasons` como a API devolve; o texto dos outros motivos não importa aos testes. */
export function aReasonCatalog(): readonly ExclusionReasonEntryDto[] {
  return ExclusionReasonSchema.options.map((code) => ({
    code,
    text: REASON_TEXTS_IN_TESTS[code] ?? `Texto de ${code}`,
  }));
}

/** Os totais acompanham as listas, como na API. */
export function aUniverse(overrides: Partial<UniverseResponse> = {}): UniverseResponse {
  const eligible = overrides.eligible ?? [anEligibleCompany()];
  const excluded = overrides.excluded ?? [anExcludedCompany()];
  return {
    asOf: '2026-10-30',
    totals: { eligible: eligible.length, excluded: excluded.length },
    ...overrides,
    eligible,
    excluded,
    reasons: [...aReasonCatalog()],
  };
}

const DEFAULT_VALUES: ScreeningParameterValues = {
  minDailyLiquidity: '1000000',
  liquidityWindowSessions: 42,
  minMarketCap: '1000000000',
  maxStatementAgeDays: 200,
  recentResultsDays: 7,
  blockRecentResults: true,
  floorNegativeWorkingCapital: true,
  includeLeasesInDebt: false,
  includeMinorityInterestInEv: false,
  maxSessionsWithoutTrade: 5,
  excludeJudicialRecovery: true,
  excludedSectors: ['FINANCIAL', 'UTILITIES'],
};

type DescriptionRow = readonly [
  name: ScreeningParameterDescription['name'],
  label: string,
  defaultDescription: string,
  rangeDescription: string,
  reference: ScreeningParameterDescription['reference'],
];

const DESCRIPTIONS: readonly DescriptionRow[] = [
  [
    'minDailyLiquidity',
    'Liquidez mínima diária',
    'R$ 1.000.000/dia',
    'a partir de R$ 0',
    'Adaptação B3',
  ],
  [
    'liquidityWindowSessions',
    'Janela de liquidez',
    '42 pregões',
    'de 1 a 252 pregões',
    'Adaptação B3',
  ],
  ['minMarketCap', 'Valor de mercado mínimo', 'R$ 1.000.000.000', 'a partir de R$ 0', 'Livro'],
  ['maxStatementAgeDays', 'Idade máxima do balanço', '200 dias', 'de 1 a 730 dias', 'Adaptação B3'],
  ['recentResultsDays', 'Dias de resultado recente', '7 dias', 'de 0 a 60 dias', 'Livro'],
  [
    'blockRecentResults',
    'Bloquear compra com resultado recente',
    'Ligado',
    'ligado ou desligado',
    'Livro',
  ],
  [
    'floorNegativeWorkingCapital',
    'Zerar capital de giro negativo',
    'Ligado',
    'ligado ou desligado',
    'Livro',
  ],
  [
    'includeLeasesInDebt',
    'Incluir arrendamento na dívida',
    'Desligado',
    'ligado ou desligado',
    'Adaptação B3',
  ],
  [
    'includeMinorityInterestInEv',
    'Incluir minoritários no EV',
    'Desligado',
    'ligado ou desligado',
    'Adaptação B3',
  ],
  [
    'maxSessionsWithoutTrade',
    'Pregões sem negócio',
    '5 pregões',
    'de 0 a 42 pregões',
    'Adaptação B3',
  ],
  [
    'excludeJudicialRecovery',
    'Excluir recuperação judicial',
    'Ligado',
    'ligado ou desligado',
    'Adaptação B3',
  ],
  [
    'excludedSectors',
    'Setores excluídos',
    'Financeiro e Utilidade Pública',
    'qualquer combinação',
    'Livro',
  ],
];

export function someParameterValues(
  overrides: Partial<ScreeningParameterValues> = {},
): ScreeningParameterValues {
  return { ...DEFAULT_VALUES, ...overrides };
}

/** `defaultValue` vem do padrão, para o teste trocar só `values`. */
export function someParameters(
  overrides: Partial<ScreeningParameterValues> = {},
): ScreeningParametersResponse {
  return {
    values: someParameterValues(overrides),
    parameters: DESCRIPTIONS.map(
      ([name, label, defaultDescription, rangeDescription, reference]) => ({
        name,
        label,
        defaultValue: DEFAULT_VALUES[name],
        defaultDescription,
        rangeDescription,
        reference,
      }),
    ),
  };
}

/** Uma linha do snapshot com a memória mínima que o contrato aceita. */
export function aRankedCompany(overrides: Partial<RankedCompanyDto> = {}): RankedCompanyDto {
  const positions = {
    rocPosition: 1,
    eyPosition: 1,
    combinedRank: 2,
    finalPosition: 1,
    decile: 1,
  };
  return {
    ...positions,
    ticker: 'WEGE3',
    cnpj: '84429695000111',
    name: 'WEG SA',
    sector: 'Bens Industriais',
    returnOnCapital: '0.3',
    earningsYield: '0.15',
    marketCap: '2040000000',
    liquidity: '2000000.5',
    markers: [],
    isTopRanked: true,
    memory: { accounts: [], prices: [], ebitTerms: [], steps: [], positions },
    ...overrides,
  };
}

export const rankingUrls = {
  snapshots: `${API}/ranking-snapshots`,
  latest: `${API}/ranking-snapshots/latest`,
  snapshot: (id: string) => `${API}/ranking-snapshots/${id}`,
  company: (idOrLatest: string, ticker: string) =>
    `${API}/ranking-snapshots/${idOrLatest}/companies/${ticker}`,
  history: (ticker: string) => `${API}/ranked-companies/${ticker}/history`,
  compare: `${API}/ranking-snapshots/compare`,
};

/** A conta 3.05 da WEG no ITR do 2º trimestre de 2026 (03 §2.1), em R$. */
export function aMemoryAccount(overrides: Partial<MemoryAccountDto> = {}): MemoryAccountDto {
  return {
    usedFor: 'ebitYtd',
    accountCode: '3.05',
    description: 'Resultado Antes do Resultado Financeiro e dos Tributos',
    value: '3805395000',
    document: {
      type: 'QUARTERLY',
      referenceDate: '2026-06-30',
      version: 1,
      receivedAt: '2026-07-22',
      link: 'https://www.rad.cvm.gov.br/ENET/frmExibirArquivoIPEExterno.aspx?NumeroProtocoloEntrega=1',
    },
    ...overrides,
  };
}

export function aMarketCapPrice(overrides: Partial<MarketCapPriceDto> = {}): MarketCapPriceDto {
  return {
    ticker: 'WEGE3',
    shareClass: 'ON',
    price: '46.16',
    tradeDate: '2026-10-27',
    outstandingShares: '4196317270',
    ...overrides,
  };
}

const STEP_FORMULAS: Readonly<Record<CalculationStepDto['name'], string>> = {
  ebitTtm: 'EBIT LTM = EBIT do exercício (DFP)',
  netWorkingCapital: 'CGL = (ativo circulante − caixa) − (passivo circulante)',
  tangibleCapital: 'Capital tangível = max(CGL; 0) + imobilizado',
  returnOnCapital: 'ROC = EBIT LTM ÷ capital tangível',
  marketCap: 'Valor de mercado = Σ ações em circulação × preço, por classe',
  netDebt: 'Dívida líquida = empréstimos − caixa',
  enterpriseValue: 'EV = valor de mercado + dívida líquida',
  earningsYield: 'EY = EBIT LTM ÷ EV',
};

const CALCULATION_STEP_NAMES: readonly CalculationStepDto['name'][] = [
  'ebitTtm',
  'netWorkingCapital',
  'tangibleCapital',
  'returnOnCapital',
  'marketCap',
  'netDebt',
  'enterpriseValue',
  'earningsYield',
];

/** Os oito passos de DET-03 com os valores dados, na ordem da fórmula. */
export function someCalculationSteps(
  values: Readonly<Record<CalculationStepDto['name'], string>>,
): CalculationStepDto[] {
  return CALCULATION_STEP_NAMES.map((name) => ({
    name,
    formula: STEP_FORMULAS[name],
    value: values[name],
  }));
}

export function aCalculationMemory(
  overrides: Partial<CalculationMemoryDto> = {},
): CalculationMemoryDto {
  return {
    accounts: [aMemoryAccount()],
    prices: [aMarketCapPrice()],
    ebitTerms: [],
    steps: someCalculationSteps({
      ebitTtm: '300000000',
      netWorkingCapital: '490000000',
      tangibleCapital: '1000000000',
      returnOnCapital: '0.3',
      marketCap: '2040000000',
      netDebt: '-40000000',
      enterpriseValue: '2000000000',
      earningsYield: '0.15',
    }),
    positions: { rocPosition: 1, eyPosition: 1, combinedRank: 2, finalPosition: 1, decile: 1 },
    ...overrides,
  };
}

export function aPositionHistoryEntry(
  overrides: Partial<PositionHistoryEntryDto> = {},
): PositionHistoryEntryDto {
  return {
    snapshotId: 'snapshot-1',
    asOf: '2026-10-30',
    createdAt: '2026-10-31T13:00:00.000Z',
    isRanked: true,
    finalPosition: 1,
    decile: 1,
    isTopRanked: true,
    ...overrides,
  };
}

/** Uma comparação vazia entre dois snapshots; o teste preenche as listas que usa. */
export function aRankingComparison(
  overrides: Partial<RankingComparisonDto> = {},
): RankingComparisonDto {
  const from = overrides.from ?? aRankingSnapshotSummary({ id: 'snapshot-1', asOf: '2026-09-30' });
  const to = overrides.to ?? aRankingSnapshotSummary({ id: 'snapshot-2', asOf: '2026-10-30' });
  return {
    enteredTopRanked: [],
    leftTopRanked: [],
    movers: [],
    ...overrides,
    from,
    to,
    onlyInFrom: overrides.onlyInFrom ?? { asOf: from.asOf, companies: [] },
    onlyInTo: overrides.onlyInTo ?? { asOf: to.asOf, companies: [] },
  };
}

export function aRankingSnapshotSummary(
  overrides: Partial<RankingSnapshotSummaryDto> = {},
): RankingSnapshotSummaryDto {
  return {
    id: 'snapshot-1',
    asOf: '2026-10-30',
    createdAt: '2026-10-31T13:00:00.000Z',
    algorithmVersion: '1.0.0',
    universeSize: 1,
    ...overrides,
  };
}

/** O tamanho do universo acompanha as linhas, como na API. */
export function aRankingSnapshot(overrides: Partial<RankingSnapshotDto> = {}): RankingSnapshotDto {
  const companies = overrides.companies ?? [aRankedCompany()];
  return {
    ...aRankingSnapshotSummary(),
    contentHash: 'a'.repeat(64),
    parameters: someParameters(),
    universeSize: companies.length,
    ...overrides,
    companies,
  };
}

/** `count` linhas em ordem de posição final; as 30 primeiras no Top 30. */
export function rankedCompanies(count: number): RankedCompanyDto[] {
  return Array.from({ length: count }, (_, index) => {
    const position = index + 1;
    const ticker = `EMP${String(position).padStart(2, '0')}3`;
    return aRankedCompany({
      ticker,
      cnpj: String(position).padStart(14, '0'),
      name: `Empresa ${String(position)} SA`,
      finalPosition: position,
      combinedRank: position + 1,
      isTopRanked: position <= 30,
    });
  });
}
