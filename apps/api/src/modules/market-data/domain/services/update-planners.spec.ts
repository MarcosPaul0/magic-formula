import { describe, expect, it } from 'vitest';

import { Decimal, type LocalDate, Percentage } from '@mf/shared-kernel';

import { localDate } from '../../../../../test/builders/dates.js';
import { CdiRequestPlanner } from './cdi-request.planner.js';
import { compoundDailyRates } from './compound-daily-rates.service.js';
import { QuoteUpdatePlanner } from './quote-update.planner.js';

function isoDays(days: readonly LocalDate[]): readonly string[] {
  return days.map((day) => day.toString());
}

function fractionOfPercentPoints(points: string): Percentage {
  const value = Decimal.fromString(points);
  if (!value.ok) throw value.error;
  const fraction = value.value.dividedBy(Decimal.fromInteger(100));
  if (!fraction.ok) throw fraction.error;
  return Percentage.fromFraction(fraction.value);
}

/** Cópia de `test/fixtures/bcb/sgs-12-2026-09.json`: o domínio não lê arquivos. */
const SEPTEMBER_2026_DAILY_POINTS = [
  ...Array<string>(11).fill('0.051660'),
  ...Array<string>(10).fill('0.050788'),
];

describe('COT-07 QuoteUpdatePlanner without quotes', () => {
  it('plans the yearly file of the current year', () => {
    const plan = QuoteUpdatePlanner.plan(undefined, localDate('2026-10-30'));

    expect(plan).toEqual({ kind: 'yearly', year: 2026 });
  });
});

describe('COT-08 QuoteUpdatePlanner with quotes', () => {
  it('plans each weekday after the last session up to today, skipping the weekend', () => {
    const plan = QuoteUpdatePlanner.plan(localDate('2026-10-22'), localDate('2026-10-27'));

    expect(plan.kind).toBe('daily');
    if (plan.kind !== 'daily') return;
    expect(isoDays(plan.days)).toEqual(['2026-10-23', '2026-10-26', '2026-10-27']);
  });

  it('plans nothing when the last session is today or the days after it are a weekend', () => {
    const today = localDate('2026-10-27');
    const sunday = localDate('2026-11-01');

    expect(QuoteUpdatePlanner.plan(today, today)).toEqual({ kind: 'daily', days: [] });
    expect(QuoteUpdatePlanner.plan(localDate('2026-10-30'), sunday)).toEqual({
      kind: 'daily',
      days: [],
    });
  });
});

describe('BEN-01 CdiRequestPlanner', () => {
  it('splits a long range in contiguous windows of at most 10 years', () => {
    const windows = CdiRequestPlanner.windows(localDate('2005-03-15'), localDate('2026-10-30'));

    expect(windows.map((window) => [window.start.toString(), window.end.toString()])).toEqual([
      ['2005-03-15', '2015-03-14'],
      ['2015-03-15', '2025-03-14'],
      ['2025-03-15', '2026-10-30'],
    ]);
  });

  it('uses one window when the range fits, even exactly 10 years', () => {
    const windows = CdiRequestPlanner.windows(localDate('2016-01-01'), localDate('2025-12-31'));

    expect(windows).toHaveLength(1);
  });

  it('asks nothing for a single day, which the SGS rejects with HTTP 400', () => {
    expect(CdiRequestPlanner.windows(localDate('2026-10-30'), localDate('2026-10-30'))).toEqual([]);
  });

  it('asks nothing when the start is after the end', () => {
    expect(CdiRequestPlanner.windows(localDate('2026-10-31'), localDate('2026-10-30'))).toEqual([]);
  });
});

describe('BEN-03 compoundDailyRates', () => {
  it('compounds September 2026 within 0.01 percentage point of the official SGS 4391 value', () => {
    const rates = SEPTEMBER_2026_DAILY_POINTS.map(fractionOfPercentPoints);
    const official = fractionOfPercentPoints('108').fraction;
    const tolerance = fractionOfPercentPoints('1').fraction;

    const compounded = compoundDailyRates(rates).toPercentPoints();

    const difference = compounded.minus(official);
    const absolute = difference.isNegative()
      ? difference.times(Decimal.fromInteger(-1))
      : difference;
    expect(absolute.compareTo(tolerance)).toBeLessThanOrEqual(0);
    // Doc da spec: o composto da série 12 em set/2026 é 1,0817% depois de arredondado.
    expect(compounded.toString().startsWith('1.0816')).toBe(true);
  });

  it('compounds instead of adding, and an empty list gives zero', () => {
    const rates = [fractionOfPercentPoints('50'), fractionOfPercentPoints('50')];

    expect(compoundDailyRates(rates).fraction.toString()).toBe('1.25');
    expect(compoundDailyRates([]).fraction.isZero()).toBe(true);
  });
});
