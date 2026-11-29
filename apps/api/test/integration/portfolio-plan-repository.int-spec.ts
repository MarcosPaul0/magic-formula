import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { Deviation } from '../../src/modules/portfolio/domain/model/deviation.entity.js';
import type { PortfolioPlan } from '../../src/modules/portfolio/domain/model/portfolio-plan.aggregate.js';
import { Tranche } from '../../src/modules/portfolio/domain/model/tranche.entity.js';
import { PortfolioPlanMapper } from '../../src/modules/portfolio/infrastructure/persistence/portfolio-plan.mapper.js';
import { PrismaPortfolioPlanRepository } from '../../src/modules/portfolio/infrastructure/persistence/prisma-portfolio-plan.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { PrismaUnitOfWork } from '../../src/shared/infrastructure/prisma/transaction.js';
import {
  aPortfolioPlan,
  aPosition,
  aRecommendedPortfolioPlan,
} from '../builders/portfolio-plan.builder.js';
import { decimal } from '../builders/statement-facts.builder.js';
import {
  aRecommendationItem,
  aTrancheRecommendation,
} from '../builders/tranche-recommendation.builder.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

const REPEATING_CAPITAL = '33333.333333333333333333';

const PORTFOLIO_TABLES = [
  'portfolio_plan',
  'portfolio_tranche',
  'portfolio_recommendation_item',
  'portfolio_position',
  'portfolio_deviation',
] as const;

/** Lote 1 com uma ação comprada, uma pulada e a substituta; lote 2 com capital dízima. */
function aPlanWithEverything(): PortfolioPlan {
  const recommendation = aTrancheRecommendation({
    items: [
      aRecommendationItem({ ticker: 'WEGE3', status: 'CONFIRMED', finalPosition: 1 }),
      aRecommendationItem({ ticker: 'VALE3', status: 'NOT_BOUGHT', finalPosition: 2 }),
      aRecommendationItem({
        ticker: 'RADL3',
        finalPosition: 7,
        referencePrice: decimal('12.345678901234567891'),
        substituteFor: 'VALE3',
      }),
    ],
  });
  const tranches = aPortfolioPlan().tranches.map((tranche) => {
    if (tranche.number === 1) return tranche.withRecommendation(recommendation);
    if (tranche.number !== 2) return tranche;
    return Tranche.restore({
      number: 2,
      size: tranche.size,
      capital: decimal(REPEATING_CAPITAL),
      baseDate: tranche.baseDate,
      recommendation: undefined,
    });
  });
  return aRecommendedPortfolioPlan(recommendation, {
    tranches,
    positions: [
      aPosition({ id: 'position-1', ticker: 'WEGE3', costs: decimal('4.9') }),
      aPosition({
        id: 'position-2',
        ticker: 'XPTO3',
        quantity: 10,
        averagePrice: decimal(REPEATING_CAPITAL),
        isOffList: true,
      }),
    ],
    deviations: [
      Deviation.restore({
        id: 'deviation-1',
        trancheNumber: 1,
        kind: 'SKIPPED',
        ticker: 'VALE3',
        occurredAt: new Date('2027-01-05T10:00:00.000Z'),
      }),
      Deviation.restore({
        id: 'deviation-2',
        trancheNumber: 1,
        kind: 'OFF_LIST',
        ticker: 'XPTO3',
        occurredAt: new Date('2027-01-06T10:00:00.000Z'),
      }),
    ],
  });
}

describe('RF-CAR-01 PrismaPortfolioPlanRepository', () => {
  let database: TestDatabase;
  let prisma: PrismaService;
  let repository: PrismaPortfolioPlanRepository;
  let unitOfWork: PrismaUnitOfWork;

  const rowCounts = async () => {
    const counts: Record<string, number> = {};
    for (const table of PORTFOLIO_TABLES) {
      const rows = await prisma.$queryRawUnsafe<{ total: bigint | number }[]>(
        `SELECT COUNT(*) AS total FROM ${table}`,
      );
      counts[table] = Number(rows[0]?.total);
    }
    return counts;
  };

  beforeAll(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
    repository = new PrismaPortfolioPlanRepository(prisma);
    unitOfWork = new PrismaUnitOfWork(prisma);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  it('answers undefined when no plan exists', async () => {
    expect(await repository.findCurrent()).toBeUndefined();
  });

  it('reads back a plan with recommendation, positions and deviations unchanged', async () => {
    const plan = aPlanWithEverything();

    await unitOfWork.run(() => repository.save(plan));
    const found = await repository.findCurrent();

    expect(found).toBeDefined();
    if (!found) return;
    expect(PortfolioPlanMapper.toPersistence(found)).toEqual(
      PortfolioPlanMapper.toPersistence(plan),
    );
    expect(found.tranche(1)?.recommendation?.items.map((item) => item.ticker)).toEqual([
      'WEGE3',
      'VALE3',
      'RADL3',
    ]);
    expect(found.tranche(2)?.recommendation).toBeUndefined();
    expect(found.deviationCount).toBe(2);
  });

  it('keeps decimal strings exactly, without rounding', async () => {
    await unitOfWork.run(() => repository.save(aPlanWithEverything()));

    const found = await repository.findCurrent();
    const stored = await prisma.$queryRawUnsafe<{ capital: string }[]>(
      'SELECT capital FROM portfolio_tranche WHERE number = 2',
    );

    expect(stored[0]?.capital).toBe(REPEATING_CAPITAL);
    expect(found?.tranche(2)?.capital.toString()).toBe(REPEATING_CAPITAL);
    expect(
      found?.activePositions
        .find((position) => position.ticker === 'XPTO3')
        ?.averagePrice.toString(),
    ).toBe(REPEATING_CAPITAL);
    expect(found?.tranche(1)?.recommendation?.findItem('RADL3')?.referencePrice.toString()).toBe(
      '12.345678901234567891',
    );
  });

  it('replaces the children on a second save instead of duplicating them', async () => {
    const created = aPortfolioPlan();
    await unitOfWork.run(() => repository.save(created));

    await unitOfWork.run(() => repository.save(aPlanWithEverything()));

    expect(await rowCounts()).toEqual({
      portfolio_plan: 1,
      portfolio_tranche: 5,
      portfolio_recommendation_item: 3,
      portfolio_position: 2,
      portfolio_deviation: 2,
    });
    expect((await repository.findCurrent())?.tranche(1)?.recommendation?.items).toHaveLength(3);
  });

  it('rolls the save back with the unit of work that failed', async () => {
    const save = unitOfWork.run(async () => {
      await repository.save(aPlanWithEverything());
      throw new Error('falha depois de gravar');
    });

    await expect(save).rejects.toThrow('falha depois de gravar');
    expect(await repository.findCurrent()).toBeUndefined();
  });

  it('PLN-12 deletes the plan and every row that hangs from it', async () => {
    await unitOfWork.run(() => repository.save(aPlanWithEverything()));

    await unitOfWork.run(() => repository.delete('plan-1'));

    expect(await repository.findCurrent()).toBeUndefined();
    expect(await rowCounts()).toEqual({
      portfolio_plan: 0,
      portfolio_tranche: 0,
      portfolio_recommendation_item: 0,
      portfolio_position: 0,
      portfolio_deviation: 0,
    });
  });
});
