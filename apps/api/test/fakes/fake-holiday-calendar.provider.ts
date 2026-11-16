import type { LocalDate } from '@mf/shared-kernel';

import type { HolidayCalendarProvider } from '../../src/modules/portfolio/application/ports/holiday-calendar-provider.port.js';
import { BusinessDayCalendar } from '../../src/modules/portfolio/domain/value-objects/business-day-calendar.vo.js';
import { B3_HOLIDAYS_2026_2027 } from '../builders/business-day-calendar.builder.js';
import { localDate } from '../builders/dates.js';

/** Feriados editáveis (HOL-02, HOL-03); responde só os que caem na janela pedida. */
export class FakeHolidayCalendarProvider implements HolidayCalendarProvider {
  private holidays: readonly string[];

  constructor(holidays: readonly string[] = B3_HOLIDAYS_2026_2027) {
    this.holidays = [...holidays];
  }

  add(date: string): void {
    this.holidays = [...this.holidays, date];
  }

  remove(date: string): void {
    this.holidays = this.holidays.filter((holiday) => holiday !== date);
  }

  calendarBetween(from: LocalDate, to: LocalDate): Promise<BusinessDayCalendar> {
    const inWindow = this.holidays
      .map(localDate)
      .filter((date) => !date.isBefore(from) && !date.isAfter(to));
    return Promise.resolve(
      BusinessDayCalendar.of(inWindow, [...new Set(inWindow.map((date) => date.year))]),
    );
  }
}
