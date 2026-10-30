import type { LocalDate } from '@mf/shared-kernel';

/** [Adaptação B3] Dias de segunda a sexta depois de `after`, até `until`; feriados só na E4. */
export function weekdaysBetween(after: LocalDate, until: LocalDate): readonly LocalDate[] {
  const weekdays: LocalDate[] = [];
  for (let day = after.plusDays(1); !day.isAfter(until); day = day.plusDays(1)) {
    if (day.isWeekday()) weekdays.push(day);
  }
  return weekdays;
}
