import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ExclusionReasonSchema, UniverseResponseSchema } from '@mf/contracts';
import { Cnpj, Ticker } from '@mf/shared-kernel';

import {
  type ShareClass,
  TickerListing,
} from '../../src/modules/market-data/domain/model/ticker-listing.entity.js';
import { Quote } from '../../src/modules/market-data/domain/value-objects/quote.vo.js';
import { SectorClassification } from '../../src/modules/market-data/domain/value-objects/sector-classification.vo.js';
import { StatementLine } from '../../src/modules/market-data/domain/value-objects/statement-line.vo.js';
import { PrismaFinancialStatementRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-financial-statement.repository.js';
import { PrismaMarketRecordsRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { CLOCK } from '../../src/shared/shared.tokens.js';
import { aCompany } from '../builders/company.builder.js';
import { localDate } from '../builders/dates.js';
import { aFinancialStatement } from '../builders/financial-statement.builder.js';
import { decimal } from '../builders/statement-facts.builder.js';
import { FixedClock } from '../fakes/fixed-clock.js';
import { createTestApp, type TestApp } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

const TODAY = localDate('2026-10-31');
const LAST_SESSION = '2026-10-30';

function checkDigit(digits: readonly number[]): number {
  const sum = digits.reduce((total, digit, index) => {
    const weight = ((digits.length - 1 - index) % 8) + 2;
    return total + digit * weight;
  }, 0);
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

/** CNPJ válido a partir de um número, para ler o seed sem dezenas de literais. */
function cnpjFor(number: number): string {
  const base = Array.from(`${String(number).padStart(8, '0')}0001`, Number);
  const first = checkDigit(base);
  const second = checkDigit([...base, first]);
  return [...base, first, second].join('');
}

function aLine(accountCode: string, value: string, referenceDate = '2026-06-30'): StatementLine {
  return StatementLine.of({
    scope: 'CONSOLIDATED',
    accountCode,
    periodOrder: 'LATEST',
    periodStart: localDate(accountCode === '3.05' ? '2025-07-01' : referenceDate),
    periodEnd: localDate(referenceDate),
    description: 'Conta',
    value: decimal(value),
  });
}

/**
 * CGL = (1000 − 100 − 50) − (400 − 40) = 490 mi; capital tangível = 490 + 510 = 1 bi; ROC = 0,3.
 * VM = 100 mi × 20,40 = 2,04 bi; dívida líquida = 40 + 70 − 150 = −40 mi; EV = 2 bi; EY = 0,15.
 */
const ACCOUNTS: Readonly<Record<string, string>> = {
  '1.01': '1000000000',
  '1.01.01': '100000000',
  '1.01.02': '50000000',
  '2.01': '400000000',
  '2.01.04': '40000000',
  '2.02.01': '70000000',
  '1.02.03': '510000000',
  '2.03': '900000000',
  '3.05': '300000000',
};

/** O builder desconta 1.488.307 ações em tesouraria. */
const PAID_IN_SHARES = '101488307';

interface CompanySeed {
  readonly number: number;
  readonly name: string;
  readonly ticker?: string;
  readonly shareClass?: ShareClass;
  readonly status?: string;
  readonly market?: string;
  readonly issuerStatus?: string;
  readonly sector?: string;
  readonly specification?: string;
  readonly volume?: string;
  readonly close?: string;
  readonly paidInShares?: string;
  readonly referenceDate?: string;
  readonly receivedAt?: string;
  readonly accounts?: Readonly<Record<string, string | undefined>>;
}

const THE_ELIGIBLE: CompanySeed = { number: 1, name: 'Elegivel SA', ticker: 'ELEG3' };

const ONE_COMPANY_PER_REASON: readonly (CompanySeed & { readonly reason: string })[] = [
  { reason: 'nao_listada', number: 2, name: 'Cancelada', ticker: 'CANC3', status: 'CANCELADA' },
  { reason: 'sem_ticker_acao', number: 3, name: 'Sem Ticker' },
  {
    reason: 'estrangeira_bdr',
    number: 4,
    name: 'Estrangeira',
    ticker: 'ESTR3',
    specification: 'DRN',
  },
  { reason: 'setor_financeiro', number: 5, name: 'Banco', ticker: 'BANC3' },
  {
    reason: 'setor_utilidade_publica',
    number: 6,
    name: 'Energia',
    ticker: 'ENER3',
    sector: 'Energia Elétrica',
  },
  {
    reason: 'dados_desatualizados',
    number: 7,
    name: 'Atrasada',
    ticker: 'ATRA3',
    referenceDate: '2025-12-31',
    receivedAt: '2026-03-01',
  },
  {
    reason: 'dados_incompletos',
    number: 8,
    name: 'Incompleta',
    ticker: 'INCO3',
    accounts: { '1.01.01': undefined },
  },
  { reason: 'baixa_liquidez', number: 9, name: 'Iliquida', ticker: 'ILIQ3', volume: '10' },
  {
    reason: 'valor_mercado_abaixo_minimo',
    number: 10,
    name: 'Pequena',
    ticker: 'PEQU3',
    close: '0.01',
    // Com o PL padrão, VM/PL < 0,03 multiplicaria as ações por 1.000 (AD-005).
    accounts: { '2.03': '1000000' },
  },
  {
    reason: 'recuperacao_judicial',
    number: 11,
    name: 'Em Recuperacao',
    ticker: 'RECU3',
    issuerStatus: 'EM RECUPERAÇÃO JUDICIAL',
  },
  {
    reason: 'capital_tangivel_nao_positivo',
    number: 12,
    name: 'Sem Capital',
    ticker: 'SCAP3',
    accounts: { '1.02.03': '0', '2.01': '2000000000' },
  },
  {
    reason: 'ev_nao_positivo',
    number: 13,
    name: 'Muito Caixa',
    ticker: 'CAIX3',
    accounts: { '1.01.01': '3000000000' },
  },
];

describe('RF-UNI-04 GET /api/v1/universe', () => {
  const logLines: string[] = [];
  let testApp: TestApp;
  let prisma: PrismaService;
  let records: PrismaMarketRecordsRepository;
  let statements: PrismaFinancialStatementRepository;

  const getUniverse = (query = '') => request(testApp.baseUrl).get(`/api/v1/universe${query}`);

  async function seedCompany(seed: CompanySeed): Promise<void> {
    const cnpj = cnpjFor(seed.number);
    await records.saveCompanies([
      aCompany({
        cnpj: unwrapCnpj(cnpj),
        legalName: seed.name,
        tradeName: seed.name,
        sector: seed.sector ?? 'Máquinas',
        status: seed.status ?? 'ATIVO',
        market: 'market' in seed ? seed.market : 'BOLSA',
        issuerStatus: seed.issuerStatus ?? 'FASE OPERACIONAL',
      }),
    ]);
    const referenceDate = seed.referenceDate ?? '2026-06-30';
    const accounts = { ...ACCOUNTS, ...seed.accounts };
    await statements.saveAll([
      aFinancialStatement()
        .withCnpj(cnpj)
        .withType('ANNUAL')
        .withReferenceDate(referenceDate)
        .withReceivedAt(seed.receivedAt ?? '2026-08-12')
        .withShareCount(seed.paidInShares ?? PAID_IN_SHARES)
        .withLines(
          Object.entries(accounts).flatMap(([account, value]) =>
            value === undefined ? [] : [aLine(account, value, referenceDate)],
          ),
        )
        .build(),
    ]);
    if (!seed.ticker) return;
    await records.saveTickerListings([aListing(seed.ticker, cnpj, seed.shareClass ?? 'ON')]);
    await records.saveQuotes([aQuote(seed)]);
  }

  beforeAll(async () => {
    testApp = await createTestApp({
      env: { LOG_LEVEL: 'info' },
      logDestination: { write: (line: string) => logLines.push(line) },
      overrides: [{ provide: CLOCK, useValue: new FixedClock(TODAY) }],
    });
    prisma = testApp.app.get(PrismaService);
    records = new PrismaMarketRecordsRepository(prisma);
    statements = new PrismaFinancialStatementRepository(prisma);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('API-01 answers with the as-of date and the lists, with decimals as strings', async () => {
    await seedCompany(THE_ELIGIBLE);
    await seedCompany({ number: 9, name: 'Iliquida', ticker: 'ILIQ3', volume: '10' });

    const response = await getUniverse(`?asOf=${LAST_SESSION}`);

    expect(response.status).toBe(200);
    expect(UniverseResponseSchema.safeParse(response.body).success).toBe(true);
    expect(response.body).toEqual({
      asOf: '2026-10-30',
      totals: { eligible: 1, excluded: 1 },
      reasons: expect.any(Array) as unknown,
      eligible: [
        {
          cnpj: cnpjFor(1),
          name: 'Elegivel SA',
          ticker: 'ELEG3',
          sector: 'Máquinas',
          netWorkingCapital: '490000000',
          tangibleCapital: '1000000000',
          netDebt: '-40000000',
          enterpriseValue: '2000000000',
          ebitTtm: '300000000',
          marketCap: '2040000000',
          liquidity: '2000000',
          returnOnCapital: '0.3',
          earningsYield: '0.15',
          markers: [],
          isPurchaseBlocked: false,
          daysSinceResults: 79,
        },
      ],
      excluded: [
        {
          cnpj: cnpjFor(9),
          name: 'Iliquida',
          ticker: 'ILIQ3',
          reasonCode: 'baixa_liquidez',
          reasonText: 'Liquidez abaixo do mínimo',
          evidence: [
            { label: 'Volume médio diário', value: '10' },
            { label: 'Liquidez mínima', value: '1000000' },
          ],
        },
      ],
    });
  });

  it('UNI-01 lists one company per reason with exactly the 12 reasons, each once', async () => {
    await seedCompany(THE_ELIGIBLE);
    for (const seed of ONE_COMPANY_PER_REASON) await seedCompany(seed);
    await records.replaceSectorClassifications([
      SectorClassification.of({
        issuerCode: 'BANC',
        economicSector: 'Financeiro',
        subsector: 'Bancos',
        segment: 'Bancos',
        tradingName: 'BANCO',
        listingSegment: undefined,
      }),
    ]);

    const response = await getUniverse(`?asOf=${LAST_SESSION}`);

    const body = UniverseResponseSchema.parse(response.body);
    const reasonOf = new Map(body.excluded.map(({ name, reasonCode }) => [name, reasonCode]));
    expect(body.totals).toEqual({ eligible: 1, excluded: 12 });
    expect(body.eligible.map(({ ticker }) => ticker)).toEqual(['ELEG3']);
    for (const { name, reason } of ONE_COMPANY_PER_REASON) {
      expect([name, reasonOf.get(name)]).toEqual([name, reason]);
    }
  });

  it('UNI-21 returns the values that caused each exclusion through the real path', async () => {
    for (const seed of ONE_COMPANY_PER_REASON) await seedCompany(seed);

    const response = await getUniverse(`?asOf=${LAST_SESSION}`);

    const body = UniverseResponseSchema.parse(response.body);
    const evidenceOf = (name: string) =>
      body.excluded.find((company) => company.name === name)?.evidence;
    expect(evidenceOf('Cancelada')).toEqual([{ label: 'Situação na CVM', value: 'CANCELADA' }]);
    expect(evidenceOf('Sem Ticker')).toEqual([{ label: 'Tickers no cadastro', value: 'nenhum' }]);
    expect(evidenceOf('Estrangeira')).toEqual([{ label: 'Tickers de BDR', value: 'ESTR3' }]);
    expect(evidenceOf('Energia')).toEqual([{ label: 'Setor', value: 'Energia Elétrica' }]);
    expect(evidenceOf('Atrasada')).toEqual([
      { label: 'Data de referência da demonstração', value: '2025-12-31' },
      { label: 'Idade máxima (dias)', value: '200' },
    ]);
    expect(evidenceOf('Incompleta')).toEqual([
      { label: 'Termo faltante', value: 'Caixa e equivalentes' },
    ]);
    expect(evidenceOf('Pequena')).toEqual([
      { label: 'Valor de mercado', value: '1000000' },
      { label: 'Valor de mercado mínimo', value: '1000000000' },
    ]);
    expect(evidenceOf('Em Recuperacao')).toEqual([
      { label: 'Situação do emissor', value: 'EM RECUPERAÇÃO JUDICIAL' },
    ]);
    expect(evidenceOf('Sem Capital')).toEqual([{ label: 'Capital tangível', value: '0' }]);
    expect(evidenceOf('Muito Caixa')).toEqual([{ label: 'Valor da empresa', value: '-900000000' }]);
  });

  it('UNI-23 keeps a company without BOLSA in the cadastre when the FCA lists it', async () => {
    await seedCompany({ ...THE_ELIGIBLE, market: 'BALCÃO ORGANIZADO' });

    const response = await getUniverse(`?asOf=${LAST_SESSION}`);

    const universe = UniverseResponseSchema.parse(response.body);
    expect(universe.eligible.map(({ ticker }) => ticker)).toEqual(['ELEG3']);
  });

  it('UNI-24 leaves a company without any stock exchange evidence out of both lists', async () => {
    await seedCompany(THE_ELIGIBLE);
    await seedCompany({ number: 3, name: 'Debenturista', market: 'BALCÃO ORGANIZADO' });

    const response = await getUniverse(`?asOf=${LAST_SESSION}`);

    const universe = UniverseResponseSchema.parse(response.body);
    expect(universe.totals).toEqual({ eligible: 1, excluded: 0 });
    expect(universe.excluded).toEqual([]);
  });

  it('API-02 uses the last imported session when asOf is omitted', async () => {
    await seedCompany(THE_ELIGIBLE);
    await records.saveQuotes([aQuote({ ...THE_ELIGIBLE, close: '10' }, '2026-10-29')]);

    const response = await getUniverse();

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      asOf: '2026-10-30',
      eligible: [{ ticker: 'ELEG3', marketCap: '2040000000' }],
    });
  });

  it('API-03 answers 422 with SCREENING_AS_OF_IN_FUTURE for a date after today', async () => {
    await seedCompany(THE_ELIGIBLE);

    const response = await getUniverse('?asOf=2026-11-01');

    expect(response.status).toBe(422);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.body).toMatchObject({
      status: 422,
      code: 'SCREENING_AS_OF_IN_FUTURE',
      detail: 'A data-base 2026-11-01 está no futuro. Escolha uma data até 2026-10-31.',
    });
  });

  it('API-03 accepts today', async () => {
    await seedCompany(THE_ELIGIBLE);

    const response = await getUniverse('?asOf=2026-10-31');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ asOf: '2026-10-31' });
  });

  it.each(['30/10/2026', '2026-13-01', 'hoje'])(
    'API-04 answers 400 in Problem Details for the asOf %s',
    async (asOf) => {
      const response = await getUniverse(`?asOf=${asOf}`);

      expect(response.status).toBe(400);
      expect(response.headers['content-type']).toContain('application/problem+json');
      expect(response.body).toMatchObject({ status: 400 });
    },
  );

  it('API-05 answers 422 with SCREENING_NO_QUOTES without a quote up to asOf', async () => {
    await seedCompany(THE_ELIGIBLE);

    const response = await getUniverse('?asOf=2026-10-29');

    expect(response.status).toBe(422);
    expect(response.body).toMatchObject({
      status: 422,
      code: 'SCREENING_NO_QUOTES',
      detail: 'Não há cotação importada até 2026-10-29. Importe as cotações em Dados.',
    });
  });

  it('API-05 answers 422 when nothing was imported and asOf is omitted', async () => {
    const response = await getUniverse();

    expect(response.status).toBe(422);
    expect(response.body).toMatchObject({ code: 'SCREENING_NO_QUOTES' });
  });

  it('UNI-21 returns the 12 reasons in order, with the text each excluded company carries', async () => {
    await seedCompany(THE_ELIGIBLE);
    for (const seed of ONE_COMPANY_PER_REASON) await seedCompany(seed);

    const response = await getUniverse(`?asOf=${LAST_SESSION}`);
    const body = UniverseResponseSchema.parse(response.body);

    expect(body.reasons.map(({ code }) => code)).toEqual(ExclusionReasonSchema.options);
    expect(body.reasons).toContainEqual({
      code: 'baixa_liquidez',
      text: 'Liquidez abaixo do mínimo',
    });
    expect(body.excluded.length).toBeGreaterThan(0);
    for (const company of body.excluded) {
      const entry = body.reasons.find(({ code }) => code === company.reasonCode);
      expect(entry?.text).toBe(company.reasonText);
    }
  });

  it('UNI-26 measures resultado_recente from the empty current version', async () => {
    await seedCompany({ ...THE_ELIGIBLE, receivedAt: '2026-08-12', referenceDate: '2026-06-30' });
    await statements.saveAll([
      aFinancialStatement()
        .withCnpj(cnpjFor(THE_ELIGIBLE.number))
        .withType('ANNUAL')
        .withVersion(2)
        .withReferenceDate('2026-06-30')
        .withReceivedAt(LAST_SESSION)
        .build(),
    ]);

    const response = await getUniverse(`?asOf=${LAST_SESSION}`);

    expect(response.body).toMatchObject({
      eligible: [
        {
          markers: ['resultado_recente', 'versao_vigente_sem_linhas'],
          isPurchaseBlocked: true,
          daysSinceResults: 0,
        },
      ],
    });
  });

  it('PIT-02 ignores a statement delivered after the as-of date, and uses it from then on', async () => {
    await seedCompany({ ...THE_ELIGIBLE, receivedAt: '2026-10-30' });
    await records.saveQuotes([aQuote(THE_ELIGIBLE, '2026-10-29')]);

    const before = await getUniverse('?asOf=2026-10-29');
    const after = await getUniverse('?asOf=2026-10-30');

    expect(before.body).toMatchObject({
      eligible: [],
      excluded: [
        {
          reasonCode: 'dados_desatualizados',
          evidence: [
            { label: 'Data de referência da demonstração', value: 'nenhuma' },
            { label: 'Idade máxima (dias)', value: '200' },
          ],
        },
      ],
    });
    expect(after.body).toMatchObject({
      excluded: [],
      eligible: [
        {
          ticker: 'ELEG3',
          markers: ['resultado_recente'],
          isPurchaseBlocked: true,
          daysSinceResults: 0,
        },
      ],
    });
  });

  it('PIT-07 answers the same body twice', async () => {
    await seedCompany(THE_ELIGIBLE);
    for (const seed of ONE_COMPANY_PER_REASON) await seedCompany(seed);

    const first = await getUniverse(`?asOf=${LAST_SESSION}`);
    const second = await getUniverse(`?asOf=${LAST_SESSION}`);

    expect(second.body).toEqual(first.body);
  });

  it('IND-11 infers the share scale through the real path', async () => {
    await seedCompany({ ...THE_ELIGIBLE, paidInShares: '1590307', close: '20' });

    const response = await getUniverse(`?asOf=${LAST_SESSION}`);

    expect(response.body).toMatchObject({
      eligible: [{ marketCap: '2040000000', markers: ['quantidade_acoes_inferida'] }],
    });
  });

  describe('CFG-04 parameters saved through the API', () => {
    const PARAMETERS = '/api/v1/screening-parameters';
    const DEFAULTS = {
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
    const BANK: CompanySeed = { number: 5, name: 'Banco', ticker: 'BANC3', sector: 'Bancos' };

    const saveParameters = (overrides: object) =>
      request(testApp.baseUrl)
        .put(PARAMETERS)
        .send({ ...DEFAULTS, ...overrides })
        .expect(200);

    const reasonOfTheOnlyExcluded = async () => {
      const body = UniverseResponseSchema.parse((await getUniverse(`?asOf=${LAST_SESSION}`)).body);
      return body.excluded.map(({ reasonCode }) => reasonCode);
    };

    it('CFG-04 stops excluding a reincluded sector, and restoring the defaults undoes it', async () => {
      await seedCompany(BANK);
      expect(await reasonOfTheOnlyExcluded()).toEqual(['setor_financeiro']);

      await saveParameters({ excludedSectors: ['UTILITIES'] });
      const reincluded = await getUniverse(`?asOf=${LAST_SESSION}`);
      await request(testApp.baseUrl).post(`${PARAMETERS}/restore-defaults`).expect(200);

      expect(reincluded.body).toMatchObject({
        totals: { eligible: 1, excluded: 0 },
        eligible: [{ ticker: 'BANC3' }],
      });
      expect(await reasonOfTheOnlyExcluded()).toEqual(['setor_financeiro']);
    });

    it.each([
      ['minDailyLiquidity', { minDailyLiquidity: '2000001' }, 'baixa_liquidez'],
      ['minMarketCap', { minMarketCap: '2040000001' }, 'valor_mercado_abaixo_minimo'],
      ['maxStatementAgeDays', { maxStatementAgeDays: 100 }, 'dados_desatualizados'],
    ])('CFG-04 applies a changed %s to the next read', async (_, overrides, reason) => {
      await seedCompany(THE_ELIGIBLE);
      expect(await reasonOfTheOnlyExcluded()).toEqual([]);

      await saveParameters(overrides);

      expect(await reasonOfTheOnlyExcluded()).toEqual([reason]);
    });

    it('CFG-04 applies excludeJudicialRecovery to the next read', async () => {
      await seedCompany({ ...THE_ELIGIBLE, issuerStatus: 'FALIDA' });
      expect(await reasonOfTheOnlyExcluded()).toEqual(['recuperacao_judicial']);

      await saveParameters({ excludeJudicialRecovery: false });

      expect(await reasonOfTheOnlyExcluded()).toEqual([]);
    });

    it('CFG-04 applies the debt and working capital options to the indicators', async () => {
      await seedCompany({
        ...THE_ELIGIBLE,
        accounts: { '2.01': '1000000000', '2.03.09': '9000000' },
      });

      await saveParameters({
        floorNegativeWorkingCapital: false,
        includeMinorityInterestInEv: true,
      });

      const response = await getUniverse(`?asOf=${LAST_SESSION}`);
      expect(response.body).toMatchObject({
        eligible: [{ tangibleCapital: '400000000', netDebt: '-31000000' }],
      });
    });

    it('CFG-04 applies blockRecentResults and recentResultsDays to the markers', async () => {
      await seedCompany({ ...THE_ELIGIBLE, receivedAt: '2026-10-25' });
      await saveParameters({ recentResultsDays: 5, blockRecentResults: false });
      const atTheLimit = await getUniverse(`?asOf=${LAST_SESSION}`);

      await saveParameters({ recentResultsDays: 4 });
      const pastTheLimit = await getUniverse(`?asOf=${LAST_SESSION}`);

      expect(atTheLimit.body).toMatchObject({
        eligible: [
          { markers: ['resultado_recente'], isPurchaseBlocked: false, daysSinceResults: 5 },
        ],
      });
      expect(pastTheLimit.body).toMatchObject({
        eligible: [{ markers: [], isPurchaseBlocked: false, daysSinceResults: 5 }],
      });
    });

    it('CFG-04 applies liquidityWindowSessions and maxSessionsWithoutTrade to the quotes', async () => {
      await seedCompany(THE_ELIGIBLE);
      await records.saveQuotes([aQuote({ ...THE_ELIGIBLE, volume: '4000000' }, '2026-10-29')]);
      await records.saveQuotes([aQuote({ ...THE_ELIGIBLE, ticker: 'OTHR3' }, '2026-10-31')]);

      const defaults = await getUniverse(`?asOf=${LAST_SESSION}`);
      await saveParameters({ liquidityWindowSessions: 1 });
      const windowOfOne = await getUniverse(`?asOf=${LAST_SESSION}`);
      await saveParameters({ maxSessionsWithoutTrade: 0 });
      const today = await getUniverse('?asOf=2026-10-31');

      expect(defaults.body).toMatchObject({ eligible: [{ liquidity: '3000000' }] });
      expect(windowOfOne.body).toMatchObject({ eligible: [{ liquidity: '2000000' }] });
      expect(today.body).toMatchObject({
        excluded: [
          {
            reasonCode: 'dados_incompletos',
            evidence: [{ label: 'Termo faltante', value: 'Preço de todas as classes' }],
          },
        ],
      });
    });
  });

  it('API-10 writes the as-of date, the counts and the duration to the log', async () => {
    await seedCompany(THE_ELIGIBLE);
    logLines.length = 0;

    await getUniverse(`?asOf=${LAST_SESSION}`);

    const entries = logLines
      .map((line) => JSON.parse(line) as Record<string, unknown>)
      .filter((entry) => entry['msg'] === 'universo calculado');
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ asOf: '2026-10-30', eligibleCount: 1, excludedCount: 0 });
    expect(entries[0]?.['durationMs']).toEqual(expect.any(Number));
  });
});

function unwrapCnpj(value: string): Cnpj {
  const cnpj = Cnpj.create(value);
  if (!cnpj.ok) throw cnpj.error;
  return cnpj.value;
}

function aListing(ticker: string, cnpj: string, shareClass: ShareClass): TickerListing {
  const parsed = Ticker.create(ticker);
  if (!parsed.ok) throw parsed.error;
  return TickerListing.of({
    ticker: parsed.value,
    cnpj: unwrapCnpj(cnpj),
    shareClass,
    market: 'Bolsa',
    listingSegment: undefined,
    isActive: true,
  });
}

function aQuote(seed: CompanySeed, sessionDate = LAST_SESSION): Quote {
  const ticker = seed.ticker ?? 'SEMT3';
  return Quote.of({
    ticker,
    sessionDate: localDate(sessionDate),
    close: decimal(seed.close ?? '20.4'),
    volume: decimal(seed.volume ?? '2000000'),
    tradeCount: 1,
    quantity: decimal('10000'),
    specification: seed.specification ?? 'ON      NM',
    isin: `BR${ticker}`,
  });
}
