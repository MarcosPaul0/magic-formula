import { describe, expect, it } from 'vitest';

import { Decimal } from '@mf/shared-kernel';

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
  aRankingForSelection,
  aRankingRow,
  rankingRows,
} from '../../../../../test/builders/ranking-for-selection.builder.js';
import {
  aRecommendationItem,
  aTrancheRecommendation,
} from '../../../../../test/builders/tranche-recommendation.builder.js';
import type { RankingForSelection } from '../value-objects/ranking-for-selection.vo.js';
import { PortfolioPlan, type RecommendTrancheInput } from './portfolio-plan.aggregate.js';
import type { Tranche } from './tranche.entity.js';

const calendar = aBusinessDayCalendar();
const RECOMMENDED_AT = new Date('2027-01-04T13:00:00.000Z');

function recommendation(
  trancheNumber: number,
  ranking: RankingForSelection = aRankingForSelection(),
): RecommendTrancheInput {
  return { trancheNumber, ranking, calendar, now: RECOMMENDED_AT };
}

function recommendedTickers(plan: PortfolioPlan, trancheNumber: number): readonly string[] {
  return plan.tranche(trancheNumber)?.recommendation?.items.map((item) => item.ticker) ?? [];
}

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

describe('RF-CAR-03 PortfolioPlan recommendation', () => {
  it('REC-01 recommends the first tranche from the ranking, bound to its snapshot', () => {
    const plan = aPortfolioPlan();

    const result = plan.recommendTranche(recommendation(1));

    expect(result.ok).toBe(true);
    const tranche = plan.tranche(1);
    const recommended = tranche?.recommendation;
    expect(tranche?.status).toBe('RECOMMENDED');
    expect(recommended?.snapshotId).toBe('snapshot-1');
    expect(recommended?.rankingAsOf.toString()).toBe('2026-12-30');
    expect(recommended?.adjustedDate.toString()).toBe('2027-01-04');
    expect(recommended?.recommendedAt.toISOString()).toBe('2027-01-04T13:00:00.000Z');
    expect(recommendedTickers(plan, 1)).toEqual([
      'AAAA3',
      'BBBB3',
      'CCCC3',
      'DDDD3',
      'EEEE3',
      'FFFF3',
    ]);
    const first = recommended?.items[0];
    expect(first?.referencePrice.toString()).toBe('10');
    expect(first?.priceDate.toString()).toBe('2026-12-30');
    expect(first?.suggestedQuantity).toBe(333);
    expect(first?.suggestedValue.toString()).toBe('3330');
    expect(first?.status).toBe('OPEN');
    expect(recommended?.total.toString()).toBe('19980');
    expect(recommended?.leftover(plan.tranche(1)?.capital ?? Decimal.ZERO).toString()).toBe('20');
  });

  it('REC-04 suggests round lots of 100 when fractional shares are off', () => {
    const plan = aPortfolioPlan(aPlanSettings({ allowFractionalShares: false }));

    plan.recommendTranche(recommendation(1));

    expect(plan.tranche(1)?.recommendation?.items.map((item) => item.suggestedQuantity)).toEqual([
      300, 300, 300, 300, 300, 300,
    ]);
  });

  it('REC-11 refuses a tranche that is not the next pending one', () => {
    const plan = aPortfolioPlan();

    const result = plan.recommendTranche(recommendation(2));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('PORTFOLIO_TRANCHE_OUT_OF_ORDER_CONFLICT');
    expect(result.error.message).toBe('Gere primeiro o lote 1');
    expect(plan.tranche(2)?.status).toBe('PENDING');
  });

  it('REC-11 accepts tranche 2 once tranche 1 is recommended', () => {
    const plan = aPortfolioPlan();
    plan.recommendTranche(recommendation(1));

    const result = plan.recommendTranche(recommendation(2));

    expect(result.ok).toBe(true);
    expect(plan.tranche(2)?.recommendation?.adjustedDate.toString()).toBe('2027-03-04');
  });

  it('refuses a tranche number the plan does not have', () => {
    const plan = aPortfolioPlan();

    const recommended = plan.recommendTranche(recommendation(6));
    const regenerated = plan.regenerateTranche(recommendation(0));

    expect(recommended.ok || recommended.error.code).toBe('PORTFOLIO_TRANCHE_NOT_FOUND');
    expect(regenerated.ok || regenerated.error.message).toBe('O lote 0 não existe neste plano');
  });

  it('REC-13 replaces the recommendation with a new ranking while nothing was bought or skipped', () => {
    const plan = aPortfolioPlan();
    plan.recommendTranche(recommendation(1));
    const newer = aRankingForSelection({
      snapshotId: 'snapshot-2',
      asOf: localDate('2027-01-04'),
      rows: rankingRows('ZZZZ3', 'YYYY3', 'XXXX3', 'WWWW3', 'VVVV3', 'UUUU3'),
    });

    const result = plan.recommendTranche(recommendation(1, newer));

    expect(result.ok).toBe(true);
    expect(plan.tranche(1)?.recommendation?.snapshotId).toBe('snapshot-2');
    expect(recommendedTickers(plan, 1)).toEqual([
      'ZZZZ3',
      'YYYY3',
      'XXXX3',
      'WWWW3',
      'VVVV3',
      'UUUU3',
    ]);
  });

  it('REC-13 refuses to regenerate after an item was confirmed or marked not bought', () => {
    const created = aPortfolioPlan();
    for (const status of ['CONFIRMED', 'NOT_BOUGHT'] as const) {
      const plan = aRestoredPortfolioPlan({
        tranches: withRecommendationOnFirst(
          created,
          aTrancheRecommendation({
            items: [aRecommendationItem({ status }), aRecommendationItem({ ticker: 'VALE3' })],
          }),
        ),
      });

      const result = plan.regenerateTranche(recommendation(1));

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('PORTFOLIO_RECOMMENDATION_LOCKED_CONFLICT');
      expect(plan.tranche(1)?.recommendation?.snapshotId).toBe('snapshot-1');
    }
  });

  it('REC-13 refuses to regenerate after an off-list purchase in the tranche', () => {
    const created = aPortfolioPlan();
    const plan = aRestoredPortfolioPlan({
      tranches: withRecommendationOnFirst(created),
      positions: [aPosition({ ticker: 'PETR4', isOffList: true })],
    });

    const result = plan.recommendTranche(recommendation(1));

    expect(result.ok || result.error.code).toBe('PORTFOLIO_RECOMMENDATION_LOCKED_CONFLICT');
  });

  it('REC-13 has nothing to regenerate in a pending tranche', () => {
    const plan = aPortfolioPlan();

    const result = plan.regenerateTranche(recommendation(1));

    expect(result.ok || result.error.code).toBe('PORTFOLIO_RECOMMENDATION_NOT_FOUND');
  });

  it('REC-15 never recommends a company with negative EBIT nor one already held', () => {
    const created = aPortfolioPlan();
    const plan = aRestoredPortfolioPlan({
      tranches: withRecommendationOnFirst(
        created,
        aTrancheRecommendation({ items: [aRecommendationItem({ status: 'CONFIRMED' })] }),
      ),
      positions: [aPosition({ ticker: 'WEGE3' })],
    });
    const ranking = aRankingForSelection({
      rows: [
        aRankingRow({ ticker: 'WEGE3', finalPosition: 1 }),
        aRankingRow({ ticker: 'NEGA3', finalPosition: 2, hasNegativeEbit: true }),
        ...rankingRows('AAAA3', 'BBBB3', 'CCCC3', 'DDDD3', 'EEEE3', 'FFFF3', 'GGGG3').map(
          (row) => ({ ...row, finalPosition: row.finalPosition + 2 }),
        ),
      ],
    });

    plan.recommendTranche(recommendation(2, ranking));

    expect(recommendedTickers(plan, 2)).toEqual([
      'AAAA3',
      'BBBB3',
      'CCCC3',
      'DDDD3',
      'EEEE3',
      'FFFF3',
    ]);
  });

  it('REC-09 recommends fewer stocks when the ranking runs out of eligible companies', () => {
    const plan = aPortfolioPlan();

    plan.recommendTranche(recommendation(1, aRankingForSelection({ rows: rankingRows('AAAA3') })));

    expect(recommendedTickers(plan, 1)).toEqual(['AAAA3']);
    expect(plan.tranche(1)?.size).toBe(6);
  });
});
