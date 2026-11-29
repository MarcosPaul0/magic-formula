import { describe, expect, it } from 'vitest';

import { aBusinessDayCalendar } from '../../../../../test/builders/business-day-calendar.builder.js';
import { localDate } from '../../../../../test/builders/dates.js';
import { aPlanSettings } from '../../../../../test/builders/plan-settings.builder.js';
import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import { TrancheScheduleFactory, type TrancheTemplate } from './tranche-schedule.factory.js';

const calendar = aBusinessDayCalendar();

function sizesOf(tranches: readonly TrancheTemplate[]): readonly number[] {
  return tranches.map((tranche) => tranche.size);
}

function adjustedDatesOf(tranches: readonly TrancheTemplate[]): readonly string[] {
  return tranches.map((tranche) => calendar.nextBusinessDayOnOrAfter(tranche.baseDate).toString());
}

describe('RF-CAR-02 TrancheScheduleFactory', () => {
  it('SCH-01 builds ceil(N / 7) tranches for every N from 20 to 30', () => {
    const counts = [20, 21, 22, 28, 29, 30].map(
      (size) => TrancheScheduleFactory.build(aPlanSettings({ targetPortfolioSize: size })).length,
    );

    expect(counts).toEqual([3, 3, 4, 4, 5, 5]);
  });

  it('SCH-02 spreads N with a difference of at most 1, larger first, each with 5 to 7 stocks', () => {
    for (let size = 20; size <= 30; size += 1) {
      const sizes = sizesOf(
        TrancheScheduleFactory.build(aPlanSettings({ targetPortfolioSize: size })),
      );

      expect(sizes.reduce((sum, value) => sum + value, 0)).toBe(size);
      expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
      expect([...sizes].sort((left, right) => right - left)).toEqual(sizes);
      expect(sizes.every((value) => value >= 5 && value <= 7)).toBe(true);
    }
  });

  it('SCH-03 dates tranche i at startDate + i × k months, moved to the next business day', () => {
    const tranches = TrancheScheduleFactory.build(
      aPlanSettings({ targetPortfolioSize: 22, startDate: localDate('2027-01-31') }),
    );

    expect(tranches.map((tranche) => tranche.baseDate.toString())).toEqual([
      '2027-01-31',
      '2027-03-31',
      '2027-05-31',
      '2027-07-31',
    ]);
    expect(adjustedDatesOf(tranches)).toEqual([
      '2027-02-01',
      '2027-03-31',
      '2027-05-31',
      '2027-08-02',
    ]);
  });

  it('SCH-04 sets each tranche capital to total × size / N without rounding', () => {
    const tranches = TrancheScheduleFactory.build(aPlanSettings({ targetPortfolioSize: 22 }));

    expect(tranches.map((tranche) => tranche.capital.toString())).toEqual([
      '27272.72727272727272727272727272727',
      '27272.72727272727272727272727272727',
      '22727.27272727272727272727272727273',
      '22727.27272727272727272727272727273',
    ]);
  });

  it('SCH-05 builds 5 tranches of 6 and R$ 20,000 for N=30, k=2 from 2027-01-04', () => {
    const tranches = TrancheScheduleFactory.build(
      aPlanSettings({
        totalCapital: decimal('100000'),
        targetPortfolioSize: 30,
        trancheIntervalMonths: 2,
        startDate: localDate('2027-01-04'),
      }),
    );

    expect(tranches.map((tranche) => tranche.number)).toEqual([1, 2, 3, 4, 5]);
    expect(sizesOf(tranches)).toEqual([6, 6, 6, 6, 6]);
    expect(tranches.map((tranche) => tranche.capital.toString())).toEqual([
      '20000',
      '20000',
      '20000',
      '20000',
      '20000',
    ]);
    expect(adjustedDatesOf(tranches)).toEqual([
      '2027-01-04',
      '2027-03-04',
      '2027-05-04',
      '2027-07-05',
      '2027-09-06',
    ]);
  });

  it('SCH-06 builds 4 tranches of 7 with 25% of the capital in months 0, 3, 6 and 9 for N=28, k=3', () => {
    const tranches = TrancheScheduleFactory.build(
      aPlanSettings({
        totalCapital: decimal('100000'),
        targetPortfolioSize: 28,
        trancheIntervalMonths: 3,
        startDate: localDate('2027-01-04'),
      }),
    );

    expect(sizesOf(tranches)).toEqual([7, 7, 7, 7]);
    expect(tranches.map((tranche) => tranche.capital.toString())).toEqual([
      '25000',
      '25000',
      '25000',
      '25000',
    ]);
    expect(tranches.map((tranche) => tranche.baseDate.toString())).toEqual([
      '2027-01-04',
      '2027-04-04',
      '2027-07-04',
      '2027-10-04',
    ]);
    expect(adjustedDatesOf(tranches)).toEqual([
      '2027-01-04',
      '2027-04-05',
      '2027-07-05',
      '2027-10-04',
    ]);
  });

  it('SCH-07 builds sizes 7,7,6 for N=20; 6,6,5,5 for N=22; 7,6,6,6 for N=25', () => {
    const sizes = [20, 22, 25].map((size) =>
      sizesOf(
        TrancheScheduleFactory.build(
          aPlanSettings({ targetPortfolioSize: size, trancheIntervalMonths: 2 }),
        ),
      ),
    );

    expect(sizes).toEqual([
      [7, 7, 6],
      [6, 6, 5, 5],
      [7, 6, 6, 6],
    ]);
  });

  it('SCH-08 dates tranche 1 on 2026-12-30 and tranche 2 on 2027-03-01 when starting on 2026-12-30', () => {
    const tranches = TrancheScheduleFactory.build(
      aPlanSettings({ trancheIntervalMonths: 2, startDate: localDate('2026-12-30') }),
    );

    expect(tranches[1]?.baseDate.toString()).toBe('2027-02-28');
    expect(adjustedDatesOf(tranches).slice(0, 2)).toEqual(['2026-12-30', '2027-03-01']);
  });
});
