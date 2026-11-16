import { LocalDate } from '@mf/shared-kernel';

import { B3Holiday } from '../../domain/model/b3-holiday.entity.js';

export interface B3HolidayRow {
  readonly date: string;
  readonly description: string;
}

export function toB3Holiday(row: B3HolidayRow): B3Holiday {
  const date = LocalDate.parse(row.date);
  if (!date.ok) throw date.error;
  return B3Holiday.restore({ date: date.value, description: row.description });
}

export function toB3HolidayRow(holiday: B3Holiday): B3HolidayRow {
  return { date: holiday.date.toString(), description: holiday.description };
}
