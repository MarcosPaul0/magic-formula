import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ProblemDetailsSchema, TrancheSchema } from '@mf/contracts';

import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { CLOCK } from '../../src/shared/shared.tokens.js';
import { localDate } from '../builders/dates.js';
import { FixedClock } from '../fakes/fixed-clock.js';
import { createTestApp, type TestApp } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';
import { LAST_SESSION, seedRankedMarket } from './support/ranked-market.js';

const PLAN = '/api/v1/portfolio-plan';
const TRANCHES = `${PLAN}/tranches`;
/** Terça-feira; a segunda 02/11 é feriado e o último pregão importado é a sexta 30/10. */
const TODAY = '2026-11-03';

const aPlanRequest = {
  totalCapital: '100000',
  targetPortfolioSize: 30,
  trancheIntervalMonths: 2,
  taxRegime: 'BR',
  additionalContributionPerReplacement: '0',
  keepIfStillTopRanked: true,
  allowFractionalShares: true,
  isAcknowledged: true,
};

describe('RF-CAR-03 /api/v1/portfolio-plan/tranches', () => {
  let testApp: TestApp;
  let prisma: PrismaService;

  const api = () => request(testApp.baseUrl);
  const recommend = (trancheNumber: number) =>
    api().post(`${TRANCHES}/${String(trancheNumber)}/recommendation`);

  beforeAll(async () => {
    testApp = await createTestApp({
      overrides: [{ provide: CLOCK, useValue: new FixedClock(localDate(TODAY)) }],
    });
    prisma = testApp.app.get(PrismaService);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
    await api().post(PLAN).send(aPlanRequest).expect(201);
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('SCH-10 reads a pending tranche without recommendation', async () => {
    const response = await api().get(`${TRANCHES}/2`);

    expect(response.status).toBe(200);
    expect(TrancheSchema.parse(response.body)).toMatchObject({
      number: 2,
      size: 6,
      capital: '20000',
      scheduledDate: '2027-01-04',
      status: 'PENDING',
      isBeforeScheduledDate: true,
      recommendation: null,
      substituteOffer: null,
    });
  });

  it('answers 404 for a tranche the plan does not have', async () => {
    const response = await api().get(`${TRANCHES}/6`);

    expect(response.status).toBe(404);
    expect(ProblemDetailsSchema.parse(response.body).code).toBe('PORTFOLIO_TRANCHE_NOT_FOUND');
  });

  it('REC-01 answers 201 with the recommendation linked to the snapshot of the last session', async () => {
    await seedRankedMarket(prisma);

    const response = await recommend(1);

    expect(response.status).toBe(201);
    const tranche = TrancheSchema.parse(response.body);
    const snapshots = await prisma.client().rankingSnapshotRow.findMany();
    expect(snapshots.map(({ id, asOf }) => [id, asOf])).toEqual([
      [tranche.recommendation?.snapshotId, LAST_SESSION],
    ]);
    expect(tranche).toMatchObject({
      number: 1,
      status: 'RECOMMENDED',
      scheduledDate: TODAY,
      recommendation: {
        rankingAsOf: LAST_SESSION,
        isLocked: false,
        total: '19951.2',
        leftover: '48.8',
      },
    });
    expect(
      tranche.recommendation?.items.map((item) => [
        item.ticker,
        item.finalPosition,
        item.referencePrice,
        item.priceDate,
        item.suggestedQuantity,
        item.suggestedValue,
      ]),
    ).toEqual(
      ['AAAA3', 'BBBB3', 'CCCC3', 'DDDD3', 'EEEE3', 'FFFF3'].map((ticker, index) => [
        ticker,
        index + 1,
        '20.4',
        LAST_SESSION,
        163,
        '3325.2',
      ]),
    );
    expect(TrancheSchema.parse((await api().get(`${TRANCHES}/1`)).body)).toEqual(tranche);
  });

  it('REC-10 refuses with 422 when the base has no quotes', async () => {
    const response = await recommend(1);

    expect(response.status).toBe(422);
    expect(ProblemDetailsSchema.parse(response.body).detail).toBe(
      'Importe as cotações da B3 antes de gerar a recomendação',
    );
    expect(await prisma.client().portfolioRecommendationItemRow.count()).toBe(0);
  });

  it('REC-11 refuses tranche 2 before tranche 1 with 409', async () => {
    await seedRankedMarket(prisma);

    const response = await recommend(2);

    expect(response.status).toBe(409);
    expect(ProblemDetailsSchema.parse(response.body).detail).toBe('Gere primeiro o lote 1');
    expect(await prisma.client().portfolioRecommendationItemRow.count()).toBe(0);
  });
});
