import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import {
  aPosition,
  aRecommendedPortfolioPlan,
} from '../../../../../../test/builders/portfolio-plan.builder.js';
import { aRankingForSelection } from '../../../../../../test/builders/ranking-for-selection.builder.js';
import { aTopSixRecommendation } from '../../../../../../test/builders/tranche-recommendation.builder.js';
import { FakeHolidayCalendarProvider } from '../../../../../../test/fakes/fake-holiday-calendar.provider.js';
import { FakeRankingProvider } from '../../../../../../test/fakes/fake-ranking.provider.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryPortfolioPlanRepository } from '../../../../../../test/fakes/in-memory-portfolio-plan.repository.js';
import type { PortfolioPlan } from '../../../domain/model/portfolio-plan.aggregate.js';
import { GetTrancheHandler } from './get-tranche.handler.js';

function handler(plan: PortfolioPlan, today = '2027-01-04'): GetTrancheHandler {
  return new GetTrancheHandler({
    plans: new InMemoryPortfolioPlanRepository(plan),
    holidays: new FakeHolidayCalendarProvider(),
    rankings: new FakeRankingProvider([aRankingForSelection()]),
    clock: new FixedClock(localDate(today)),
  });
}

function topSixItem(ticker: string, finalPosition: number) {
  return {
    ticker,
    name: `Empresa ${ticker}`,
    finalPosition,
    referencePrice: '10',
    priceDate: '2026-12-30',
    suggestedQuantity: 333,
    suggestedValue: '3330',
    status: 'OPEN',
    substituteFor: undefined,
  };
}

describe('RF-CAR-03 GetTrancheHandler', () => {
  it('REC-06 returns the recommendation with its snapshot, items, total and leftover', async () => {
    const plan = aRecommendedPortfolioPlan(aTopSixRecommendation());

    const result = await handler(plan).execute({ trancheNumber: 1 });

    if (!result.ok) throw result.error;
    expect(result.value).toEqual({
      number: 1,
      size: 6,
      capital: '20000',
      scheduledDate: '2027-01-04',
      status: 'RECOMMENDED',
      isBeforeScheduledDate: false,
      recommendation: {
        snapshotId: 'snapshot-1',
        rankingAsOf: '2026-12-30',
        recommendedAt: '2027-01-04T12:00:00.000Z',
        isLocked: false,
        items: ['AAAA3', 'BBBB3', 'CCCC3', 'DDDD3', 'EEEE3', 'FFFF3'].map((ticker, index) =>
          topSixItem(ticker, index + 1),
        ),
        total: '19980',
        leftover: '20',
      },
      substituteOffer: undefined,
      positions: [],
    });
  });

  it('REC-12 flags a tranche opened before its scheduled date', async () => {
    const plan = aRecommendedPortfolioPlan(aTopSixRecommendation());

    const early = await handler(plan, '2026-12-28').execute({ trancheNumber: 1 });
    const onTime = await handler(plan, '2027-01-04').execute({ trancheNumber: 1 });

    if (!early.ok || !onTime.ok) throw new Error('deveria ler o lote');
    expect(early.value.isBeforeScheduledDate).toBe(true);
    expect(onTime.value.isBeforeScheduledDate).toBe(false);
  });

  it('DEV-02 offers the substitute of a skipped item not yet replaced and shows the lock', async () => {
    const plan = aRecommendedPortfolioPlan(
      aTopSixRecommendation().withItemStatus('BBBB3', 'NOT_BOUGHT'),
    );

    const result = await handler(plan).execute({ trancheNumber: 1 });

    if (!result.ok) throw result.error;
    expect(result.value.recommendation?.isLocked).toBe(true);
    expect(result.value.substituteOffer).toEqual({
      ...topSixItem('GGGG3', 7),
      substituteFor: 'BBBB3',
    });
  });

  it('DEV-03 offers nothing once the skipped item has its substitute', async () => {
    const recommendation = aTopSixRecommendation().withItemStatus('BBBB3', 'NOT_BOUGHT');
    const plan = aRecommendedPortfolioPlan(recommendation);
    const offered = await handler(plan).execute({ trancheNumber: 1 });
    if (!offered.ok || !offered.value.substituteOffer) throw new Error('deveria oferecer');
    const replaced = plan.useSubstitute({
      trancheNumber: 1,
      skippedTicker: 'BBBB3',
      ranking: aRankingForSelection(),
    });
    if (!replaced.ok) throw replaced.error;

    const result = await handler(plan).execute({ trancheNumber: 1 });

    if (!result.ok) throw result.error;
    expect(result.value.substituteOffer).toBeUndefined();
    expect(result.value.recommendation?.items.at(-1)?.substituteFor).toBe('BBBB3');
  });

  it('BUY-09 lists the confirmed purchases of the tranche only', async () => {
    const plan = aRecommendedPortfolioPlan(aTopSixRecommendation(), {
      positions: [aPosition(), aPosition({ id: 'position-2', ticker: 'ZZZZ3', trancheNumber: 2 })],
    });

    const result = await handler(plan).execute({ trancheNumber: 1 });

    if (!result.ok) throw result.error;
    expect(result.value.positions.map(({ id }) => id)).toEqual(['position-1']);
  });

  it('SCH-10 returns a pending tranche without recommendation, dated on a business day', async () => {
    const result = await handler(aRecommendedPortfolioPlan()).execute({ trancheNumber: 4 });

    if (!result.ok) throw result.error;
    expect(result.value).toEqual({
      number: 4,
      size: 6,
      capital: '20000',
      scheduledDate: '2027-07-05',
      status: 'PENDING',
      isBeforeScheduledDate: true,
      recommendation: undefined,
      substituteOffer: undefined,
      positions: [],
    });
  });

  it('answers not found for a tranche the plan does not have', async () => {
    const result = await handler(aRecommendedPortfolioPlan()).execute({ trancheNumber: 6 });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_TRANCHE_NOT_FOUND');
  });
});
