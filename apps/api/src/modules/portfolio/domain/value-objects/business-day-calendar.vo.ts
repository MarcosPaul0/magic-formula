import type { LocalDate } from '@mf/shared-kernel';
import { ValueObject } from '@mf/shared-kernel';

/** Arrays ordenados: `ValueObject.equals` compara arrays, não `Set`. */
interface BusinessDayCalendarProps {
  readonly holidays: readonly string[];
  readonly yearsWithHolidays: readonly number[];
}

/** RF-CFG-02: dias de pregão da B3 (fora fins de semana e feriados cadastrados). */
export class BusinessDayCalendar extends ValueObject<BusinessDayCalendarProps> {
  private readonly holidaySet: ReadonlySet<string>;

  private constructor(props: BusinessDayCalendarProps) {
    super(props);
    this.holidaySet = new Set(props.holidays);
  }

  static of(
    holidays: readonly LocalDate[],
    yearsWithHolidays: readonly number[],
  ): BusinessDayCalendar {
    return new BusinessDayCalendar({
      holidays: [...new Set(holidays.map((holiday) => holiday.toString()))].sort(),
      yearsWithHolidays: [...new Set(yearsWithHolidays)].sort((left, right) => left - right),
    });
  }

  /** SCH-09: a própria data quando é dia útil; senão o próximo dia útil. */
  nextBusinessDayOnOrAfter(date: LocalDate): LocalDate {
    let candidate = date;
    while (!this.isBusinessDay(candidate)) candidate = candidate.plusDays(1);
    return candidate;
  }

  isBusinessDay(date: LocalDate): boolean {
    return date.isWeekday() && !this.holidaySet.has(date.toString());
  }

  /** HOL-07: ano sem nenhum feriado cadastrado só pula fins de semana. */
  isYearCovered(year: number): boolean {
    return this.props.yearsWithHolidays.includes(year);
  }
}
