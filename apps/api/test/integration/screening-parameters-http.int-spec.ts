import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ScreeningParameters } from '../../src/modules/screening/domain/value-objects/screening-parameters.vo.js';
import { PrismaScreeningParametersRepository } from '../../src/modules/screening/infrastructure/persistence/prisma-screening-parameters.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { aScreeningParameters } from '../builders/screening-parameters.builder.js';
import { decimal } from '../builders/statement-facts.builder.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';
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
