import { Entity, err, type LocalDate, ok, type Result } from '@mf/shared-kernel';

import { HolidayOnWeekendError } from '../errors/holiday-on-weekend.error.js';

export interface B3HolidayProps {
  readonly date: LocalDate;
  readonly description: string;
}

/** RF-CFG-02 (ADR-0002): dia útil sem pregão na B3; a data é a identidade. */
export class B3Holiday extends Entity<string> {
  private constructor(private readonly props: B3HolidayProps) {
    super(props.date.toString());
  }

  /** HOL-05: fim de semana já não tem pregão e não é cadastrado. */
  static create(props: B3HolidayProps): Result<B3Holiday, HolidayOnWeekendError> {
    if (!props.date.isWeekday()) return err(new HolidayOnWeekendError(props.date));
    return ok(new B3Holiday(props));
  }

  static restore(props: B3HolidayProps): B3Holiday {
    return new B3Holiday(props);
  }

  get date(): LocalDate {
    return this.props.date;
  }

  get description(): string {
    return this.props.description;
  }
}
