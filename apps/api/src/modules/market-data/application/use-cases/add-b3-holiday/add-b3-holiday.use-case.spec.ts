import { beforeEach, describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import { InMemoryB3HolidayRepository } from '../../../../../../test/fakes/in-memory-b3-holiday.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { AddB3HolidayUseCase } from './add-b3-holiday.use-case.js';

describe('RF-CFG-02 AddB3HolidayUseCase', () => {
  let holidays: InMemoryB3HolidayRepository;
  let useCase: AddB3HolidayUseCase;

  beforeEach(() => {
    holidays = new InMemoryB3HolidayRepository();
    useCase = new AddB3HolidayUseCase(holidays, new InlineUnitOfWork());
  });

  it('HOL-02 stores a weekday holiday with its description', async () => {
    const result = await useCase.execute({ date: '2028-01-03', description: 'Feriado local' });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toEqual({ date: '2028-01-03', description: 'Feriado local' });
    const stored = await holidays.findByDate(localDate('2028-01-03'));
    expect(stored?.description).toBe('Feriado local');
  });

  it('HOL-04 rejects a date that is already a holiday with "DD/MM/AAAA já é feriado"', async () => {
    await useCase.execute({ date: '2026-12-25', description: 'Natal' });

    const result = await useCase.execute({ date: '2026-12-25', description: 'Outro' });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_HOLIDAY_CONFLICT');
    expect(result.error.message).toBe('25/12/2026 já é feriado');
    expect((await holidays.findByDate(localDate('2026-12-25')))?.description).toBe('Natal');
  });

  it('HOL-05 rejects a weekend date and stores nothing', async () => {
    const result = await useCase.execute({ date: '2026-11-21', description: 'Sábado' });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe('21/11/2026 é fim de semana; não precisa ser cadastrado');
    expect(holidays.holidays.size).toBe(0);
  });

  it('rejects a date that does not exist', async () => {
    const result = await useCase.execute({ date: '2026-02-30', description: 'Inexistente' });

    expect(result.ok).toBe(false);
    expect(holidays.holidays.size).toBe(0);
  });
});
