import { BusinessDayCalendar } from '../../src/modules/portfolio/domain/value-objects/business-day-calendar.vo.js';
import { localDate } from './dates.js';

/** Feriados da B3 de 2026 e 2027 das Assumptions da spec da E4a (HOL-01). */
export const B3_HOLIDAYS_2026_2027: readonly string[] = [
  '2026-01-01',
  '2026-02-16',
  '2026-02-17',
  '2026-04-03',
  '2026-04-21',
  '2026-05-01',
  '2026-06-04',
  '2026-09-07',
  '2026-10-12',
  '2026-11-02',
  '2026-11-20',
  '2026-12-24',
  '2026-12-25',
  '2026-12-31',
  '2027-01-01',
  '2027-02-08',
  '2027-02-09',
  '2027-03-26',
  '2027-04-21',
  '2027-05-27',
  '2027-09-07',
  '2027-10-12',
  '2027-11-02',
  '2027-11-15',
  '2027-12-24',
  '2027-12-31',
];

/** Calendário com os feriados dados; os anos cobertos saem das próprias datas. */
export function aBusinessDayCalendar(
  holidays: readonly string[] = B3_HOLIDAYS_2026_2027,
): BusinessDayCalendar {
  const dates = holidays.map(localDate);
  return BusinessDayCalendar.of(dates, [...new Set(dates.map((date) => date.year))]);
}
