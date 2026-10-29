import { describe, expect, it } from 'vitest';

import { type Clock, LocalDate } from '@mf/shared-kernel';

import { FixedClock } from './fixed-clock.js';

function dateOf(iso: string): LocalDate {
  const parsed = LocalDate.parse(iso);
  if (!parsed.ok) throw parsed.error;
  return parsed.value;
}

describe('KERN-17 FixedClock', () => {
  it('implements Clock returning the fixed business date from today()', () => {
    const clock: Clock = new FixedClock(dateOf('2026-10-28'));

    const today = clock.today();

    expect(today.toString()).toBe('2026-10-28');
  });

  it('returns the fixed instant from now() on every call', () => {
    const instant = new Date('2026-10-29T01:30:00.000Z');
    const clock: Clock = new FixedClock(dateOf('2026-10-28'), instant);

    const first = clock.now();
    const second = clock.now();

    expect(first.toISOString()).toBe('2026-10-29T01:30:00.000Z');
    expect(second.toISOString()).toBe('2026-10-29T01:30:00.000Z');
  });

  it('defaults now() to noon UTC of the fixed business date', () => {
    const clock: Clock = new FixedClock(dateOf('2026-10-28'));

    const now = clock.now();

    expect(now.toISOString()).toBe('2026-10-28T12:00:00.000Z');
  });

  it('does not let callers change its instant by mutating the returned Date', () => {
    const clock: Clock = new FixedClock(dateOf('2026-10-28'));

    clock.now().setUTCFullYear(1999);

    expect(clock.now().toISOString()).toBe('2026-10-28T12:00:00.000Z');
  });
});
