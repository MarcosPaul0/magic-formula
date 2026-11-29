import { beforeEach, describe, expect, it } from 'vitest';

import type { UnitOfWork } from '@mf/shared-kernel';

import { localDate } from '../../../../../../test/builders/dates.js';
import {
  aPosition,
  aRecommendedPortfolioPlan,
} from '../../../../../../test/builders/portfolio-plan.builder.js';
import { decimal } from '../../../../../../test/builders/statement-facts.builder.js';
import { FailingCommitUnitOfWork } from '../../../../../../test/fakes/failing-commit-unit-of-work.js';
import { FakeHolidayCalendarProvider } from '../../../../../../test/fakes/fake-holiday-calendar.provider.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryDomainEventPublisher } from '../../../../../../test/fakes/in-memory-domain-event-publisher.js';
import { InMemoryPortfolioPlanRepository } from '../../../../../../test/fakes/in-memory-portfolio-plan.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { SequentialIdGenerator } from '../../../../../../test/fakes/sequential-id-generator.js';
import type { ConfirmPurchaseCommand } from './confirm-purchase.command.js';
import { ConfirmPurchaseUseCase } from './confirm-purchase.use-case.js';

const COMMAND: ConfirmPurchaseCommand = {
  trancheNumber: 1,
  ticker: 'WEGE3',
  purchaseDate: localDate('2027-01-05'),
  quantity: 70,
  averagePrice: decimal('46.50'),
  costs: decimal('4.90'),
};

describe('RF-CAR-04 ConfirmPurchaseUseCase', () => {
  let plans: InMemoryPortfolioPlanRepository;
  let events: InMemoryDomainEventPublisher;

  function confirmUseCase(unitOfWork: UnitOfWork = new InlineUnitOfWork()): ConfirmPurchaseUseCase {
    return new ConfirmPurchaseUseCase({
      plans,
      holidays: new FakeHolidayCalendarProvider(),
      ids: new SequentialIdGenerator('position'),
      clock: new FixedClock(localDate('2027-01-06')),
      unitOfWork,
      events,
    });
  }

  beforeEach(() => {
    plans = new InMemoryPortfolioPlanRepository(aRecommendedPortfolioPlan());
    events = new InMemoryDomainEventPublisher();
  });

  it('BUY-01 stores the active position with the values given and the planned sale date', async () => {
    const result = await confirmUseCase().execute(COMMAND);

    const expected = {
      id: 'position-001',
      trancheNumber: 1,
      ticker: 'WEGE3',
      purchaseDate: '2027-01-05',
      quantity: 70,
      averagePrice: '46.5',
      costs: '4.9',
      plannedSaleDate: '2028-01-05',
      isOffList: false,
    };
    expect(result).toEqual({ ok: true, value: expected });
    const stored = (await plans.findCurrent())?.activePositions ?? [];
    expect(stored.map((position) => [position.id, position.quantity])).toEqual([
      ['position-001', 70],
    ]);
    expect(stored[0]?.plannedSaleDate.toString()).toBe('2028-01-05');
  });

  it('BUY-10 publishes portfolio.purchase-confirmed with plan, position, ticker and dates', async () => {
    await confirmUseCase().execute(COMMAND);

    expect(events.published).toEqual([
      {
        eventName: 'portfolio.purchase-confirmed',
        planId: 'plan-1',
        positionId: 'position-001',
        ticker: 'WEGE3',
        purchaseDate: '2027-01-05',
        plannedSaleDate: '2028-01-05',
      },
    ]);
  });

  it('BUY-10 publishes nothing when the commit fails', async () => {
    await expect(confirmUseCase(new FailingCommitUnitOfWork()).execute(COMMAND)).rejects.toThrow(
      'commit falhou',
    );

    expect(events.published).toEqual([]);
  });

  it('BUY-08 refuses a company already held, publishing and storing nothing', async () => {
    plans = new InMemoryPortfolioPlanRepository(
      aRecommendedPortfolioPlan(undefined, { positions: [aPosition()] }),
    );

    const result = await confirmUseCase().execute(COMMAND);

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_ALREADY_HELD_CONFLICT');
    expect(result.error.message).toBe('WEGE3 já está na carteira');
    expect(events.published).toEqual([]);
    expect((await plans.findCurrent())?.activePositions.map(({ id }) => id)).toEqual([
      'position-1',
    ]);
  });

  it('BUY-05 refuses a purchase dated after today', async () => {
    const result = await confirmUseCase().execute({
      ...COMMAND,
      purchaseDate: localDate('2027-01-07'),
    });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_INVALID_PURCHASE');
    expect(result.error.details).toEqual({ field: 'purchaseDate' });
    expect((await plans.findCurrent())?.activePositions).toEqual([]);
  });

  it('answers not found without a plan', async () => {
    plans = new InMemoryPortfolioPlanRepository();

    const result = await confirmUseCase().execute(COMMAND);

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_PLAN_NOT_FOUND');
  });
});
