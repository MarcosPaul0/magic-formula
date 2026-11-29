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
import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import {
  aRecommendationItem,
  aTrancheRecommendation,
} from '../../../../../test/builders/tranche-recommendation.builder.js';
import { DeviationRegistered } from '../events/deviation-registered.event.js';
import { PurchaseConfirmed } from '../events/purchase-confirmed.event.js';
import type { PurchaseProps } from '../value-objects/purchase.vo.js';
import type { RankingForSelection } from '../value-objects/ranking-for-selection.vo.js';
import {
  type AddOffListPurchaseInput,
  type ConfirmPurchaseInput,
  PortfolioPlan,
  type RecommendTrancheInput,
} from './portfolio-plan.aggregate.js';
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

const TODAY = localDate('2027-03-10');

function aPurchase(overrides: Partial<PurchaseProps> = {}): PurchaseProps {
  return {
    purchaseDate: localDate('2027-01-05'),
    quantity: 330,
    averagePrice: decimal('10.05'),
    costs: decimal('4.90'),
    ...overrides,
  };
}

function confirmation(overrides: Partial<ConfirmPurchaseInput> = {}): ConfirmPurchaseInput {
  return {
    trancheNumber: 1,
    ticker: 'AAAA3',
    positionId: 'position-1',
    purchase: aPurchase(),
    calendar,
    today: TODAY,
    ...overrides,
  };
}

/** Plano com o lote 1 recomendado sobre `aRankingForSelection()` (AAAA3..FFFF3). */
function aRecommendedPlan(): PortfolioPlan {
  const plan = aPortfolioPlan();
  plan.recommendTranche(recommendation(1));
  return plan;
}

function sequentialIds(): () => string {
  let counter = 0;
  return () => {
    counter += 1;
    return `position-${String(counter)}`;
  };
}

describe('RF-CAR-04 PortfolioPlan purchases', () => {
  it('BUY-01 creates the active position with the confirmed values', () => {
    const plan = aRecommendedPlan();

    const result = plan.confirmPurchase(confirmation());

    expect(result.ok).toBe(true);
    const [position] = plan.activePositions;
    expect(position?.id).toBe('position-1');
    expect(position?.trancheNumber).toBe(1);
    expect(position?.ticker).toBe('AAAA3');
    expect(position?.cnpj).toBe('cnpj-AAAA3');
    expect(position?.purchaseDate.toString()).toBe('2027-01-05');
    expect(position?.quantity).toBe(330);
    expect(position?.averagePrice.toString()).toBe('10.05');
    expect(position?.costs.toString()).toBe('4.9');
    expect(position?.isOffList).toBe(false);
    expect(plan.tranche(1)?.recommendation?.findItem('AAAA3')?.status).toBe('CONFIRMED');
  });

  it('BUY-02 plans the sale 12 months after the purchase, on the next business day', () => {
    const plan = aRecommendedPlan();
    const withHoliday = aBusinessDayCalendar(['2028-03-06']);

    plan.confirmPurchase(confirmation({ ticker: 'AAAA3', positionId: 'position-1' }));
    plan.confirmPurchase(
      confirmation({
        ticker: 'BBBB3',
        positionId: 'position-2',
        purchase: aPurchase({ purchaseDate: localDate('2027-03-04') }),
        calendar: withHoliday,
      }),
    );

    expect(plan.activePositions.map((position) => position.plannedSaleDate.toString())).toEqual([
      '2028-01-05',
      '2028-03-07',
    ]);
  });

  it('BUY-02 keeps the month end when the purchase is on February 29', () => {
    const plan = aPortfolioPlan(aPlanSettings({ startDate: localDate('2028-02-01') }));
    plan.recommendTranche(recommendation(1));

    plan.confirmPurchase(
      confirmation({
        purchase: aPurchase({ purchaseDate: localDate('2028-02-29') }),
        today: localDate('2028-03-01'),
      }),
    );

    expect(plan.activePositions[0]?.plannedSaleDate.toString()).toBe('2029-02-28');
  });

  it('BUY-04 keeps the edited values and recomputes the planned sale date', () => {
    const plan = aRecommendedPlan();
    plan.confirmPurchase(confirmation());

    const result = plan.editPurchase({
      positionId: 'position-1',
      purchase: aPurchase({
        purchaseDate: localDate('2027-03-04'),
        quantity: 300,
        averagePrice: decimal('11'),
        costs: decimal('0'),
      }),
      calendar,
      today: TODAY,
    });

    expect(result.ok).toBe(true);
    const [position] = plan.activePositions;
    expect(position?.purchaseDate.toString()).toBe('2027-03-04');
    expect(position?.quantity).toBe(300);
    expect(position?.averagePrice.toString()).toBe('11');
    expect(position?.costs.toString()).toBe('0');
    expect(position?.plannedSaleDate.toString()).toBe('2028-03-06');
    expect(plan.activePositions).toHaveLength(1);
  });

  it('BUY-04 refuses to edit a position the plan does not have', () => {
    const plan = aRecommendedPlan();

    const result = plan.editPurchase({
      positionId: 'missing',
      purchase: aPurchase(),
      calendar,
      today: TODAY,
    });

    expect(result.ok || result.error.code).toBe('PORTFOLIO_POSITION_NOT_FOUND');
  });

  it('BUY-04 refuses an invalid edit', () => {
    const plan = aRecommendedPlan();
    plan.confirmPurchase(confirmation());

    const result = plan.editPurchase({
      positionId: 'position-1',
      purchase: aPurchase({ quantity: 0 }),
      calendar,
      today: TODAY,
    });

    expect(result.ok || result.error.code).toBe('PORTFOLIO_INVALID_PURCHASE');
    expect(plan.activePositions[0]?.quantity).toBe(330);
  });

  it('BUY-05 refuses a non-integer or zero quantity, a price not above zero, negative costs and a date out of range', () => {
    const cases: readonly [Partial<PurchaseProps>, string, string][] = [
      [{ quantity: 0 }, 'quantity', 'A quantidade deve ser um número inteiro maior que zero'],
      [{ quantity: 1.5 }, 'quantity', 'A quantidade deve ser um número inteiro maior que zero'],
      [{ averagePrice: decimal('0') }, 'averagePrice', 'O preço médio deve ser maior que zero'],
      [{ costs: decimal('-0.01') }, 'costs', 'Os custos não podem ser negativos'],
      [
        { purchaseDate: localDate('2027-01-03') },
        'purchaseDate',
        'A data da compra deve estar entre o início do plano (04/01/2027) e hoje',
      ],
      [
        { purchaseDate: localDate('2027-03-11') },
        'purchaseDate',
        'A data da compra deve estar entre o início do plano (04/01/2027) e hoje',
      ],
    ];
    for (const [overrides, field, message] of cases) {
      const plan = aRecommendedPlan();

      const result = plan.confirmPurchase(confirmation({ purchase: aPurchase(overrides) }));

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('PORTFOLIO_INVALID_PURCHASE');
      expect(result.error.details).toEqual({ field });
      expect(result.error.message).toBe(message);
      expect(plan.activePositions).toEqual([]);
    }
  });

  it('BUY-06 keeps a recommendation without confirmation out of the active positions', () => {
    const plan = aRecommendedPlan();

    expect(plan.activePositions).toEqual([]);
    expect(plan.canBeDeleted).toBe(true);

    plan.confirmPurchase(confirmation());

    expect(plan.activePositions.map((position) => position.ticker)).toEqual(['AAAA3']);
    expect(plan.canBeDeleted).toBe(false);
  });

  it('BUY-07 marks the tranche Comprado once every item is confirmed', () => {
    const plan = aRecommendedPlan();
    const tickers = ['AAAA3', 'BBBB3', 'CCCC3', 'DDDD3', 'EEEE3'];
    tickers.forEach((ticker, index) =>
      plan.confirmPurchase(confirmation({ ticker, positionId: `position-${String(index)}` })),
    );

    expect(plan.tranche(1)?.status).toBe('RECOMMENDED');

    plan.confirmPurchase(confirmation({ ticker: 'FFFF3', positionId: 'position-6' }));

    expect(plan.tranche(1)?.status).toBe('PURCHASED');
  });

  it('BUY-07 marks the tranche Comprado with items confirmed or marked not bought', () => {
    const created = aPortfolioPlan();
    const plan = aRestoredPortfolioPlan({
      tranches: withRecommendationOnFirst(
        created,
        aTrancheRecommendation({
          items: [
            aRecommendationItem({ ticker: 'WEGE3' }),
            aRecommendationItem({ ticker: 'VALE3', status: 'NOT_BOUGHT' }),
          ],
        }),
      ),
    });

    plan.confirmPurchase(confirmation({ ticker: 'WEGE3' }));

    expect(plan.tranche(1)?.status).toBe('PURCHASED');
  });

  it('BUY-08 refuses a company already held with "<TICKER> já está na carteira"', () => {
    const created = aPortfolioPlan();
    const plan = aRestoredPortfolioPlan({
      tranches: withRecommendationOnFirst(created),
      positions: [aPosition({ id: 'position-9', ticker: 'WEGE3', trancheNumber: 2 })],
    });

    const result = plan.confirmPurchase(confirmation({ ticker: 'WEGE3' }));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('PORTFOLIO_ALREADY_HELD_CONFLICT');
    expect(result.error.message).toBe('WEGE3 já está na carteira');
    expect(plan.activePositions).toHaveLength(1);
  });

  it('BUY-08 refuses to confirm the same item twice', () => {
    const plan = aRecommendedPlan();
    plan.confirmPurchase(confirmation());

    const result = plan.confirmPurchase(confirmation({ positionId: 'position-2' }));

    expect(result.ok || result.error.message).toBe('AAAA3 já está na carteira');
    expect(plan.activePositions).toHaveLength(1);
  });

  it('refuses a ticker that is not open in the recommendation, or a tranche without one', () => {
    const plan = aRecommendedPlan();

    const notRecommended = plan.confirmPurchase(confirmation({ ticker: 'ZZZZ3' }));
    const pending = plan.confirmPurchase(confirmation({ trancheNumber: 2 }));
    const missing = plan.confirmPurchase(confirmation({ trancheNumber: 9 }));

    expect(notRecommended.ok || notRecommended.error.message).toBe(
      'ZZZZ3 não está aberta na recomendação do lote 1',
    );
    expect(pending.ok || pending.error.message).toBe(
      'O lote 2 ainda não tem recomendação. Gere a recomendação primeiro',
    );
    expect(missing.ok || missing.error.code).toBe('PORTFOLIO_TRANCHE_NOT_FOUND');
  });

  it('BUY-10 records portfolio.purchase-confirmed with plan, position, ticker and dates', () => {
    const plan = aRecommendedPlan();

    plan.confirmPurchase(confirmation());

    expect(plan.pullEvents()).toEqual([
      new PurchaseConfirmed('plan-1', 'position-1', 'AAAA3', '2027-01-05', '2028-01-05'),
    ]);
    expect(new PurchaseConfirmed('p', 'q', 'T', 'a', 'b').eventName).toBe(
      'portfolio.purchase-confirmed',
    );
  });

  it('BUY-03 confirms every open item with today, the suggested quantity, the reference price and zero costs', () => {
    const plan = aRecommendedPlan();
    plan.confirmPurchase(confirmation({ ticker: 'AAAA3', positionId: 'manual' }));

    const result = plan.confirmTrancheAsSuggested({
      trancheNumber: 1,
      newPositionId: sequentialIds(),
      calendar,
      today: TODAY,
    });

    expect(result.ok).toBe(true);
    expect(
      plan.activePositions.map((position) => [
        position.id,
        position.ticker,
        position.purchaseDate.toString(),
        position.quantity,
        position.averagePrice.toString(),
        position.costs.toString(),
      ]),
    ).toEqual([
      ['manual', 'AAAA3', '2027-01-05', 330, '10.05', '4.9'],
      ['position-1', 'BBBB3', '2027-03-10', 333, '10', '0'],
      ['position-2', 'CCCC3', '2027-03-10', 333, '10', '0'],
      ['position-3', 'DDDD3', '2027-03-10', 333, '10', '0'],
      ['position-4', 'EEEE3', '2027-03-10', 333, '10', '0'],
      ['position-5', 'FFFF3', '2027-03-10', 333, '10', '0'],
    ]);
    expect(plan.tranche(1)?.status).toBe('PURCHASED');
  });

  it('BUY-03 leaves an item with suggested quantity 0 open', () => {
    const plan = aPortfolioPlan(aPlanSettings({ allowFractionalShares: false }));
    plan.recommendTranche(
      recommendation(
        1,
        aRankingForSelection({
          rows: [
            aRankingRow({
              ticker: 'CARO3',
              finalPosition: 1,
              quote: { price: decimal('40'), date: localDate('2026-12-30') },
            }),
            aRankingRow({ ticker: 'BARA3', finalPosition: 2 }),
          ],
        }),
      ),
    );

    plan.confirmTrancheAsSuggested({
      trancheNumber: 1,
      newPositionId: sequentialIds(),
      calendar,
      today: TODAY,
    });

    expect(plan.activePositions.map((position) => position.ticker)).toEqual(['BARA3']);
    expect(plan.tranche(1)?.recommendation?.findItem('CARO3')?.status).toBe('OPEN');
  });

  it('BUY-03 refuses when today is before the plan start and confirms nothing', () => {
    const plan = aRecommendedPlan();

    const result = plan.confirmTrancheAsSuggested({
      trancheNumber: 1,
      newPositionId: sequentialIds(),
      calendar,
      today: localDate('2027-01-03'),
    });
    const pending = plan.confirmTrancheAsSuggested({
      trancheNumber: 2,
      newPositionId: sequentialIds(),
      calendar,
      today: TODAY,
    });

    expect(result.ok || result.error.code).toBe('PORTFOLIO_INVALID_PURCHASE');
    expect(pending.ok || pending.error.code).toBe('PORTFOLIO_RECOMMENDATION_NOT_FOUND');
    expect(plan.activePositions).toEqual([]);
    expect(plan.pullEvents()).toEqual([]);
  });
});

const SKIPPED_AT = new Date('2027-01-05T15:00:00.000Z');

function offListPurchase(
  overrides: Partial<AddOffListPurchaseInput> = {},
): AddOffListPurchaseInput {
  return {
    ...confirmation({ ticker: 'HHHH3', positionId: 'position-off' }),
    deviationId: 'deviation-off',
    ranking: aRankingForSelection(),
    now: SKIPPED_AT,
    ...overrides,
  };
}

function markNotBought(plan: PortfolioPlan, ticker: string, deviationId = 'deviation-1') {
  return plan.markNotBought({
    trancheNumber: 1,
    ticker,
    deviationId,
    ranking: aRankingForSelection(),
    now: SKIPPED_AT,
  });
}

describe('RF-CAR-07 PortfolioPlan deviations', () => {
  it('DEV-01 records a skipped deviation when an item is marked not bought', () => {
    const plan = aRecommendedPlan();

    const result = markNotBought(plan, 'BBBB3');

    expect(result.ok).toBe(true);
    expect(plan.tranche(1)?.recommendation?.findItem('BBBB3')?.status).toBe('NOT_BOUGHT');
    const [deviation] = plan.deviations;
    expect(deviation?.id).toBe('deviation-1');
    expect(deviation?.kind).toBe('SKIPPED');
    expect(deviation?.ticker).toBe('BBBB3');
    expect(deviation?.trancheNumber).toBe(1);
    expect(deviation?.occurredAt.toISOString()).toBe('2027-01-05T15:00:00.000Z');
  });

  it('DEV-01 refuses an item that is not open', () => {
    const plan = aRecommendedPlan();
    markNotBought(plan, 'BBBB3');

    const again = markNotBought(plan, 'BBBB3', 'deviation-2');
    const unknown = markNotBought(plan, 'ZZZZ3', 'deviation-3');

    expect(again.ok || again.error.code).toBe('PORTFOLIO_RECOMMENDATION_NOT_FOUND');
    expect(unknown.ok || unknown.error.code).toBe('PORTFOLIO_RECOMMENDATION_NOT_FOUND');
    expect(plan.deviationCount).toBe(1);
  });

  it('DEV-02 offers the next ranking company outside the tranche and the portfolio, sized like REC-03', () => {
    const created = aPortfolioPlan();
    const plan = aRestoredPortfolioPlan({
      tranches: created.tranches,
      positions: [aPosition({ id: 'position-9', ticker: 'GGGG3', trancheNumber: 2 })],
    });
    plan.recommendTranche(recommendation(1));

    const result = markNotBought(plan, 'CCCC3');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const offer = result.value;
    expect(offer?.ticker).toBe('HHHH3');
    expect(offer?.finalPosition).toBe(8);
    expect(offer?.suggestedQuantity).toBe(333);
    expect(offer?.referencePrice.toString()).toBe('10');
    expect(offer?.status).toBe('OPEN');
  });

  it('DEV-02 offers round lots when fractional shares are off', () => {
    const plan = aPortfolioPlan(aPlanSettings({ allowFractionalShares: false }));
    plan.recommendTranche(recommendation(1));

    const result = markNotBought(plan, 'AAAA3');

    expect(result.ok && result.value?.suggestedQuantity).toBe(300);
  });

  it('DEV-02 offers no substitute when the ranking has no other eligible company', () => {
    const plan = aPortfolioPlan();
    const ranking = aRankingForSelection({ rows: rankingRows('AAAA3', 'BBBB3') });
    plan.recommendTranche(recommendation(1, ranking));

    const result = plan.markNotBought({
      trancheNumber: 1,
      ticker: 'AAAA3',
      deviationId: 'deviation-1',
      ranking,
      now: SKIPPED_AT,
    });

    expect(result.ok).toBe(true);
    expect(result.ok && result.value).toBeUndefined();
  });

  it('DEV-03 adds the substitute to the recommendation, open for confirmation', () => {
    const plan = aRecommendedPlan();
    markNotBought(plan, 'BBBB3');

    const result = plan.useSubstitute({
      trancheNumber: 1,
      skippedTicker: 'BBBB3',
      ranking: aRankingForSelection(),
    });

    expect(result.ok).toBe(true);
    const items = plan.tranche(1)?.recommendation?.items ?? [];
    expect(items.map((item) => item.ticker)).toEqual([
      'AAAA3',
      'BBBB3',
      'CCCC3',
      'DDDD3',
      'EEEE3',
      'FFFF3',
      'GGGG3',
    ]);
    const substitute = items[6];
    expect(substitute?.status).toBe('OPEN');
    expect(substitute?.substituteFor).toBe('BBBB3');
    expect(substitute?.suggestedQuantity).toBe(333);
    expect(plan.tranche(1)?.status).toBe('RECOMMENDED');
    expect(plan.confirmPurchase(confirmation({ ticker: 'GGGG3' })).ok).toBe(true);
  });

  it('DEV-03 refuses a substitute for an item that was not skipped or is already replaced', () => {
    const plan = aRecommendedPlan();
    const input = { trancheNumber: 1, skippedTicker: 'BBBB3', ranking: aRankingForSelection() };

    const notSkipped = plan.useSubstitute(input);
    markNotBought(plan, 'BBBB3');
    plan.useSubstitute(input);
    const twice = plan.useSubstitute(input);
    const pending = plan.useSubstitute({ ...input, trancheNumber: 2 });

    expect(notSkipped.ok || notSkipped.error.message).toBe(
      'Não há substituta para BBBB3 no ranking do lote 1',
    );
    expect(twice.ok || twice.error.code).toBe('PORTFOLIO_RECOMMENDATION_NOT_FOUND');
    expect(pending.ok || pending.error.code).toBe('PORTFOLIO_RECOMMENDATION_NOT_FOUND');
    expect(plan.tranche(1)?.recommendation?.items).toHaveLength(7);
  });

  it('DEV-04 creates the off-list position and records an off-list deviation', () => {
    const plan = aRecommendedPlan();

    const result = plan.addOffListPurchase(offListPurchase());

    expect(result.ok).toBe(true);
    const [position] = plan.activePositions;
    expect(position?.id).toBe('position-off');
    expect(position?.ticker).toBe('HHHH3');
    expect(position?.cnpj).toBe('cnpj-HHHH3');
    expect(position?.isOffList).toBe(true);
    expect(position?.quantity).toBe(330);
    expect(position?.plannedSaleDate.toString()).toBe('2028-01-05');
    const [deviation] = plan.deviations;
    expect(deviation?.kind).toBe('OFF_LIST');
    expect(deviation?.ticker).toBe('HHHH3');
    expect(plan.tranche(1)?.recommendation?.items).toHaveLength(6);
  });

  it('DEV-04 confirms a recommended ticker as a normal purchase, without a deviation', () => {
    const plan = aRecommendedPlan();

    const result = plan.addOffListPurchase(offListPurchase({ ticker: 'AAAA3' }));

    expect(result.ok).toBe(true);
    expect(plan.activePositions[0]?.isOffList).toBe(false);
    expect(plan.deviationCount).toBe(0);
  });

  it('DEV-04 refuses an off-list company already held or an invalid purchase', () => {
    const created = aPortfolioPlan();
    const plan = aRestoredPortfolioPlan({
      tranches: withRecommendationOnFirst(created),
      positions: [aPosition({ id: 'position-9', ticker: 'HHHH3', trancheNumber: 2 })],
    });

    const held = plan.addOffListPurchase(offListPurchase());
    const invalid = plan.addOffListPurchase(
      offListPurchase({ ticker: 'IIII3', purchase: aPurchase({ costs: decimal('-1') }) }),
    );
    const pending = plan.addOffListPurchase(offListPurchase({ trancheNumber: 2 }));

    expect(held.ok || held.error.message).toBe('HHHH3 já está na carteira');
    expect(invalid.ok || invalid.error.code).toBe('PORTFOLIO_INVALID_PURCHASE');
    expect(pending.ok || pending.error.code).toBe('PORTFOLIO_RECOMMENDATION_NOT_FOUND');
    expect(plan.deviationCount).toBe(0);
  });

  it('DEV-05 refuses a ticker that is not in the tranche ranking', () => {
    const plan = aRecommendedPlan();

    const result = plan.addOffListPurchase(offListPurchase({ ticker: 'XPTO3' }));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('PORTFOLIO_TICKER_NOT_IN_RANKING');
    expect(result.error.message).toBe('XPTO3 não está no ranking deste lote');
    expect(plan.activePositions).toEqual([]);
  });

  it('DEV-06 counts every registered deviation', () => {
    const plan = aRecommendedPlan();

    markNotBought(plan, 'BBBB3', 'deviation-1');
    markNotBought(plan, 'CCCC3', 'deviation-2');
    plan.addOffListPurchase(offListPurchase({ deviationId: 'deviation-3' }));

    expect(plan.deviationCount).toBe(3);
  });

  it('DEV-07 records portfolio.deviation-registered with plan, deviation, kind, ticker and tranche', () => {
    const plan = aRecommendedPlan();
    plan.pullEvents();

    markNotBought(plan, 'BBBB3');
    plan.addOffListPurchase(offListPurchase());

    expect(plan.pullEvents()).toEqual([
      new DeviationRegistered('plan-1', 'deviation-1', 'SKIPPED', 'BBBB3', 1),
      new PurchaseConfirmed('plan-1', 'position-off', 'HHHH3', '2027-01-05', '2028-01-05'),
      new DeviationRegistered('plan-1', 'deviation-off', 'OFF_LIST', 'HHHH3', 1),
    ]);
    expect(new DeviationRegistered('p', 'd', 'SKIPPED', 'T', 1).eventName).toBe(
      'portfolio.deviation-registered',
    );
  });

  it('restores deviations without recording events', () => {
    const plan = aRecommendedPlan();
    markNotBought(plan, 'BBBB3');

    const restored = aRestoredPortfolioPlan({
      tranches: plan.tranches,
      deviations: plan.deviations,
    });

    expect(restored.deviationCount).toBe(1);
    expect(restored.pullEvents()).toEqual([]);
  });
});
