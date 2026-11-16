import { err, LocalDate, ok, type Result, type UnitOfWork } from '@mf/shared-kernel';

import { HolidayAlreadyExistsError } from '../../../domain/errors/holiday-already-exists.error.js';
import { B3Holiday } from '../../../domain/model/b3-holiday.entity.js';
import type { B3HolidayRepository } from '../../../domain/repositories/b3-holiday.repository.js';
import type { B3HolidayReadModel } from '../../read-models/b3-holiday.read-model.js';
import type { AddB3HolidayCommand } from './add-b3-holiday.command.js';

/** HOL-02, HOL-04, HOL-05. */
export class AddB3HolidayUseCase {
  constructor(
    private readonly holidays: B3HolidayRepository,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async execute(command: AddB3HolidayCommand): Promise<Result<B3HolidayReadModel>> {
    const date = LocalDate.parse(command.date);
    if (!date.ok) return date;
    const holiday = B3Holiday.create({ date: date.value, description: command.description });
    if (!holiday.ok) return holiday;
    return this.unitOfWork.run(async () => {
      if (await this.holidays.findByDate(date.value)) {
        return err(new HolidayAlreadyExistsError(date.value));
      }
      await this.holidays.save(holiday.value);
      return ok({ date: holiday.value.date.toString(), description: holiday.value.description });
    });
  }
}
