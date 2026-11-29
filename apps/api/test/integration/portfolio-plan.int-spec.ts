import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { PortfolioPlanSchema, ProblemDetailsSchema } from '@mf/contracts';

import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { CLOCK } from '../../src/shared/shared.tokens.js';
import { localDate } from '../builders/dates.js';
import { FixedClock } from '../fakes/fixed-clock.js';
import { createTestApp, type TestApp } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

const PLAN = '/api/v1/portfolio-plan';
/** Segunda-feira; o relógio fixo marca 12:00 UTC. */
const TODAY = '2027-01-04';
const NOW = '2027-01-04T12:00:00.000Z';

const aRequest = {
  totalCapital: '100000',
  targetPortfolioSize: 30,
  trancheIntervalMonths: 2,
  startDate: TODAY,
  taxRegime: 'BR',
  additionalContributionPerReplacement: '0',
  keepIfStillTopRanked: true,
  allowFractionalShares: true,
  isAcknowledged: true,
};

describe('RF-CAR-01 /api/v1/portfolio-plan', () => {
  let testApp: TestApp;
  let prisma: PrismaService;

  const api = () => request(testApp.baseUrl);
  const create = (overrides: object = {}) =>
    api()
      .post(PLAN)
      .send({ ...aRequest, ...overrides });

  async function expectRefused(
    overrides: object,
    expected: { status: number; detail: string },
  ): Promise<void> {
    const response = await create(overrides);

    expect(response.status).toBe(expected.status);
    expect(ProblemDetailsSchema.parse(response.body).detail).toBe(expected.detail);
    expect(await prisma.client().portfolioPlanRow.count()).toBe(0);
  }

  beforeAll(async () => {
    testApp = await createTestApp({
      overrides: [{ provide: CLOCK, useValue: new FixedClock(localDate(TODAY)) }],
    });
    prisma = testApp.app.get(PrismaService);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('PLN-14 answers 404 when there is no plan', async () => {
    const response = await api().get(PLAN);

    expect(response.status).toBe(404);
    expect(ProblemDetailsSchema.parse(response.body).code).toBe('PORTFOLIO_PLAN_NOT_FOUND');
  });

  it('SCH-05 creates the plan with 201 and answers it with the schedule of 5 tranches', async () => {
    const response = await create();

    expect(response.status).toBe(201);
    const plan = PortfolioPlanSchema.parse(response.body);
    expect(
      plan.tranches.map(({ scheduledDate, size, capital }) => [scheduledDate, size, capital]),
    ).toEqual([
      ['2027-01-04', 6, '20000'],
      ['2027-03-04', 6, '20000'],
      ['2027-05-04', 6, '20000'],
      ['2027-07-05', 6, '20000'],
      ['2027-09-06', 6, '20000'],
    ]);
    expect(plan.canBeDeleted).toBe(true);
  });

  it.each([19, 31])('PLN-03 refuses %i shares with 422', async (targetPortfolioSize) => {
    await expectRefused(
      { targetPortfolioSize },
      { status: 422, detail: 'Tamanho da carteira deve estar entre 20 e 30 ações (livro p. 102)' },
    );
  });

  it.each([29, 30])('PLN-04 refuses %i shares every 3 months with 422', async (size) => {
    await expectRefused(
      { targetPortfolioSize: size, trancheIntervalMonths: 3 },
      {
        status: 422,
        detail:
          'Com 29 ou 30 ações a cada 3 meses, o 5º lote cairia no mês 12. ' +
          'Use intervalo de 2 meses ou até 28 ações (livro p. 104)',
      },
    );
  });

  it('PLN-04 accepts 28 shares every 3 months with 201, the last tranche in month 9', async () => {
    const response = await create({ targetPortfolioSize: 28, trancheIntervalMonths: 3 });

    expect(response.status).toBe(201);
    const plan = PortfolioPlanSchema.parse(response.body);
    expect(plan.tranches.map(({ size }) => size)).toEqual([7, 7, 7, 7]);
  });

  it.each([
    ['a zero capital', { totalCapital: '0' }, 'O capital total deve ser maior que zero'],
    ['a negative capital', { totalCapital: '-1' }, 'O capital total deve ser maior que zero'],
    [
      'a negative additional contribution',
      { additionalContributionPerReplacement: '-0.01' },
      'O aporte adicional por reposição não pode ser negativo',
    ],
  ])('PLN-05 refuses %s with 422 and the message of the field', async (_, overrides, detail) => {
    const response = await create(overrides);

    expect(response.status).toBe(422);
    expect(ProblemDetailsSchema.parse(response.body)).toMatchObject({
      code: 'PORTFOLIO_INVALID_PLAN_SETTINGS',
      detail,
    });
    expect(await prisma.client().portfolioPlanRow.count()).toBe(0);
  });

  it('PLN-06 refuses a start date before today with 422', async () => {
    await expectRefused(
      { startDate: '2027-01-03' },
      { status: 422, detail: 'A data de início não pode ser anterior a hoje' },
    );
  });

  it('PLN-09 refuses a request without the acknowledgement with 422 and creates no plan', async () => {
    const response = await create({ isAcknowledged: false });

    expect(response.status).toBe(422);
    expect(ProblemDetailsSchema.parse(response.body).code).toBe(
      'PORTFOLIO_ACKNOWLEDGEMENT_REQUIRED',
    );
    expect(await prisma.client().portfolioPlanRow.count()).toBe(0);
    expect((await api().get(PLAN)).status).toBe(404);
  });

  it('PLN-10 stores the acknowledgement date and time and returns it from GET', async () => {
    await create().expect(201);

    const response = await api().get(PLAN);

    expect(response.status).toBe(200);
    expect(PortfolioPlanSchema.parse(response.body).acknowledgedAt).toBe(NOW);
    const stored = await prisma.client().portfolioPlanRow.findFirstOrThrow();
    expect(stored.acknowledgedAt.toISOString()).toBe(NOW);
  });

  it('PLN-11 refuses a second plan with 409', async () => {
    await create().expect(201);

    const response = await create({ totalCapital: '50000' });

    expect(response.status).toBe(409);
    expect(ProblemDetailsSchema.parse(response.body).detail).toBe(
      'Já existe um plano de carteira. Exclua-o antes de criar outro',
    );
    expect(await prisma.client().portfolioPlanRow.count()).toBe(1);
  });

  it('PLN-12 deletes a plan without purchases with its tranches', async () => {
    await create().expect(201);

    const response = await api().delete(PLAN);

    expect(response.status).toBe(204);
    expect(await prisma.client().portfolioPlanRow.count()).toBe(0);
    expect(await prisma.client().portfolioTrancheRow.count()).toBe(0);
    expect((await api().get(PLAN)).status).toBe(404);
  });

  it('PLN-13 refuses to delete a plan with a confirmed purchase with 409', async () => {
    const plan = PortfolioPlanSchema.parse((await create().expect(201)).body);
    await prisma.client().portfolioPositionRow.create({
      data: {
        id: 'position-1',
        planId: plan.id,
        trancheNumber: 1,
        ticker: 'WEGE3',
        cnpj: '84429695000111',
        purchaseDate: TODAY,
        quantity: 72,
        averagePrice: '46.16',
        costs: '0',
        plannedSaleDate: '2028-01-04',
        isOffList: false,
      },
    });

    const response = await api().delete(PLAN);

    expect(response.status).toBe(409);
    expect(ProblemDetailsSchema.parse(response.body).code).toBe(
      'PORTFOLIO_PLAN_HAS_PURCHASES_CONFLICT',
    );
    expect(PortfolioPlanSchema.parse((await api().get(PLAN)).body).canBeDeleted).toBe(false);
    expect(await prisma.client().portfolioPlanRow.count()).toBe(1);
  });

  it('PLN-15 stores the capital and the contribution as TEXT and returns them as strings', async () => {
    await create({
      totalCapital: '100000.55',
      additionalContributionPerReplacement: '33333.333333333333333333',
    }).expect(201);

    const rows = await prisma
      .client()
      .$queryRawUnsafe<{ total_capital: unknown; contribution: unknown; kind: string }[]>(
        'SELECT total_capital, additional_contribution_per_replacement AS contribution, ' +
          'typeof(total_capital) AS kind FROM portfolio_plan',
      );
    const response = await api().get(PLAN);

    expect(rows).toEqual([
      { total_capital: '100000.55', contribution: '33333.333333333333333333', kind: 'text' },
    ]);
    expect(PortfolioPlanSchema.parse(response.body).settings).toMatchObject({
      totalCapital: '100000.55',
      additionalContributionPerReplacement: '33333.333333333333333333',
    });
  });
});
