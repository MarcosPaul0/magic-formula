import { describe, expect, it } from 'vitest';

import { aBusinessDayCalendar } from '../../../../../test/builders/business-day-calendar.builder.js';
import { localDate } from '../../../../../test/builders/dates.js';
import { aPlanSettings } from '../../../../../test/builders/plan-settings.builder.js';
import {
  aPortfolioPlan,
  aPosition,
  aRestoredPortfolioPlan,
  PLAN_CREATED_AT,
} from '../../../../../test/builders/portfolio-plan.builder.js';
import {
  aRecommendationItem,
  aTrancheRecommendation,
} from '../../../../../test/builders/tranche-recommendation.builder.js';
import { PortfolioPlan } from './portfolio-plan.aggregate.js';
import type { Tranche } from './tranche.entity.js';

const calendar = aBusinessDayCalendar();

function withRecommendationOnFirst(
  plan: PortfolioPlan,
  recommendation = aTrancheRecommendation(),
): readonly Tranche[] {
  return plan.tranches.map((tranche) =>
    tranche.number === 1 ? tranche.withRecommendation(recommendation) : tranche,
  );
}

describe('RF-CAR-01 PortfolioPlan creation', () => {
  it('PLN-09 refuses to create a plan without the acknowledgement', () => {
    const result = PortfolioPlan.create({
      id: 'plan-1',
      settings: aPlanSettings(),
      isAcknowledged: false,
      now: PLAN_CREATED_AT,
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('PORTFOLIO_ACKNOWLEDGEMENT_REQUIRED');
  });

  it('PLN-10 keeps the acknowledgement date and time', () => {
    const plan = aPortfolioPlan();

    expect(plan.id).toBe('plan-1');
    expect(plan.acknowledgedAt.toISOString()).toBe('2027-01-04T12:00:00.000Z');
    expect(plan.createdAt.toISOString()).toBe('2027-01-04T12:00:00.000Z');
  });

  it('SCH-05 schedules 5 pending tranches of 6 and R$ 20,000 on business days', () => {
    const plan = aPortfolioPlan();

    const tranches = plan.scheduledTranches(calendar);

    expect(
      tranches.map((tranche) => [
        tranche.number,
        tranche.size,
        tranche.capital.toString(),
        tranche.scheduledDate.toString(),
        tranche.status,
      ]),
    ).toEqual([
      [1, 6, '20000', '2027-01-04', 'PENDING'],
      [2, 6, '20000', '2027-03-04', 'PENDING'],
      [3, 6, '20000', '2027-05-04', 'PENDING'],
      [4, 6, '20000', '2027-07-05', 'PENDING'],
      [5, 6, '20000', '2027-09-06', 'PENDING'],
    ]);
    expect(plan.activePositions).toEqual([]);
  });

  it('HOL-06 moves a pending tranche with the calendar and keeps the date of a recommended one', () => {
    const created = aPortfolioPlan();
    const plan = aRestoredPortfolioPlan({
      tranches: withRecommendationOnFirst(
        created,
        aTrancheRecommendation({ adjustedDate: localDate('2027-01-04') }),
      ),
    });
    const withNewHolidays = aBusinessDayCalendar(['2027-01-04', '2027-03-04']);

    const dates = plan
      .scheduledTranches(withNewHolidays)
      .slice(0, 2)
      .map((tranche) => tranche.scheduledDate.toString());

    expect(dates).toEqual(['2027-01-04', '2027-03-05']);
  });

  it('SCH-10 reports Recomendado with an open item and Comprado when every item is resolved', () => {
    const created = aPortfolioPlan();
    const open = aRestoredPortfolioPlan({ tranches: withRecommendationOnFirst(created) });
    const resolved = aRestoredPortfolioPlan({
      tranches: withRecommendationOnFirst(
        created,
        aTrancheRecommendation({
          items: [
            aRecommendationItem({ ticker: 'WEGE3', status: 'CONFIRMED' }),
            aRecommendationItem({ ticker: 'VALE3', status: 'NOT_BOUGHT' }),
          ],
        }),
      ),
    });
    const empty = aRestoredPortfolioPlan({
      tranches: withRecommendationOnFirst(created, aTrancheRecommendation({ items: [] })),
    });

    expect(open.tranche(1)?.status).toBe('RECOMMENDED');
    expect(resolved.tranche(1)?.status).toBe('PURCHASED');
    expect(empty.tranche(1)?.status).toBe('RECOMMENDED');
    expect(open.tranche(2)?.status).toBe('PENDING');
  });

  it('PLN-13 can be deleted only while no purchase is confirmed', () => {
    const fresh = aPortfolioPlan();
    const withPurchase = aRestoredPortfolioPlan({ positions: [aPosition()] });

    expect(fresh.canBeDeleted).toBe(true);
    expect(withPurchase.canBeDeleted).toBe(false);
  });

  it('restores without recording events and finds no tranche beyond L', () => {
    const plan = aRestoredPortfolioPlan({ positions: [aPosition()] });

    expect(plan.pullEvents()).toEqual([]);
    expect(plan.activePositions.map((position) => position.ticker)).toEqual(['WEGE3']);
    expect(plan.tranche(6)).toBeUndefined();
    expect(plan.settings.targetPortfolioSize).toBe(30);
  });
});
