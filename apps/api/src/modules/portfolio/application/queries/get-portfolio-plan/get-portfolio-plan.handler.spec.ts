import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import { aPlanSettings } from '../../../../../../test/builders/plan-settings.builder.js';
import {
  aPortfolioPlan,
  aPosition,
  aRecommendedPortfolioPlan,
} from '../../../../../../test/builders/portfolio-plan.builder.js';
import { FakeHolidayCalendarProvider } from '../../../../../../test/fakes/fake-holiday-calendar.provider.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryPortfolioPlanRepository } from '../../../../../../test/fakes/in-memory-portfolio-plan.repository.js';
import { Deviation } from '../../../domain/model/deviation.entity.js';
import type { PortfolioPlan } from '../../../domain/model/portfolio-plan.aggregate.js';
import { GetPortfolioPlanHandler } from './get-portfolio-plan.handler.js';

function scenario(plan: PortfolioPlan | undefined, holidays = new FakeHolidayCalendarProvider()) {
  return new GetPortfolioPlanHandler({
    plans: new InMemoryPortfolioPlanRepository(plan),
    holidays,
    clock: new FixedClock(localDate('2027-01-04')),
  });
}

async function scheduledDates(handler: GetPortfolioPlanHandler): Promise<readonly string[]> {
  const result = await handler.execute();
  if (!result.ok) throw result.error;
  return result.value.tranches.map((tranche) => tranche.scheduledDate);
}

describe('RF-CAR-02 GetPortfolioPlanHandler', () => {
  it('SCH-10 returns the settings, the acknowledgement and each tranche with date, size, capital and status', async () => {
    const result = await scenario(aRecommendedPortfolioPlan()).execute();

    if (!result.ok) throw result.error;
    expect(result.value).toEqual({
      id: 'plan-1',
      settings: {
        totalCapital: '100000',
        targetPortfolioSize: 30,
        trancheIntervalMonths: 2,
        startDate: '2027-01-04',
        taxRegime: 'BR',
        additionalContributionPerReplacement: '0',
        keepIfStillTopRanked: true,
        allowFractionalShares: true,
      },
      acknowledgedAt: '2027-01-04T12:00:00.000Z',
      canBeDeleted: true,
      tranches: [
        {
          number: 1,
          size: 6,
          capital: '20000',
          scheduledDate: '2027-01-04',
          status: 'RECOMMENDED',
        },
        { number: 2, size: 6, capital: '20000', scheduledDate: '2027-03-04', status: 'PENDING' },
        { number: 3, size: 6, capital: '20000', scheduledDate: '2027-05-04', status: 'PENDING' },
        { number: 4, size: 6, capital: '20000', scheduledDate: '2027-07-05', status: 'PENDING' },
        { number: 5, size: 6, capital: '20000', scheduledDate: '2027-09-06', status: 'PENDING' },
      ],
      positions: [],
      deviationCount: 0,
      yearsWithoutHolidays: [],
    });
  });

  it('HOL-06 moves a pending tranche when a holiday is added on its date and keeps a recommended one', async () => {
    const holidays = new FakeHolidayCalendarProvider();
    const handler = scenario(aRecommendedPortfolioPlan(), holidays);
    const before = await scheduledDates(handler);

    holidays.add('2027-01-04');
    holidays.add('2027-03-04');
    const after = await scheduledDates(handler);

    expect(before.slice(0, 2)).toEqual(['2027-01-04', '2027-03-04']);
    expect(after.slice(0, 2)).toEqual(['2027-01-04', '2027-03-05']);
  });

  it('HOL-06 moves a pending tranche back when the holiday on its date is removed', async () => {
    const holidays = new FakeHolidayCalendarProvider();
    holidays.add('2027-03-04');
    const handler = scenario(aPortfolioPlan(), holidays);
    const before = await scheduledDates(handler);

    holidays.remove('2027-03-04');
    const after = await scheduledDates(handler);

    expect(before[1]).toBe('2027-03-05');
    expect(after[1]).toBe('2027-03-04');
  });

  it('HOL-07 lists the tranche years without any registered holiday', async () => {
    const plan = aPortfolioPlan(aPlanSettings({ startDate: localDate('2027-08-02') }));

    const result = await scenario(plan).execute();

    if (!result.ok) throw result.error;
    expect(result.value.tranches.map(({ scheduledDate }) => scheduledDate)).toEqual([
      '2027-08-02',
      '2027-10-04',
      '2027-12-02',
      '2028-02-02',
      '2028-04-03',
    ]);
    expect(result.value.yearsWithoutHolidays).toEqual([2028]);
  });

  it('BUY-09 and DEV-06 return the active positions and the deviation count', async () => {
    const plan = aRecommendedPortfolioPlan(undefined, {
      positions: [aPosition()],
      deviations: [
        Deviation.restore({
          id: 'deviation-1',
          trancheNumber: 1,
          kind: 'SKIPPED',
          ticker: 'AAAA3',
          occurredAt: new Date('2027-01-04T13:00:00.000Z'),
        }),
      ],
    });

    const result = await scenario(plan).execute();

    if (!result.ok) throw result.error;
    expect(result.value.positions).toEqual([
      {
        id: 'position-1',
        trancheNumber: 1,
        ticker: 'WEGE3',
        purchaseDate: '2027-01-04',
        quantity: 100,
        averagePrice: '46.16',
        costs: '0',
        plannedSaleDate: '2028-01-04',
        isOffList: false,
      },
    ]);
    expect(result.value.deviationCount).toBe(1);
    expect(result.value.canBeDeleted).toBe(false);
  });

  it('PLN-14 answers not found when there is no plan', async () => {
    const result = await scenario(undefined).execute();

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_PLAN_NOT_FOUND');
  });
});
