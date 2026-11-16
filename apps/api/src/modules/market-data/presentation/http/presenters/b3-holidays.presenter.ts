import type { B3HolidayDto } from '@mf/contracts';

import type { B3HolidayReadModel } from '../../../application/read-models/b3-holiday.read-model.js';

export function toB3HolidayDto(holiday: B3HolidayReadModel): B3HolidayDto {
  return { date: holiday.date, description: holiday.description };
}
