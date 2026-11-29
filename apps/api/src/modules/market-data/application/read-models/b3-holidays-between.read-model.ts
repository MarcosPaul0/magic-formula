export interface B3HolidaysBetweenReadModel {
  /** Feriados de `from` a `to`, inclusive, em `AAAA-MM-DD` e em ordem. */
  readonly dates: readonly string[];
  /** Anos de `from.year` a `to.year` com algum feriado cadastrado no ano inteiro (HOL-07). */
  readonly yearsWithHolidays: readonly number[];
}
