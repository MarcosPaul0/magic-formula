import type { Clock, LocalDate } from '@mf/shared-kernel';

/** testing.md: relógio determinístico para testes de aplicação. */
export class FixedClock implements Clock {
  private readonly instantMillis: number;

  constructor(
    private readonly businessDate: LocalDate,
    instant: Date = new Date(`${businessDate.toString()}T12:00:00.000Z`),
  ) {
    this.instantMillis = instant.getTime();
  }

  today(): LocalDate {
    return this.businessDate;
  }

  now(): Date {
    return new Date(this.instantMillis);
  }
}
