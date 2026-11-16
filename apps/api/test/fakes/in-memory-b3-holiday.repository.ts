import type { LocalDate } from '@mf/shared-kernel';

import type { B3Holiday } from '../../src/modules/market-data/domain/model/b3-holiday.entity.js';
import type { B3HolidayRepository } from '../../src/modules/market-data/domain/repositories/b3-holiday.repository.js';

export class InMemoryB3HolidayRepository implements B3HolidayRepository {
  readonly holidays = new Map<string, B3Holiday>();

  findByDate(date: LocalDate): Promise<B3Holiday | undefined> {
    return Promise.resolve(this.holidays.get(date.toString()));
  }

  findBetween(from: LocalDate, to: LocalDate): Promise<readonly B3Holiday[]> {
    const found = [...this.holidays.values()]
      .filter((holiday) => !holiday.date.isBefore(from) && !holiday.date.isAfter(to))
      .sort((left, right) => left.date.compareTo(right.date));
    return Promise.resolve(found);
  }

  save(holiday: B3Holiday): Promise<void> {
    this.holidays.set(holiday.id, holiday);
    return Promise.resolve();
  }

  delete(date: LocalDate): Promise<void> {
    this.holidays.delete(date.toString());
    return Promise.resolve();
  }
}
