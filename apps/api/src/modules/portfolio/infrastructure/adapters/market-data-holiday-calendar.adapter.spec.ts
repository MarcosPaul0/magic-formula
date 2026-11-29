import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import type { B3HolidaysBetween } from '../../../market-data/index.js';
import { MarketDataHolidayCalendarAdapter } from './market-data-holiday-calendar.adapter.js';

/** Facade de mentira com a forma de `MarketDataFacade.holidaysBetween`, sem Nest. */
function aStubFacade(answer: B3HolidaysBetween) {
  const requested: [string, string][] = [];
  return {
    requested,
    holidaysBetween(from: string, to: string): Promise<B3HolidaysBetween> {
      requested.push([from, to]);
      return Promise.resolve(answer);
    },
  };
}

describe('RF-CFG-02 MarketDataHolidayCalendarAdapter', () => {
  it('SCH-09 asks for the window and skips the holidays it answers', async () => {
    const facade = aStubFacade({ dates: ['2027-01-01'], yearsWithHolidays: [2027] });
    const adapter = new MarketDataHolidayCalendarAdapter(facade);

    const calendar = await adapter.calendarBetween(
      localDate('2027-01-01'),
      localDate('2029-01-01'),
    );

    expect(facade.requested).toEqual([['2027-01-01', '2029-01-01']]);
    expect(calendar.isBusinessDay(localDate('2027-01-01'))).toBe(false);
    expect(calendar.nextBusinessDayOnOrAfter(localDate('2027-01-01'))).toEqual(
      localDate('2027-01-04'),
    );
  });

  it('HOL-07 marks only the years that have a holiday as covered', async () => {
    const adapter = new MarketDataHolidayCalendarAdapter(
      aStubFacade({ dates: ['2027-01-01'], yearsWithHolidays: [2027] }),
    );

    const calendar = await adapter.calendarBetween(
      localDate('2027-01-01'),
      localDate('2029-01-01'),
    );

    expect(calendar.isYearCovered(2027)).toBe(true);
    expect(calendar.isYearCovered(2028)).toBe(false);
  });
});
