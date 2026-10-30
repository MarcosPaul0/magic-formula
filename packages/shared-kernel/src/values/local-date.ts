import { ValueObject } from '../domain/value-object.js';
import { err, ok, type Result } from '../result/result.js';
import { InvalidLocalDateError } from './invalid-local-date.error.js';

const MS_PER_DAY = 86_400_000;
const MONTHS_PER_YEAR = 12;
const MIN_YEAR = 1;
const MAX_YEAR = 9999;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAYS_PER_WEEK = 7;
/** 1970-01-01, dia-época zero, foi uma quinta-feira. */
const EPOCH_DAY_OF_WEEK_OFFSET = 3;
const SATURDAY = 6;

export type LocalDateComparison = -1 | 0 | 1;

interface LocalDateProps {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** Data de negócio sem hora nem fuso; a aritmética usa o dia-época em UTC. */
export class LocalDate extends ValueObject<LocalDateProps> {
  private readonly epochDay: number;

  private constructor(props: LocalDateProps) {
    super(props);
    this.epochDay = toEpochDay(props.year, props.month, props.day);
  }

  static of(year: number, month: number, day: number): Result<LocalDate, InvalidLocalDateError> {
    if (!isValidDate(year, month, day)) {
      return err(new InvalidLocalDateError(`${String(year)}-${String(month)}-${String(day)}`));
    }
    return ok(new LocalDate({ year, month, day }));
  }

  static parse(iso: string): Result<LocalDate, InvalidLocalDateError> {
    const match = ISO_DATE_PATTERN.exec(iso);
    if (!match) return err(new InvalidLocalDateError(iso));
    const [, year, month, day] = match;
    const parsed = LocalDate.of(Number(year), Number(month), Number(day));
    return parsed.ok ? parsed : err(new InvalidLocalDateError(iso));
  }

  plusDays(days: number): LocalDate {
    requireInteger('plusDays', days);
    const date = new Date((this.epochDay + days) * MS_PER_DAY);
    return LocalDate.fromArithmetic({
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
    });
  }

  /** [Adaptação B3] Fim de mês inexistente vira o último dia do mês destino (aniversário do lote). */
  plusMonths(months: number): LocalDate {
    requireInteger('plusMonths', months);
    const monthIndex = this.props.year * MONTHS_PER_YEAR + this.props.month - 1 + months;
    const year = Math.floor(monthIndex / MONTHS_PER_YEAR);
    const month = monthIndex - year * MONTHS_PER_YEAR + 1;
    const day = Math.min(this.props.day, daysInMonth(year, month));
    return LocalDate.fromArithmetic({ year, month, day });
  }

  /** Resultado fora dos anos 1–9999 é bug do chamador: `of`/`parse` jamais o aceitariam. */
  private static fromArithmetic(props: LocalDateProps): LocalDate {
    const { year, month, day } = props;
    if (!isValidDate(year, month, day)) {
      throw new RangeError(
        `LocalDate fora dos anos ${String(MIN_YEAR)}–${String(MAX_YEAR)}: ${String(year)}-${String(month)}-${String(day)}`,
      );
    }
    return new LocalDate(props);
  }

  daysUntil(other: LocalDate): number {
    return other.epochDay - this.epochDay;
  }

  compareTo(other: LocalDate): LocalDateComparison {
    if (this.isBefore(other)) return -1;
    return this.isAfter(other) ? 1 : 0;
  }

  isBefore(other: LocalDate): boolean {
    return this.epochDay < other.epochDay;
  }

  isAfter(other: LocalDate): boolean {
    return this.epochDay > other.epochDay;
  }

  get year(): number {
    return this.props.year;
  }

  /** ISO 8601: 1 = segunda-feira, 7 = domingo. */
  dayOfWeek(): number {
    const daysSinceMonday = this.epochDay + EPOCH_DAY_OF_WEEK_OFFSET;
    return (((daysSinceMonday % DAYS_PER_WEEK) + DAYS_PER_WEEK) % DAYS_PER_WEEK) + 1;
  }

  isWeekday(): boolean {
    return this.dayOfWeek() < SATURDAY;
  }

  override toString(): string {
    const { year, month, day } = this.props;
    return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
  }
}

function toEpochDay(year: number, month: number, day: number): number {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return Math.round(date.getTime() / MS_PER_DAY);
}

function daysInMonth(year: number, month: number): number {
  return toEpochDay(year, month + 1, 1) - toEpochDay(year, month, 1);
}

function isValidDate(year: number, month: number, day: number): boolean {
  if (![year, month, day].every(Number.isInteger)) return false;
  if (year < MIN_YEAR || year > MAX_YEAR) return false;
  if (month < 1 || month > MONTHS_PER_YEAR) return false;
  return day >= 1 && day <= daysInMonth(year, month);
}

function requireInteger(operation: string, amount: number): void {
  if (!Number.isInteger(amount)) {
    throw new RangeError(`LocalDate.${operation} espera um inteiro, recebeu ${String(amount)}`);
  }
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}
