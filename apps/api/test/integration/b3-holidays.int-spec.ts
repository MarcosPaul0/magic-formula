import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { B3Holiday } from '../../src/modules/market-data/domain/model/b3-holiday.entity.js';
import { PrismaB3HolidayRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-b3-holiday.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { localDate } from '../builders/dates.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';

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
});
