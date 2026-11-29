import { describe, expect, it } from 'vitest';

import { LocalDate } from './local-date.js';

function date(iso: string): LocalDate {
  const result = LocalDate.parse(iso);
  if (!result.ok) throw new Error(`invalid test fixture: ${iso}`);
  return result.value;
}

describe('KERN-13 LocalDate parse and format', () => {
  it('parses 2026-10-28 and formats it back', () => {
    const result = LocalDate.parse('2026-10-28');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.toString()).toBe('2026-10-28');
  });

  it('builds the same date from year, month and day', () => {
    const result = LocalDate.of(2026, 10, 28);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.equals(date('2026-10-28'))).toBe(true);
  });

  it('pads years before 1000 to four digits', () => {
    const result = LocalDate.of(999, 1, 5);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.toString()).toBe('0999-01-05');
  });

  it('accepts a leap day', () => {
    expect(date('2028-02-29').toString()).toBe('2028-02-29');
  });
});

describe('KERN-14 LocalDate impossible dates', () => {
  it.each(['2026-02-30', '2026-13-01', '28/10/2026', '2026-00-10', '2026-10-00', '2027-02-29', ''])(
    'returns LOCAL_DATE_INVALID when parsing %j',
    (input) => {
      const result = LocalDate.parse(input);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('LOCAL_DATE_INVALID');
      expect(result.error.message).toContain('AAAA-MM-DD');
    },
  );

  it.each([
    [2026, 2, 30],
    [2026, 13, 1],
    [2026, 10, 1.5],
    [0, 1, 1],
    [10000, 1, 1],
  ])('returns LOCAL_DATE_INVALID for of(%i, %i, %s)', (year, month, day) => {
    const result = LocalDate.of(year, month, day);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('LOCAL_DATE_INVALID');
  });
});

describe('KERN-15 LocalDate plusMonths clamps to the end of the month', () => {
  it.each([
    ['2026-01-31', 1, '2026-02-28'],
    ['2028-02-29', 12, '2029-02-28'],
    ['2028-01-31', 1, '2028-02-29'],
    ['2026-03-31', -1, '2026-02-28'],
    ['2026-05-31', 1, '2026-06-30'],
  ])('%s plus %i months is %s', (start, months, expected) => {
    const result = date(start).plusMonths(months);

    expect(result.toString()).toBe(expected);
  });

  it('keeps the day when it exists and rolls the year over', () => {
    expect(date('2026-11-15').plusMonths(3).toString()).toBe('2027-02-15');
    expect(date('2026-01-15').plusMonths(-1).toString()).toBe('2025-12-15');
  });
});

describe('KERN-16 LocalDate arithmetic and comparison independent of the host time zone', () => {
  it('adds and subtracts days across month, year and leap boundaries', () => {
    expect(date('2026-12-31').plusDays(1).toString()).toBe('2027-01-01');
    expect(date('2027-01-01').plusDays(-1).toString()).toBe('2026-12-31');
    expect(date('2028-02-28').plusDays(1).toString()).toBe('2028-02-29');
  });

  it('adds days across a former Brazilian daylight saving start', () => {
    expect(date('2018-11-03').plusDays(1).toString()).toBe('2018-11-04');
    expect(date('2018-11-04').plusDays(1).toString()).toBe('2018-11-05');
  });

  it('counts the days until another date', () => {
    expect(date('2026-10-28').daysUntil(date('2027-10-28'))).toBe(365);
    expect(date('2028-02-01').daysUntil(date('2028-03-01'))).toBe(29);
    expect(date('2026-10-28').daysUntil(date('2026-10-21'))).toBe(-7);
  });

  it('compares dates', () => {
    const earlier = date('2026-10-27');
    const later = date('2026-10-28');

    expect(earlier.isBefore(later)).toBe(true);
    expect(later.isBefore(earlier)).toBe(false);
    expect(later.isAfter(earlier)).toBe(true);
    expect(earlier.isAfter(later)).toBe(false);
    expect(earlier.compareTo(later)).toBe(-1);
    expect(later.compareTo(earlier)).toBe(1);
    expect(later.compareTo(date('2026-10-28'))).toBe(0);
  });

  it('equals another instance of the same day', () => {
    expect(date('2026-10-28').equals(date('2026-10-28'))).toBe(true);
    expect(date('2026-10-28').equals(date('2026-10-29'))).toBe(false);
  });
});

describe('KERN-14 LocalDate arithmetic never builds an impossible date', () => {
  it.each([0.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'throws RangeError on plusDays(%s), a programming error',
    (days) => {
      expect(() => date('2026-10-28').plusDays(days)).toThrow(RangeError);
    },
  );

  it.each([0.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'throws RangeError on plusMonths(%s), a programming error',
    (months) => {
      expect(() => date('2026-10-28').plusMonths(months)).toThrow(RangeError);
    },
  );

  it.each([
    ['9999-12-31', 1],
    ['0001-01-01', -1],
    ['2026-10-28', Number.MAX_SAFE_INTEGER],
  ])('throws RangeError when %s plus %i days leaves years 1–9999', (start, days) => {
    expect(() => date(start).plusDays(days)).toThrow(RangeError);
  });

  it.each([
    ['9999-12-01', 1],
    ['0001-01-31', -1],
  ])('throws RangeError when %s plus %i months leaves years 1–9999', (start, months) => {
    expect(() => date(start).plusMonths(months)).toThrow(RangeError);
  });

  it('reaches the first and last representable days', () => {
    expect(date('9999-12-30').plusDays(1).toString()).toBe('9999-12-31');
    expect(date('0001-01-02').plusDays(-1).toString()).toBe('0001-01-01');
    expect(date('9999-11-30').plusMonths(1).toString()).toBe('9999-12-30');
    expect(date('0001-02-28').plusMonths(-1).toString()).toBe('0001-01-28');
  });
});

describe('LocalDate calendar helpers', () => {
  it.each([
    ['2026-10-26', 1],
    ['2026-10-27', 2],
    ['2026-10-30', 5],
    ['2026-10-31', 6],
    ['2026-11-01', 7],
    ['1970-01-01', 4],
    ['1969-12-28', 7],
    ['1969-12-29', 1],
  ])('%s has ISO day of week %i', (iso, dayOfWeek) => {
    expect(date(iso).dayOfWeek()).toBe(dayOfWeek);
  });

  it('counts Monday to Friday as weekdays', () => {
    expect(date('2026-10-26').isWeekday()).toBe(true);
    expect(date('2026-10-30').isWeekday()).toBe(true);
    expect(date('2026-10-31').isWeekday()).toBe(false);
    expect(date('2026-11-01').isWeekday()).toBe(false);
  });

  it('exposes the year', () => {
    expect(date('2026-10-30').year).toBe(2026);
  });
});
