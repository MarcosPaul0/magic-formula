import { beforeEach, describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import { InMemoryB3HolidayRepository } from '../../../../../../test/fakes/in-memory-b3-holiday.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { AddB3HolidayUseCase } from '../../use-cases/add-b3-holiday/add-b3-holiday.use-case.js';
import { GetB3HolidaysBetweenHandler } from './get-b3-holidays-between.handler.js';

describe('RF-CFG-02 GetB3HolidaysBetweenHandler', () => {
  let handler: GetB3HolidaysBetweenHandler;

  beforeEach(async () => {
    const holidays = new InMemoryB3HolidayRepository();
    handler = new GetB3HolidaysBetweenHandler(holidays);
    const add = new AddB3HolidayUseCase(holidays, new InlineUnitOfWork());
    for (const date of ['2026-01-01', '2026-11-20', '2026-12-25', '2027-02-08', '2027-12-31']) {
      await add.execute({ date, description: 'Feriado' });
    }
  });

  it('returns the holidays between the dates, inclusive, in order', async () => {
    const result = await handler.execute({
      from: localDate('2026-11-20'),
      to: localDate('2027-02-08'),
    });

    expect(result.dates).toEqual(['2026-11-20', '2026-12-25', '2027-02-08']);
  });

  it('HOL-07 lists the years with any holiday, counting holidays outside the interval', async () => {
    const result = await handler.execute({
      from: localDate('2026-12-26'),
      to: localDate('2028-06-30'),
    });

    expect(result.dates).toEqual(['2027-02-08', '2027-12-31']);
    expect(result.yearsWithHolidays).toEqual([2026, 2027]);
  });
});
