import type { LocalDate } from '@mf/shared-kernel';

import type { BusinessDayCalendar } from '../../domain/value-objects/business-day-calendar.vo.js';
import type { PlanSettings } from '../../domain/value-objects/plan-settings.vo.js';
import type { HolidayCalendarProvider } from '../ports/holiday-calendar-provider.port.js';

/** Lotes vão até o mês 10 e a venda prevista é a compra + 12 meses (livro p. 104). */
const CALENDAR_WINDOW_MONTHS = 24;

/** Feriados do início do plano até 24 meses depois do início ou de hoje, o que vier depois. */
export function loadPlanCalendar(
  holidays: HolidayCalendarProvider,
  settings: PlanSettings,
  today: LocalDate,
): Promise<BusinessDayCalendar> {
  const { startDate } = settings;
  const windowStart = today.isAfter(startDate) ? today : startDate;
  return holidays.calendarBetween(startDate, windowStart.plusMonths(CALENDAR_WINDOW_MONTHS));
}
