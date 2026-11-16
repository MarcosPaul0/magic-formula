import { LocalDate } from '@mf/shared-kernel';

import type { B3HolidayRepository } from '../../../domain/repositories/b3-holiday.repository.js';
import type { B3HolidaysBetweenReadModel } from '../../read-models/b3-holidays-between.read-model.js';
import type { GetB3HolidaysBetweenQuery } from './get-b3-holidays-between.query.js';

const DECEMBER = 12;
const LAST_DAY_OF_DECEMBER = 31;

/** Dias úteis para `portfolio` e `review-calendar` (ADR-0002). */
export class GetB3HolidaysBetweenHandler {
  constructor(private readonly holidays: B3HolidayRepository) {}

  async execute({ from, to }: GetB3HolidaysBetweenQuery): Promise<B3HolidaysBetweenReadModel> {
    // O ano inteiro: um ano só em parte no intervalo conta como cadastrado por qualquer feriado dele.
    const yearStart = LocalDate.of(from.year, 1, 1);
    const yearEnd = LocalDate.of(to.year, DECEMBER, LAST_DAY_OF_DECEMBER);
    if (!yearStart.ok) throw yearStart.error;
    if (!yearEnd.ok) throw yearEnd.error;
    const holidays = await this.holidays.findBetween(yearStart.value, yearEnd.value);
    const dates = holidays
      .filter((holiday) => !holiday.date.isBefore(from) && !holiday.date.isAfter(to))
      .map((holiday) => holiday.date.toString());
    const years = new Set(holidays.map((holiday) => holiday.date.year));
    return { dates, yearsWithHolidays: [...years] };
  }
}
