import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { B3HolidayListSchema, B3HolidaySchema, ProblemDetailsSchema } from '@mf/contracts';

import { B3Holiday } from '../../src/modules/market-data/domain/model/b3-holiday.entity.js';
import { MarketDataFacade, MarketDataModule } from '../../src/modules/market-data/index.js';
import { PrismaB3HolidayRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-b3-holiday.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { localDate } from '../builders/dates.js';
import {
  createTestApp,
  createTestDatabase,
  type TestApp,
  type TestDatabase,
} from './support/create-test-app.js';

/** Spec da E4a, Assumptions: "Lista de feriados 2026–2027". */
const HOLIDAYS_2026 = [
  '2026-01-01',
  '2026-02-16',
  '2026-02-17',
  '2026-04-03',
  '2026-04-21',
  '2026-05-01',
  '2026-06-04',
  '2026-09-07',
  '2026-10-12',
  '2026-11-02',
  '2026-11-20',
  '2026-12-24',
  '2026-12-25',
  '2026-12-31',
];
const HOLIDAYS_2027 = [
  '2027-01-01',
  '2027-02-08',
  '2027-02-09',
  '2027-03-26',
  '2027-04-21',
  '2027-05-27',
  '2027-09-07',
  '2027-10-12',
  '2027-11-02',
  '2027-11-15',
  '2027-12-24',
  '2027-12-31',
];

function aHoliday(iso: string, description: string): B3Holiday {
  const holiday = B3Holiday.create({ date: localDate(iso), description });
  if (!holiday.ok) throw holiday.error;
  return holiday.value;
}

describe('RF-CFG-02 B3 holidays', () => {
  describe('fresh database', () => {
    let database: TestDatabase;
    let prisma: PrismaService;
    let repository: PrismaB3HolidayRepository;

    beforeAll(async () => {
      database = await createTestDatabase();
      prisma = new PrismaService(database.databaseUrl);
      await prisma.onModuleInit();
      repository = new PrismaB3HolidayRepository(prisma);
    });

    afterAll(async () => {
      await prisma.onModuleDestroy();
      await database.cleanup();
    });

    it('HOL-01 comes with exactly the 2026 and 2027 B3 holidays of the spec, each described', async () => {
      const holidays = await repository.findBetween(
        localDate('2026-01-01'),
        localDate('2027-12-31'),
      );

      expect(holidays.map((holiday) => holiday.date.toString())).toEqual([
        ...HOLIDAYS_2026,
        ...HOLIDAYS_2027,
      ]);
      expect(holidays.every((holiday) => holiday.description.length > 0)).toBe(true);
      expect(holidays.every((holiday) => holiday.date.isWeekday())).toBe(true);
      expect(await prisma.b3Holiday.count()).toBe(26);
    });

    it('HOL-01 describes the holidays in pt-BR', async () => {
      const christmas = await repository.findByDate(localDate('2026-12-25'));
      const eve = await repository.findByDate(localDate('2027-12-24'));

      expect(christmas?.description).toBe('Natal');
      expect(eve?.description).toBe('Véspera de Natal (sem pregão)');
    });
  });

  describe('PrismaB3HolidayRepository', () => {
    let database: TestDatabase;
    let prisma: PrismaService;
    let repository: PrismaB3HolidayRepository;

    beforeAll(async () => {
      database = await createTestDatabase();
      prisma = new PrismaService(database.databaseUrl);
      await prisma.onModuleInit();
      repository = new PrismaB3HolidayRepository(prisma);
    });

    beforeEach(async () => {
      await prisma.b3Holiday.deleteMany();
    });

    afterAll(async () => {
      await prisma.onModuleDestroy();
      await database.cleanup();
    });

    it('saves a holiday and finds it by date', async () => {
      await repository.save(aHoliday('2028-01-03', 'Feriado local'));

      const found = await repository.findByDate(localDate('2028-01-03'));

      expect(found?.date.toString()).toBe('2028-01-03');
      expect(found?.description).toBe('Feriado local');
      expect(await repository.findByDate(localDate('2028-01-04'))).toBeUndefined();
    });

    it('finds the holidays between two dates, inclusive, in date order', async () => {
      await repository.save(aHoliday('2028-03-01', 'C'));
      await repository.save(aHoliday('2028-01-03', 'A'));
      await repository.save(aHoliday('2028-02-01', 'B'));
      await repository.save(aHoliday('2028-04-03', 'D'));

      const found = await repository.findBetween(localDate('2028-01-03'), localDate('2028-03-01'));

      expect(found.map((holiday) => holiday.date.toString())).toEqual([
        '2028-01-03',
        '2028-02-01',
        '2028-03-01',
      ]);
    });

    it('deletes a holiday by date', async () => {
      await repository.save(aHoliday('2028-01-03', 'A'));
      await repository.save(aHoliday('2028-01-04', 'B'));

      await repository.delete(localDate('2028-01-03'));

      expect(await repository.findByDate(localDate('2028-01-03'))).toBeUndefined();
      expect(await repository.findByDate(localDate('2028-01-04'))).toBeDefined();
    });
  });

  describe('/api/v1/b3-holidays', () => {
    const ENDPOINT = '/api/v1/b3-holidays';
    let testApp: TestApp;

    const list = (year: number) => request(testApp.baseUrl).get(`${ENDPOINT}?year=${String(year)}`);
    const add = (body: object) => request(testApp.baseUrl).post(ENDPOINT).send(body);
    const remove = (date: string) => request(testApp.baseUrl).delete(`${ENDPOINT}/${date}`);
    const datesOf = async (year: number) =>
      B3HolidayListSchema.parse((await list(year)).body).map(({ date }) => date);

    beforeAll(async () => {
      testApp = await createTestApp();
    });

    beforeEach(async () => {
      await testApp.app.get(PrismaService).b3Holiday.deleteMany({
        where: { date: { gte: '2028-01-01' } },
      });
    });

    afterAll(async () => {
      await testApp.close();
    });

    it('HOL-01 lists the preloaded holidays of 2027 in date order', async () => {
      const response = await list(2027);

      expect(response.status).toBe(200);
      expect(B3HolidayListSchema.parse(response.body).map(({ date }) => date)).toEqual(
        HOLIDAYS_2027,
      );
    });

    it('HOL-02 stores an added holiday and shows it in the list of the year, in date order', async () => {
      await add({ date: '2028-03-01', description: 'Feriado C' });

      const response = await add({ date: '2028-01-03', description: 'Feriado A' });

      expect(response.status).toBe(201);
      expect(B3HolidaySchema.parse(response.body)).toEqual({
        date: '2028-01-03',
        description: 'Feriado A',
      });
      expect(B3HolidayListSchema.parse((await list(2028)).body)).toEqual([
        { date: '2028-01-03', description: 'Feriado A' },
        { date: '2028-03-01', description: 'Feriado C' },
      ]);
    });

    it('HOL-02 rejects a request without description as invalid input (400)', async () => {
      const response = await add({ date: '2028-01-03', description: ' ' });

      expect(response.status).toBe(400);
      expect(await datesOf(2028)).toEqual([]);
    });

    it('HOL-03 deletes a holiday from the list of the year', async () => {
      await add({ date: '2028-01-03', description: 'Feriado A' });
      await add({ date: '2028-03-01', description: 'Feriado C' });

      const response = await remove('2028-01-03');

      expect(response.status).toBe(204);
      expect(await datesOf(2028)).toEqual(['2028-03-01']);
    });

    it('HOL-03 answers 404 for a date that is not a holiday', async () => {
      const response = await remove('2028-01-04');

      const problem = ProblemDetailsSchema.parse(response.body);
      expect(response.status).toBe(404);
      expect(problem.code).toBe('MARKET_DATA_HOLIDAY_NOT_FOUND');
    });

    it('HOL-04 rejects a date that is already a holiday with 409 and "DD/MM/AAAA já é feriado"', async () => {
      const response = await add({ date: '2027-12-24', description: 'Outra descrição' });

      const problem = ProblemDetailsSchema.parse(response.body);
      expect(response.status).toBe(409);
      expect(response.headers['content-type']).toContain('application/problem+json');
      expect(problem.code).toBe('MARKET_DATA_HOLIDAY_CONFLICT');
      expect(problem.detail).toBe('24/12/2027 já é feriado');
      expect(B3HolidayListSchema.parse((await list(2027)).body)).toContainEqual({
        date: '2027-12-24',
        description: 'Véspera de Natal (sem pregão)',
      });
    });

    it('HOL-05 rejects a weekend date with 422 and "DD/MM/AAAA é fim de semana; não precisa ser cadastrado"', async () => {
      const response = await add({ date: '2028-01-01', description: 'Confraternização Universal' });

      const problem = ProblemDetailsSchema.parse(response.body);
      expect(response.status).toBe(422);
      expect(response.headers['content-type']).toContain('application/problem+json');
      expect(problem.code).toBe('MARKET_DATA_HOLIDAY_ON_WEEKEND');
      expect(problem.detail).toBe('01/01/2028 é fim de semana; não precisa ser cadastrado');
      expect(await datesOf(2028)).toEqual([]);
    });

    it('MarketDataFacade.holidaysBetween returns the dates and the years with holidays', async () => {
      await add({ date: '2028-12-25', description: 'Natal' });
      const facade = testApp.app.select(MarketDataModule).get(MarketDataFacade);

      const result = await facade.holidaysBetween('2027-12-01', '2029-06-30');

      expect(result).toEqual({
        dates: ['2027-12-24', '2027-12-31', '2028-12-25'],
        yearsWithHolidays: [2027, 2028],
      });
    });
  });
});
