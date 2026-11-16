import { DomainError, type LocalDate } from '@mf/shared-kernel';

/** HOL-03. */
export class HolidayNotFoundError extends DomainError {
  constructor(date: LocalDate) {
    const brazilianDate = date.toString().split('-').reverse().join('/');
    super('MARKET_DATA_HOLIDAY_NOT_FOUND', `${brazilianDate} não está cadastrado como feriado`, {
      date: date.toString(),
    });
  }
}
