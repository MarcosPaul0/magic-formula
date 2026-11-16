import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  NotBoughtResponseSchema,
  PortfolioPlanSchema,
  PositionListSchema,
  PositionSchema,
  ProblemDetailsSchema,
  RecommendationItemSchema,
} from '@mf/contracts';

import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { CLOCK } from '../../src/shared/shared.tokens.js';
import { localDate } from '../builders/dates.js';
import { FixedClock } from '../fakes/fixed-clock.js';
import { createTestApp, type TestApp } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';
import { seedRankedMarket } from './support/ranked-market.js';

const PLAN = '/api/v1/portfolio-plan';
const TRANCHE_1 = `${PLAN}/tranches/1`;
const PURCHASES = `${TRANCHE_1}/purchases`;
/** Terça-feira, dia do lote 1 e do início do plano. */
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

const aPurchase = {
  ticker: 'AAAA3',
  purchaseDate: TODAY,
  quantity: 163,
  averagePrice: '20.41',
  costs: '4.90',
};

describe('RF-CAR-04 purchases and deviations of /api/v1/portfolio-plan', () => {
  let testApp: TestApp;
  let prisma: PrismaService;

  const api = () => request(testApp.baseUrl);
  const purchase = (overrides: object = {}) =>
    api()
      .post(PURCHASES)
      .send({ ...aPurchase, ...overrides });

  beforeAll(async () => {
    testApp = await createTestApp({
      overrides: [{ provide: CLOCK, useValue: new FixedClock(localDate(TODAY)) }],
    });
    prisma = testApp.app.get(PrismaService);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
    await seedRankedMarket(prisma);
    await api().post(PLAN).send(aPlanRequest).expect(201);
    await api().post(`${TRANCHE_1}/recommendation`).expect(201);
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('BUY-01 confirms a recommended stock with 201 and the planned sale date', async () => {
    const response = await purchase();

    expect(response.status).toBe(201);
    expect(PositionSchema.parse(response.body)).toMatchObject({
      trancheNumber: 1,
      ticker: 'AAAA3',
      purchaseDate: TODAY,
      quantity: 163,
      averagePrice: '20.41',
      costs: '4.9',
      plannedSaleDate: '2027-11-03',
      isOffList: false,
    });
  });

  it.each([
    [
      'a fractional quantity',
      { quantity: 1.5 },
      'A quantidade deve ser um número inteiro maior que zero',
    ],
    ['a zero quantity', { quantity: 0 }, 'A quantidade deve ser um número inteiro maior que zero'],
    ['a zero price', { averagePrice: '0' }, 'O preço médio deve ser maior que zero'],
    ['negative costs', { costs: '-0.01' }, 'Os custos não podem ser negativos'],
    [
      'a date before the plan start',
      { purchaseDate: '2026-11-02' },
      'A data da compra deve estar entre o início do plano (03/11/2026) e hoje',
    ],
    [
      'a date after today',
      { purchaseDate: '2026-11-04' },
      'A data da compra deve estar entre o início do plano (03/11/2026) e hoje',
    ],
  ])('BUY-05 refuses %s with 422 and a pt-BR message', async (_, overrides, detail) => {
    const response = await purchase(overrides);

    expect(response.status).toBe(422);
    expect(ProblemDetailsSchema.parse(response.body)).toMatchObject({
      code: 'PORTFOLIO_INVALID_PURCHASE',
      detail,
    });
    expect(await prisma.client().portfolioPositionRow.count()).toBe(0);
  });

  it('BUY-05 refuses an edition with an invalid field with 422', async () => {
    const position = PositionSchema.parse((await purchase().expect(201)).body);

    const response = await api()
      .put(`${PLAN}/positions/${position.id}`)
      .send({ purchaseDate: TODAY, quantity: -5, averagePrice: '20.41', costs: '0' });

    expect(response.status).toBe(422);
    expect(ProblemDetailsSchema.parse(response.body).detail).toBe(
      'A quantidade deve ser um número inteiro maior que zero',
    );
  });

  it('BUY-04 edits a confirmed purchase', async () => {
    const position = PositionSchema.parse((await purchase().expect(201)).body);

    const response = await api()
      .put(`${PLAN}/positions/${position.id}`)
      .send({ purchaseDate: TODAY, quantity: 160, averagePrice: '20.5', costs: '0' });

    expect(response.status).toBe(200);
    expect(PositionSchema.parse(response.body)).toMatchObject({
      id: position.id,
      quantity: 160,
      averagePrice: '20.5',
      costs: '0',
    });
  });

  it('BUY-08 refuses the same company twice with 409', async () => {
    await purchase().expect(201);

    const response = await purchase({ quantity: 10 });

    expect(response.status).toBe(409);
    expect(ProblemDetailsSchema.parse(response.body).detail).toBe('AAAA3 já está na carteira');
    expect(await prisma.client().portfolioPositionRow.count()).toBe(1);
  });

  it('BUY-03 confirms the whole tranche with the suggested values', async () => {
    const response = await api().post(`${PURCHASES}/confirm-suggested`);

    expect(response.status).toBe(201);
    const positions = PositionListSchema.parse(response.body);
    expect(
      positions.map(({ ticker, quantity, averagePrice, costs }) => [
        ticker,
        quantity,
        averagePrice,
        costs,
      ]),
    ).toEqual(
      ['AAAA3', 'BBBB3', 'CCCC3', 'DDDD3', 'EEEE3', 'FFFF3'].map((ticker) => [
        ticker,
        163,
        '20.4',
        '0',
      ]),
    );
  });

  it('DEV-02 marks a stock as not bought and offers the next company as substitute', async () => {
    const response = await api().post(`${TRANCHE_1}/items/BBBB3/not-bought`);

    expect(response.status).toBe(200);
    expect(NotBoughtResponseSchema.parse(response.body).substitute).toMatchObject({
      ticker: 'GGGG3',
      finalPosition: 7,
      suggestedQuantity: 163,
    });
    const plan = PortfolioPlanSchema.parse((await api().get(PLAN)).body);
    expect(plan.deviationCount).toBe(1);
  });

  it('DEV-03 adds the substitute to the recommendation, open for confirmation', async () => {
    await api().post(`${TRANCHE_1}/items/BBBB3/not-bought`).expect(200);

    const response = await api().post(`${TRANCHE_1}/items/BBBB3/substitute`);

    expect(response.status).toBe(201);
    expect(RecommendationItemSchema.parse(response.body)).toMatchObject({
      ticker: 'GGGG3',
      status: 'OPEN',
      substituteFor: 'BBBB3',
    });
  });

  it('DEV-04 adds an off-list purchase of a ticker of the snapshot and registers the deviation', async () => {
    const response = await purchase({ ticker: 'GGGG3', isOffList: true });

    expect(response.status).toBe(201);
    expect(PositionSchema.parse(response.body)).toMatchObject({ ticker: 'GGGG3', isOffList: true });
    expect(PortfolioPlanSchema.parse((await api().get(PLAN)).body).deviationCount).toBe(1);
  });

  it('DEV-05 refuses an off-list ticker that is not in the snapshot of the tranche with 422', async () => {
    const response = await purchase({ ticker: 'ZZZZ3', isOffList: true });

    expect(response.status).toBe(422);
    expect(ProblemDetailsSchema.parse(response.body).detail).toBe(
      'ZZZZ3 não está no ranking deste lote',
    );
    expect(await prisma.client().portfolioPositionRow.count()).toBe(0);
    expect(await prisma.client().portfolioDeviationRow.count()).toBe(0);
  });
});
