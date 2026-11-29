import { LocalDate } from '@mf/shared-kernel';

import type { B3HolidayRepository } from '../../../domain/repositories/b3-holiday.repository.js';
import type { B3HolidayReadModel } from '../../read-models/b3-holiday.read-model.js';
import type { ListB3HolidaysQuery } from './list-b3-holidays.query.js';

const DECEMBER = 12;
const LAST_DAY_OF_DECEMBER = 31;

/** HOL-02: feriados do ano, em ordem de data. */
export class ListB3HolidaysHandler {
  constructor(private readonly holidays: B3HolidayRepository) {}

  async execute({ year }: ListB3HolidaysQuery): Promise<readonly B3HolidayReadModel[]> {
    const from = LocalDate.of(year, 1, 1);
    const to = LocalDate.of(year, DECEMBER, LAST_DAY_OF_DECEMBER);
    if (!from.ok || !to.ok) return [];
    const holidays = await this.holidays.findBetween(from.value, to.value);
    return holidays.map((holiday) => ({
      date: holiday.date.toString(),
      description: holiday.description,
    }));
  }
}
