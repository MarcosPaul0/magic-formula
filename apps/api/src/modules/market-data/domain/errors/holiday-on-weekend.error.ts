import { DomainError, type LocalDate } from '@mf/shared-kernel';

/** HOL-05. */
export class HolidayOnWeekendError extends DomainError {
  constructor(date: LocalDate) {
    const brazilianDate = date.toString().split('-').reverse().join('/');
    super(
      'MARKET_DATA_HOLIDAY_ON_WEEKEND',
      `${brazilianDate} é fim de semana; não precisa ser cadastrado`,
      { date: date.toString() },
    );
  }
}
