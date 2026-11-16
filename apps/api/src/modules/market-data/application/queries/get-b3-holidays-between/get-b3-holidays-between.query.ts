import type { LocalDate } from '@mf/shared-kernel';

export interface GetB3HolidaysBetweenQuery {
  readonly from: LocalDate;
  readonly to: LocalDate;
}
