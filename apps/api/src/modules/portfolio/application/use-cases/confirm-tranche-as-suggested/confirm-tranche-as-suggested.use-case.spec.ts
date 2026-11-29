import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import { aRecommendedPortfolioPlan } from '../../../../../../test/builders/portfolio-plan.builder.js';
import { decimal } from '../../../../../../test/builders/statement-facts.builder.js';
import {
  aRecommendationItem,
  aTrancheRecommendation,
} from '../../../../../../test/builders/tranche-recommendation.builder.js';
import { FakeHolidayCalendarProvider } from '../../../../../../test/fakes/fake-holiday-calendar.provider.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryDomainEventPublisher } from '../../../../../../test/fakes/in-memory-domain-event-publisher.js';
import { InMemoryPortfolioPlanRepository } from '../../../../../../test/fakes/in-memory-portfolio-plan.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { SequentialIdGenerator } from '../../../../../../test/fakes/sequential-id-generator.js';
import { ConfirmTrancheAsSuggestedUseCase } from './confirm-tranche-as-suggested.use-case.js';

const RECOMMENDATION = aTrancheRecommendation({
  items: [
    aRecommendationItem({
      ticker: 'WEGE3',
      referencePrice: decimal('46.16'),
      suggestedQuantity: 72,
    }),
    aRecommendationItem({ ticker: 'AAAA3', referencePrice: decimal('10'), suggestedQuantity: 333 }),
    aRecommendationItem({ ticker: 'BBBB3', status: 'NOT_BOUGHT' }),
  ],
});

function scenario() {
  const plans = new InMemoryPortfolioPlanRepository(aRecommendedPortfolioPlan(RECOMMENDATION));
  const events = new InMemoryDomainEventPublisher();
  const useCase = new ConfirmTrancheAsSuggestedUseCase({
    plans,
    holidays: new FakeHolidayCalendarProvider(),
    ids: new SequentialIdGenerator('position'),
    clock: new FixedClock(localDate('2027-01-06')),
    unitOfWork: new InlineUnitOfWork(),
    events,
  });
  return { plans, events, useCase };
}

describe('RF-CAR-04 ConfirmTrancheAsSuggestedUseCase', () => {
  it('BUY-03 confirms every open item with today, the suggested quantity, the reference price and zero costs', async () => {
    const { plans, useCase } = scenario();

    const result = await useCase.execute({ trancheNumber: 1 });

    const expected = [
      {
        id: 'position-001',
        trancheNumber: 1,
        ticker: 'WEGE3',
        purchaseDate: '2027-01-06',
        quantity: 72,
        averagePrice: '46.16',
        costs: '0',
        plannedSaleDate: '2028-01-06',
        isOffList: false,
      },
      {
        id: 'position-002',
        trancheNumber: 1,
        ticker: 'AAAA3',
        purchaseDate: '2027-01-06',
        quantity: 333,
        averagePrice: '10',
        costs: '0',
        plannedSaleDate: '2028-01-06',
        isOffList: false,
      },
    ];
    expect(result).toEqual({ ok: true, value: expected });
    const stored = await plans.findCurrent();
    expect(
      stored?.activePositions.map((position) => [
        position.ticker,
        position.purchaseDate.toString(),
        position.quantity,
        position.averagePrice.toString(),
        position.costs.toString(),
      ]),
    ).toEqual([
      ['WEGE3', '2027-01-06', 72, '46.16', '0'],
      ['AAAA3', '2027-01-06', 333, '10', '0'],
    ]);
    expect(stored?.tranche(1)?.status).toBe('PURCHASED');
  });

  it('BUY-10 publishes one portfolio.purchase-confirmed per position after the commit', async () => {
    const { events, useCase } = scenario();

    await useCase.execute({ trancheNumber: 1 });

    expect(events.published).toEqual([
      {
        eventName: 'portfolio.purchase-confirmed',
        planId: 'plan-1',
        positionId: 'position-001',
        ticker: 'WEGE3',
        purchaseDate: '2027-01-06',
        plannedSaleDate: '2028-01-06',
      },
      {
        eventName: 'portfolio.purchase-confirmed',
        planId: 'plan-1',
        positionId: 'position-002',
        ticker: 'AAAA3',
        purchaseDate: '2027-01-06',
        plannedSaleDate: '2028-01-06',
      },
    ]);
  });

  it('answers not found for a tranche without recommendation', async () => {
    const { useCase } = scenario();

    const result = await useCase.execute({ trancheNumber: 2 });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_RECOMMENDATION_NOT_FOUND');
  });
});
