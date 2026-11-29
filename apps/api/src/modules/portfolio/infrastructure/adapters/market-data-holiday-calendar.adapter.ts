import { LocalDate } from '@mf/shared-kernel';

import type { MarketDataFacade } from '../../../market-data/index.js';
import type { HolidayCalendarProvider } from '../../application/ports/holiday-calendar-provider.port.js';
import { BusinessDayCalendar } from '../../domain/value-objects/business-day-calendar.vo.js';

type HolidaysFacade = Pick<MarketDataFacade, 'holidaysBetween'>;

/** Data inválida vinda do `market-data` é dado corrompido, e não erro esperado. */
function toDate(value: string): LocalDate {
  const date = LocalDate.parse(value);
  if (!date.ok) throw date.error;
  return date.value;
}

/** ACL: os feriados da B3 do `market-data` como calendário de dias úteis (AD-014). */
export class MarketDataHolidayCalendarAdapter implements HolidayCalendarProvider {
  constructor(private readonly marketData: HolidaysFacade) {}

  async calendarBetween(from: LocalDate, to: LocalDate): Promise<BusinessDayCalendar> {
    const holidays = await this.marketData.holidaysBetween(from.toString(), to.toString());
    return BusinessDayCalendar.of(holidays.dates.map(toDate), holidays.yearsWithHolidays);
  }
}
