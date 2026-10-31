import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ScreeningParametersResponseSchema } from '@mf/contracts';

import { ScreeningParameters } from '../../src/modules/screening/domain/value-objects/screening-parameters.vo.js';
import { PrismaScreeningParametersRepository } from '../../src/modules/screening/infrastructure/persistence/prisma-screening-parameters.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { aScreeningParameters } from '../builders/screening-parameters.builder.js';
import { decimal } from '../builders/statement-facts.builder.js';
import {
  createTestApp,
  createTestDatabase,
  type TestApp,
  type TestDatabase,
} from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

const CHANGED = aScreeningParameters({
  minDailyLiquidity: decimal('250000.5'),
  liquidityWindowSessions: 21,
  minMarketCap: decimal('300000000'),
  maxStatementAgeDays: 400,
  recentResultsDays: 3,
  blockRecentResults: false,
  floorNegativeWorkingCapital: false,
  includeLeasesInDebt: true,
  includeMinorityInterestInEv: true,
  maxSessionsWithoutTrade: 2,
  excludeJudicialRecovery: false,
  excludedSectors: ['UTILITIES'],
});

describe('RF-CFG-01 screening parameters persistence', () => {
  let database: TestDatabase;
  let prisma: PrismaService;
  let repository: PrismaScreeningParametersRepository;

  const storedRows = () =>
    prisma.$queryRawUnsafe<Record<string, unknown>[]>('SELECT * FROM screening_parameters');

  beforeAll(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
    repository = new PrismaScreeningParametersRepository(prisma);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  it('CFG-02 loads the defaults when nothing was saved', async () => {
    const loaded = await repository.load();

    expect(loaded.equals(ScreeningParameters.DEFAULTS)).toBe(true);
    expect(await storedRows()).toEqual([]);
  });

  it('CFG-01 stores every parameter in one row, with decimals as text', async () => {
    await repository.save(CHANGED);

    expect(await storedRows()).toEqual([
      {
        id: 'current',
        min_daily_liquidity: '250000.5',
        liquidity_window_sessions: 21,
        min_market_cap: '300000000',
        max_statement_age_days: 400,
        recent_results_days: 3,
        block_recent_results: false,
        floor_negative_working_capital: false,
        include_leases_in_debt: true,
        include_minority_interest_in_ev: true,
        max_sessions_without_trade: 2,
        exclude_judicial_recovery: false,
        excluded_sectors: '["UTILITIES"]',
      },
    ]);
  });

  it('CFG-01 loads what was saved', async () => {
    await repository.save(CHANGED);

    const loaded = await repository.load();

    expect(loaded.minDailyLiquidity.toString()).toBe('250000.5');
    expect(loaded.liquidityWindowSessions).toBe(21);
    expect(loaded.minMarketCap.toString()).toBe('300000000');
    expect(loaded.maxStatementAgeDays).toBe(400);
    expect(loaded.recentResultsDays).toBe(3);
    expect(loaded.blockRecentResults).toBe(false);
    expect(loaded.floorNegativeWorkingCapital).toBe(false);
    expect(loaded.includeLeasesInDebt).toBe(true);
    expect(loaded.includeMinorityInterestInEv).toBe(true);
    expect(loaded.maxSessionsWithoutTrade).toBe(2);
    expect(loaded.excludeJudicialRecovery).toBe(false);
    expect(loaded.excludedSectors).toEqual(['UTILITIES']);
  });

  it('CFG-01 replaces the row when saving again, and keeps an empty sector list', async () => {
    await repository.save(CHANGED);

    await repository.save(aScreeningParameters({ excludedSectors: [] }));

    expect(await storedRows()).toHaveLength(1);
    const loaded = await repository.load();
    expect(loaded.excludedSectors).toEqual([]);
    expect(loaded.minDailyLiquidity.toString()).toBe('1000000');
  });

  it('CFG-07 deletes the row on reset, so the defaults come back', async () => {
    await repository.save(CHANGED);

    await repository.reset();

    expect(await storedRows()).toEqual([]);
    expect((await repository.load()).equals(ScreeningParameters.DEFAULTS)).toBe(true);
  });

  it.each([
    ['a corrupted decimal', "UPDATE screening_parameters SET min_market_cap = 'abc'"],
    ['a corrupted sector list', "UPDATE screening_parameters SET excluded_sectors = '{}'"],
    ['an out-of-range value', 'UPDATE screening_parameters SET recent_results_days = 99'],
  ])('throws when loading %s', async (_, corruption) => {
    await repository.save(CHANGED);
    await prisma.$executeRawUnsafe(corruption);

    await expect(repository.load()).rejects.toThrow();
  });
});

const DEFAULT_VALUES = {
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

const CHANGED_VALUES = {
  minDailyLiquidity: '250000.5',
  liquidityWindowSessions: 21,
  minMarketCap: '300000000',
  maxStatementAgeDays: 400,
  recentResultsDays: 3,
  blockRecentResults: false,
  floorNegativeWorkingCapital: false,
  includeLeasesInDebt: true,
  includeMinorityInterestInEv: true,
  maxSessionsWithoutTrade: 2,
  excludeJudicialRecovery: false,
  excludedSectors: ['UTILITIES'],
};

const ENDPOINT = '/api/v1/screening-parameters';

describe('RF-CFG-01 /api/v1/screening-parameters', () => {
  let testApp: TestApp;

  const read = () => request(testApp.baseUrl).get(ENDPOINT);
  const save = (body: object) => request(testApp.baseUrl).put(ENDPOINT).send(body);
  const restore = () => request(testApp.baseUrl).post(`${ENDPOINT}/restore-defaults`);

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  beforeEach(async () => {
    await clearMarketDataTables(testApp.app.get(PrismaService));
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('API-06 answers with the values, the defaults, the ranges and the references', async () => {
    const response = await read();

    const body = ScreeningParametersResponseSchema.parse(response.body);
    expect(response.status).toBe(200);
    expect(body.values).toEqual(DEFAULT_VALUES);
    expect(body.parameters.map(({ name }) => name)).toEqual(Object.keys(DEFAULT_VALUES));
    expect(body.parameters.find(({ name }) => name === 'minMarketCap')).toEqual({
      name: 'minMarketCap',
      label: 'Valor de mercado mínimo',
      defaultValue: '1000000000',
      defaultDescription: 'R$ 1.000.000.000',
      rangeDescription: 'a partir de R$ 0',
      reference: 'Adaptação B3',
    });
    expect(body.parameters.find(({ name }) => name === 'recentResultsDays')).toEqual({
      name: 'recentResultsDays',
      label: 'Dias de resultado recente',
      defaultValue: 7,
      defaultDescription: '7 dias',
      rangeDescription: 'de 0 a 60 dias',
      reference: 'Livro',
    });
    expect(body.parameters.find(({ name }) => name === 'blockRecentResults')?.defaultValue).toBe(
      true,
    );
    expect(body.parameters.find(({ name }) => name === 'excludedSectors')?.defaultValue).toEqual([
      'FINANCIAL',
      'UTILITIES',
    ]);
  });

  it('API-07 saves a valid request and answers with the new values', async () => {
    const response = await save(CHANGED_VALUES);

    const body = ScreeningParametersResponseSchema.parse(response.body);
    expect(response.status).toBe(200);
    expect(body.values).toEqual(CHANGED_VALUES);
    expect(ScreeningParametersResponseSchema.parse((await read()).body).values).toEqual(
      CHANGED_VALUES,
    );
  });

  it('API-07 keeps the defaults in the descriptions after saving', async () => {
    await save(CHANGED_VALUES);

    const body = ScreeningParametersResponseSchema.parse((await read()).body);

    expect(body.parameters.find(({ name }) => name === 'minMarketCap')?.defaultValue).toBe(
      '1000000000',
    );
  });

  it.each([
    ['minDailyLiquidity', { minDailyLiquidity: '-1' }, 'a partir de R$ 0'],
    ['liquidityWindowSessions', { liquidityWindowSessions: 253 }, 'de 1 a 252 pregões'],
    ['minMarketCap', { minMarketCap: '-1' }, 'a partir de R$ 0'],
    ['maxStatementAgeDays', { maxStatementAgeDays: 0 }, 'de 1 a 730 dias'],
    ['recentResultsDays', { recentResultsDays: 61 }, 'de 0 a 60 dias'],
    ['maxSessionsWithoutTrade', { maxSessionsWithoutTrade: 43 }, 'de 0 a 42 pregões'],
    ['liquidityWindowSessions', { liquidityWindowSessions: 1.5 }, 'de 1 a 252 pregões'],
    [
      'excludedSectors',
      { excludedSectors: ['ENERGIA'] },
      'Financeiro, Utilidade Pública ou nenhum',
    ],
  ])('CFG-03 answers 422 for an out-of-range %s, saving nothing', async (_, invalid, range) => {
    const response = await save({ ...CHANGED_VALUES, ...invalid });

    expect(response.status).toBe(422);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.body).toMatchObject({ status: 422, code: 'SCREENING_INVALID_PARAMETERS' });
    expect(String((response.body as { detail: unknown }).detail)).toContain(range);
    expect(ScreeningParametersResponseSchema.parse((await read()).body).values).toEqual(
      DEFAULT_VALUES,
    );
  });

  it('API-07 answers 400 in Problem Details for a request with the wrong shape', async () => {
    const response = await save({ ...CHANGED_VALUES, minMarketCap: 300 });

    expect(response.status).toBe(400);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(ScreeningParametersResponseSchema.parse((await read()).body).values).toEqual(
      DEFAULT_VALUES,
    );
  });

  it('API-08 restores the defaults and answers 200 with them', async () => {
    await save(CHANGED_VALUES);

    const response = await restore();

    const body = ScreeningParametersResponseSchema.parse(response.body);
    expect(response.status).toBe(200);
    expect(body.values).toEqual(DEFAULT_VALUES);
    expect(body.parameters).toHaveLength(12);
    expect(ScreeningParametersResponseSchema.parse((await read()).body).values).toEqual(
      DEFAULT_VALUES,
    );
  });

  it('API-08 answers 200 when nothing was saved', async () => {
    const response = await restore();

    expect(response.status).toBe(200);
    expect(ScreeningParametersResponseSchema.parse(response.body).values).toEqual(DEFAULT_VALUES);
  });
});
