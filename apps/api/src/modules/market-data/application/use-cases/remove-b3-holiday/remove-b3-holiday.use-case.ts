import { err, LocalDate, ok, type Result, type UnitOfWork } from '@mf/shared-kernel';

import { HolidayNotFoundError } from '../../../domain/errors/holiday-not-found.error.js';
import type { B3HolidayRepository } from '../../../domain/repositories/b3-holiday.repository.js';
import type { RemoveB3HolidayCommand } from './remove-b3-holiday.command.js';

/** HOL-03. */
export class RemoveB3HolidayUseCase {
  constructor(
    private readonly holidays: B3HolidayRepository,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async execute(command: RemoveB3HolidayCommand): Promise<Result<void>> {
    const date = LocalDate.parse(command.date);
    if (!date.ok) return date;
    return this.unitOfWork.run(async () => {
      if (!(await this.holidays.findByDate(date.value))) {
        return err(new HolidayNotFoundError(date.value));
      }
      await this.holidays.delete(date.value);
      return ok(undefined);
    });
  }
}
