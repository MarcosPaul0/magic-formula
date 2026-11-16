import { describe, expect, it } from 'vitest';

import { aBusinessDayCalendar } from '../../../../../test/builders/business-day-calendar.builder.js';
import { localDate } from '../../../../../test/builders/dates.js';

describe('RF-CFG-02 BusinessDayCalendar', () => {
  it('SCH-09 keeps a weekday that is not a holiday', () => {
    const calendar = aBusinessDayCalendar();

    const next = calendar.nextBusinessDayOnOrAfter(localDate('2027-03-04'));

    expect(next.toString()).toBe('2027-03-04');
  });

  it('SCH-09 moves a Saturday and a Sunday to the following Monday', () => {
    const calendar = aBusinessDayCalendar();

    const fromSaturday = calendar.nextBusinessDayOnOrAfter(localDate('2027-07-03'));
    const fromSunday = calendar.nextBusinessDayOnOrAfter(localDate('2027-07-04'));

    expect(fromSaturday.toString()).toBe('2027-07-05');
    expect(fromSunday.toString()).toBe('2027-07-05');
  });

  it('SCH-09 skips a registered holiday', () => {
    const calendar = aBusinessDayCalendar();

    const next = calendar.nextBusinessDayOnOrAfter(localDate('2027-04-21'));

    expect(next.toString()).toBe('2027-04-22');
  });

  it('SCH-09 skips consecutive holidays followed by a weekend', () => {
    const calendar = aBusinessDayCalendar(['2026-12-31', '2027-01-01']);

    const next = calendar.nextBusinessDayOnOrAfter(localDate('2026-12-31'));

    expect(next.toString()).toBe('2027-01-04');
  });

  it('SCH-09 skips only weekends in a year with no holidays registered', () => {
    const calendar = aBusinessDayCalendar();

    const christmas = calendar.nextBusinessDayOnOrAfter(localDate('2028-12-25'));
    const saturday = calendar.nextBusinessDayOnOrAfter(localDate('2028-12-23'));

    expect(christmas.toString()).toBe('2028-12-25');
    expect(saturday.toString()).toBe('2028-12-25');
  });

  it('HOL-07 reports a year as covered only when it has a registered holiday', () => {
    const calendar = aBusinessDayCalendar();

    expect(calendar.isYearCovered(2026)).toBe(true);
    expect(calendar.isYearCovered(2027)).toBe(true);
    expect(calendar.isYearCovered(2028)).toBe(false);
  });

  it('tells a business day from a weekend or holiday', () => {
    const calendar = aBusinessDayCalendar();

    expect(calendar.isBusinessDay(localDate('2027-09-06'))).toBe(true);
    expect(calendar.isBusinessDay(localDate('2027-09-07'))).toBe(false);
    expect(calendar.isBusinessDay(localDate('2027-09-11'))).toBe(false);
  });

  it('equals another calendar with the same holidays in any order', () => {
    const first = aBusinessDayCalendar(['2027-04-21', '2027-09-07']);
    const second = aBusinessDayCalendar(['2027-09-07', '2027-04-21']);
    const other = aBusinessDayCalendar(['2027-09-07']);

    expect(first.equals(second)).toBe(true);
    expect(first.equals(other)).toBe(false);
  });
});
