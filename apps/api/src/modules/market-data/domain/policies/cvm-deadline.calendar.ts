import { LocalDate } from '@mf/shared-kernel';

/** 02 §1, Resolução CVM 80/2022: DFP, ITR 1T, ITR 2T e ITR 3T, em ordem no ano. */
const DEADLINES_IN_YEAR: readonly (readonly [month: number, day: number])[] = [
  [3, 31],
  [5, 15],
  [8, 14],
  [11, 14],
];

/** SCH-02: reforço diário nos 15 dias depois de cada prazo. */
const REFRESH_WINDOW_DAYS = 15;

function deadlinesOf(year: number): readonly LocalDate[] {
  return DEADLINES_IN_YEAR.map(([month, day]) => {
    const deadline = LocalDate.of(year, month, day);
    if (!deadline.ok) throw deadline.error;
    return deadline.value;
  });
}

export const CvmDeadlineCalendar = {
  /** REG-04: o prazo só "passou" no dia seguinte a ele. */
  latestPassedDeadline(today: LocalDate): LocalDate {
    const candidates = [...deadlinesOf(today.year - 1), ...deadlinesOf(today.year)];
    const passed = candidates.filter((deadline) => deadline.isBefore(today));
    const latest = passed.at(-1);
    if (!latest) throw new RangeError(`Sem prazo CVM antes de ${today.toString()}`);
    return latest;
  },

  isWithinRefreshWindow(date: LocalDate): boolean {
    return deadlinesOf(date.year).some((deadline) => {
      const daysAfter = deadline.daysUntil(date);
      return daysAfter >= 1 && daysAfter <= REFRESH_WINDOW_DAYS;
    });
  },
};
