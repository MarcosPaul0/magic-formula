import type { LocalDate } from '@mf/shared-kernel';

/** 02 §4: limite prático da API do SGS por chamada de série diária. */
const MAX_WINDOW_MONTHS = 120;

export interface CdiRequestWindow {
  readonly start: LocalDate;
  readonly end: LocalDate;
}

/** BEN-01: janelas contíguas, sem sobrepor dias, com até 10 anos cada. */
export const CdiRequestPlanner = {
  windows(from: LocalDate, to: LocalDate): readonly CdiRequestWindow[] {
    const windows: CdiRequestWindow[] = [];
    let start = from;
    while (!start.isAfter(to)) {
      const lastAllowedDay = start.plusMonths(MAX_WINDOW_MONTHS).plusDays(-1);
      const end = lastAllowedDay.isAfter(to) ? to : lastAllowedDay;
      windows.push({ start, end });
      start = end.plusDays(1);
    }
    return windows;
  },
};
