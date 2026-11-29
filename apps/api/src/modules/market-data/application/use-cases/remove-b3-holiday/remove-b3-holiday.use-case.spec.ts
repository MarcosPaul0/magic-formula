import { beforeEach, describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import { InMemoryB3HolidayRepository } from '../../../../../../test/fakes/in-memory-b3-holiday.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { AddB3HolidayUseCase } from '../add-b3-holiday/add-b3-holiday.use-case.js';
import { RemoveB3HolidayUseCase } from './remove-b3-holiday.use-case.js';

describe('RF-CFG-02 RemoveB3HolidayUseCase', () => {
  let holidays: InMemoryB3HolidayRepository;
  let useCase: RemoveB3HolidayUseCase;

  beforeEach(async () => {
    holidays = new InMemoryB3HolidayRepository();
    const unitOfWork = new InlineUnitOfWork();
    useCase = new RemoveB3HolidayUseCase(holidays, unitOfWork);
    const add = new AddB3HolidayUseCase(holidays, unitOfWork);
    await add.execute({ date: '2026-12-24', description: 'Véspera de Natal (sem pregão)' });
    await add.execute({ date: '2026-12-25', description: 'Natal' });
  });

  it('HOL-03 deletes the holiday and keeps the others', async () => {
    const result = await useCase.execute({ date: '2026-12-24' });

    expect(result.ok).toBe(true);
    expect(await holidays.findByDate(localDate('2026-12-24'))).toBeUndefined();
    expect(await holidays.findByDate(localDate('2026-12-25'))).toBeDefined();
  });

  it('HOL-03 answers not found for a date that is not a holiday', async () => {
    const result = await useCase.execute({ date: '2026-12-28' });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_HOLIDAY_NOT_FOUND');
    expect(holidays.holidays.size).toBe(2);
  });
});
