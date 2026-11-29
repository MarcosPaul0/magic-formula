import type { LocalDate } from '@mf/shared-kernel';

import type { BusinessDayCalendar } from '../../domain/value-objects/business-day-calendar.vo.js';

/** RF-CFG-02, AD-014: feriados da B3 cadastrados no `market-data`, traduzidos pelo ACL. */
export interface HolidayCalendarProvider {
  /** Feriados entre as datas (inclusive) e os anos que têm algum cadastrado (HOL-07). */
  calendarBetween(from: LocalDate, to: LocalDate): Promise<BusinessDayCalendar>;
}
