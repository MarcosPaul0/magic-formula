import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import { aRecommendedPortfolioPlan } from '../../../../../../test/builders/portfolio-plan.builder.js';
import { aRankingForSelection } from '../../../../../../test/builders/ranking-for-selection.builder.js';
import { decimal } from '../../../../../../test/builders/statement-facts.builder.js';
import { aTopSixRecommendation } from '../../../../../../test/builders/tranche-recommendation.builder.js';
import { FakeHolidayCalendarProvider } from '../../../../../../test/fakes/fake-holiday-calendar.provider.js';
import { FakeRankingProvider } from '../../../../../../test/fakes/fake-ranking.provider.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryDomainEventPublisher } from '../../../../../../test/fakes/in-memory-domain-event-publisher.js';
import { InMemoryPortfolioPlanRepository } from '../../../../../../test/fakes/in-memory-portfolio-plan.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { SequentialIdGenerator } from '../../../../../../test/fakes/sequential-id-generator.js';
import type { AddOffListPurchaseCommand } from './add-off-list-purchase.command.js';
import { AddOffListPurchaseUseCase } from './add-off-list-purchase.use-case.js';

const COMMAND: AddOffListPurchaseCommand = {
  trancheNumber: 1,
  ticker: 'HHHH3',
  purchaseDate: localDate('2027-01-05'),
  quantity: 300,
  averagePrice: decimal('10.20'),
  costs: decimal('1'),
};

function scenario() {
  const plans = new InMemoryPortfolioPlanRepository(
    aRecommendedPortfolioPlan(aTopSixRecommendation()),
  );
  const events = new InMemoryDomainEventPublisher();
  const useCase = new AddOffListPurchaseUseCase({
    plans,
    holidays: new FakeHolidayCalendarProvider(),
    rankings: new FakeRankingProvider([aRankingForSelection()]),
    ids: new SequentialIdGenerator('id'),
    clock: new FixedClock(localDate('2027-01-05')),
    unitOfWork: new InlineUnitOfWork(),
    events,
  });
  return { plans, events, useCase };
}

describe('RF-CAR-07 AddOffListPurchaseUseCase', () => {
  it('DEV-04 stores the off-list position and an off-list deviation', async () => {
    const { plans, useCase } = scenario();

    const result = await useCase.execute(COMMAND);

    expect(result).toEqual({
      ok: true,
      value: {
        id: 'id-001',
        trancheNumber: 1,
        ticker: 'HHHH3',
        purchaseDate: '2027-01-05',
        quantity: 300,
        averagePrice: '10.2',
        costs: '1',
        plannedSaleDate: '2028-01-05',
        isOffList: true,
      },
    });
    const stored = await plans.findCurrent();
    expect(stored?.activePositions.map(({ ticker, isOffList }) => [ticker, isOffList])).toEqual([
      ['HHHH3', true],
    ]);
    expect(stored?.deviations.map(({ id, kind, ticker }) => [id, kind, ticker])).toEqual([
      ['id-002', 'OFF_LIST', 'HHHH3'],
    ]);
  });

  it('DEV-07 publishes the purchase and the deviation after the commit', async () => {
    const { events, useCase } = scenario();

    await useCase.execute(COMMAND);

    expect(events.published).toEqual([
      {
        eventName: 'portfolio.purchase-confirmed',
        planId: 'plan-1',
        positionId: 'id-001',
        ticker: 'HHHH3',
        purchaseDate: '2027-01-05',
        plannedSaleDate: '2028-01-05',
      },
      {
        eventName: 'portfolio.deviation-registered',
        planId: 'plan-1',
        deviationId: 'id-002',
        kind: 'OFF_LIST',
        ticker: 'HHHH3',
        trancheNumber: 1,
      },
    ]);
  });

  it('DEV-05 refuses a ticker outside the tranche snapshot, storing nothing', async () => {
    const { plans, events, useCase } = scenario();

    const result = await useCase.execute({ ...COMMAND, ticker: 'ZZZZ3' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_TICKER_NOT_IN_RANKING');
    expect(result.error.message).toBe('ZZZZ3 não está no ranking deste lote');
    const stored = await plans.findCurrent();
    expect(stored?.activePositions).toEqual([]);
    expect(stored?.deviationCount).toBe(0);
    expect(events.published).toEqual([]);
  });
});
