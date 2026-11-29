import { beforeEach, describe, expect, it } from 'vitest';

import { InMemoryB3HolidayRepository } from '../../../../../../test/fakes/in-memory-b3-holiday.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { AddB3HolidayUseCase } from '../../use-cases/add-b3-holiday/add-b3-holiday.use-case.js';
import { ListB3HolidaysHandler } from './list-b3-holidays.handler.js';

describe('RF-CFG-02 ListB3HolidaysHandler', () => {
  let holidays: InMemoryB3HolidayRepository;
  let handler: ListB3HolidaysHandler;

  beforeEach(async () => {
    holidays = new InMemoryB3HolidayRepository();
    handler = new ListB3HolidaysHandler(holidays);
    const add = new AddB3HolidayUseCase(holidays, new InlineUnitOfWork());
    await add.execute({ date: '2027-01-01', description: 'Confraternização Universal' });
    await add.execute({ date: '2026-12-31', description: 'Último dia do ano (sem pregão)' });
    await add.execute({ date: '2026-01-01', description: 'Confraternização Universal' });
    await add.execute({ date: '2026-11-20', description: 'Dia da Consciência Negra' });
  });

  it('HOL-02 lists only the holidays of the year, in date order', async () => {
    const listed = await handler.execute({ year: 2026 });

    expect(listed).toEqual([
      { date: '2026-01-01', description: 'Confraternização Universal' },
      { date: '2026-11-20', description: 'Dia da Consciência Negra' },
      { date: '2026-12-31', description: 'Último dia do ano (sem pregão)' },
    ]);
  });

  it('lists nothing for a year without holidays', async () => {
    expect(await handler.execute({ year: 2028 })).toEqual([]);
  });
});
