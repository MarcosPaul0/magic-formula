import { DomainError, type LocalDate } from '@mf/shared-kernel';

/** HOL-04: o sufixo `_CONFLICT` vira HTTP 409 em `result-to-http.ts`. */
export class HolidayAlreadyExistsError extends DomainError {
  constructor(date: LocalDate) {
    const brazilianDate = date.toString().split('-').reverse().join('/');
    super('MARKET_DATA_HOLIDAY_CONFLICT', `${brazilianDate} já é feriado`, {
      date: date.toString(),
    });
  }
}
