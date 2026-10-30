import { describe, expect, it } from 'vitest';

import { LocalDate } from '../values/local-date.js';
import type { Clock } from './clock.js';

class FixedClock implements Clock {
  constructor(
    private readonly instant: Date,
    private readonly businessDate: LocalDate,
  ) {}

  today(): LocalDate {
    return this.businessDate;
  }

  now(): Date {
    return new Date(this.instant.getTime());
  }
}

function date(iso: string): LocalDate {
  const result = LocalDate.parse(iso);
  if (!result.ok) throw new Error(`invalid test fixture: ${iso}`);
  return result.value;
}

describe('KERN-17 Clock', () => {
  it('returns the business date as a LocalDate from today()', () => {
    const clock: Clock = new FixedClock(new Date('2026-10-29T01:30:00Z'), date('2026-10-28'));

    const today = clock.today();

    expect(today).toBeInstanceOf(LocalDate);
    expect(today.toString()).toBe('2026-10-28');
  });

  it('returns the technical instant as a Date from now()', () => {
    const clock: Clock = new FixedClock(new Date('2026-10-29T01:30:00Z'), date('2026-10-28'));

    const now = clock.now();

    expect(now).toBeInstanceOf(Date);
    expect(now.toISOString()).toBe('2026-10-29T01:30:00.000Z');
  });
});
