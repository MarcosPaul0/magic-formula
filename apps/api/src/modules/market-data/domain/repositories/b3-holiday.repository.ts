import type { LocalDate } from '@mf/shared-kernel';

import type { B3Holiday } from '../model/b3-holiday.entity.js';

export interface B3HolidayRepository {
  findByDate(date: LocalDate): Promise<B3Holiday | undefined>;
  /** Feriados de `from` a `to`, inclusive, em ordem de data. */
  findBetween(from: LocalDate, to: LocalDate): Promise<readonly B3Holiday[]>;
  save(holiday: B3Holiday): Promise<void>;
  delete(date: LocalDate): Promise<void>;
}
