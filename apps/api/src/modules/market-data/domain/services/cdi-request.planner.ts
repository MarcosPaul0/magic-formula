import type { LocalDate } from '@mf/shared-kernel';

/** 02 §4: limite prático da API do SGS por chamada de série diária. */
const MAX_WINDOW_MONTHS = 120;

export interface CdiRequestWindow {
  readonly start: LocalDate;
  readonly end: LocalDate;
}

/**
 * BEN-01: janelas contíguas, sem sobrepor dias, com até 10 anos cada. O SGS recusa início igual ao
 * fim (HTTP 400), então um dia sozinho fica para a próxima execução, que parte do último ponto.
 */
export const CdiRequestPlanner = {
  windows(from: LocalDate, to: LocalDate): readonly CdiRequestWindow[] {
    const windows: CdiRequestWindow[] = [];
    let start = from;
    while (to.isAfter(start)) {
      const lastAllowedDay = start.plusMonths(MAX_WINDOW_MONTHS).plusDays(-1);
      const end = lastAllowedDay.isAfter(to) ? to : lastAllowedDay;
      windows.push({ start, end });
      start = end.plusDays(1);
    }
    return windows;
  },
};
