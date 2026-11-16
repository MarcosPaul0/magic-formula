import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { LEGAL_DISCLAIMER, ProblemDetailsSchema } from '@mf/contracts';

import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { CLOCK } from '../../src/shared/shared.tokens.js';
import { localDate } from '../builders/dates.js';
import { FixedClock } from '../fakes/fixed-clock.js';
import { createTestApp, type TestApp } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';
import { LAST_SESSION, seedRankedMarket } from './support/ranked-market.js';

const PLAN = '/api/v1/portfolio-plan';
const TRANCHE_1 = `${PLAN}/tranches/1`;
/** Terça-feira; o último pregão importado é a sexta 30/10. */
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

describe('RF-EXP-02 /api/v1/portfolio-plan/tranches/:n/purchases', () => {
  let testApp: TestApp;
  let prisma: PrismaService;

  const api = () => request(testApp.baseUrl);
  const download = (extension: string) =>
    api().get(`${TRANCHE_1}/purchases.${extension}`).responseType('blob');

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
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('EXP-01 downloads the CSV named after the reference session with one row per recommended stock', async () => {
    await api().post(`${TRANCHE_1}/recommendation`).expect(201);

    const response = await download('csv');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(response.headers['content-disposition']).toBe(
      `attachment; filename="lote-1-${LAST_SESSION}.csv"`,
    );
    const lines = (response.body as Buffer)
      .toString('utf8')
      .replace(/^\uFEFF/, '')
      .split('\r\n');
    expect(lines[0]).toBe(LEGAL_DISCLAIMER);
    expect(lines.slice(2, -1)).toEqual(
      ['AAAA3', 'BBBB3', 'CCCC3', 'DDDD3', 'EEEE3', 'FFFF3'].map(
        (ticker) => `${ticker};163;20,40;30/10/2026;3325,20`,
      ),
    );
  });

  it('EXP-03 downloads the PDF named after the reference session', async () => {
    await api().post(`${TRANCHE_1}/recommendation`).expect(201);

    const response = await download('pdf');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('application/pdf');
    expect(response.headers['content-disposition']).toBe(
      `attachment; filename="lote-1-${LAST_SESSION}.pdf"`,
    );
    expect((response.body as Buffer).subarray(0, 5).toString('latin1')).toBe('%PDF-');
  });

  it.each(['csv', 'pdf'])(
    'EXP-04 answers 404 to the %s export when the tranche has no recommendation',
    async (extension) => {
      const response = await api().get(`${TRANCHE_1}/purchases.${extension}`);

      expect(response.status).toBe(404);
      expect(ProblemDetailsSchema.parse(response.body)).toMatchObject({
        code: 'PORTFOLIO_RECOMMENDATION_NOT_FOUND',
        detail: 'O lote 1 ainda não tem recomendação. Gere a recomendação primeiro',
      });
    },
  );
});
