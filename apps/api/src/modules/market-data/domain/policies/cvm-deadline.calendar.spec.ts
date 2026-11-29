import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import { CvmDeadlineCalendar } from './cvm-deadline.calendar.js';

describe('CvmDeadlineCalendar', () => {
  it.each([
    ['2026-03-31', '2025-11-14'],
    ['2026-04-01', '2026-03-31'],
    ['2026-05-15', '2026-03-31'],
    ['2026-05-16', '2026-05-15'],
    ['2026-08-15', '2026-08-14'],
    ['2026-10-30', '2026-08-14'],
    ['2026-11-15', '2026-11-14'],
    ['2027-01-10', '2026-11-14'],
  ])('on %s the latest passed deadline is %s', (today, deadline) => {
    const latest = CvmDeadlineCalendar.latestPassedDeadline(localDate(today));

    expect(latest.toString()).toBe(deadline);
  });

  it.each([
    ['2026-03-31', false],
    ['2026-04-01', true],
    ['2026-04-15', true],
    ['2026-04-16', false],
    ['2026-05-16', true],
    ['2026-05-30', true],
    ['2026-05-31', false],
    ['2026-08-29', true],
    ['2026-08-30', false],
    ['2026-11-29', true],
    ['2026-11-30', false],
    ['2026-01-10', false],
  ])('on %s the refresh window is open: %s', (date, expected) => {
    expect(CvmDeadlineCalendar.isWithinRefreshWindow(localDate(date))).toBe(expected);
  });
});
