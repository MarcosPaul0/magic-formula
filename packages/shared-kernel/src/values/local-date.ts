import { ValueObject } from '../domain/value-object.js';
import { err, ok, type Result } from '../result/result.js';
import { InvalidLocalDateError } from './invalid-local-date.error.js';

const MS_PER_DAY = 86_400_000;
const MONTHS_PER_YEAR = 12;
const MIN_YEAR = 1;
const MAX_YEAR = 9999;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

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
    const date = new Date((this.epochDay + days) * MS_PER_DAY);
    return new LocalDate({
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
    });
  }

  /** [Adaptação B3] Fim de mês inexistente vira o último dia do mês destino (aniversário do lote). */
  plusMonths(months: number): LocalDate {
    const monthIndex = this.props.year * MONTHS_PER_YEAR + this.props.month - 1 + months;
    const year = Math.floor(monthIndex / MONTHS_PER_YEAR);
    const month = monthIndex - year * MONTHS_PER_YEAR + 1;
    const day = Math.min(this.props.day, daysInMonth(year, month));
    return new LocalDate({ year, month, day });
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

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}
