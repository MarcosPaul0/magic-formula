import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import {
  aPosition,
  aRecommendedPortfolioPlan,
} from '../../../../../../test/builders/portfolio-plan.builder.js';
import { decimal } from '../../../../../../test/builders/statement-facts.builder.js';
import { FakeHolidayCalendarProvider } from '../../../../../../test/fakes/fake-holiday-calendar.provider.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryPortfolioPlanRepository } from '../../../../../../test/fakes/in-memory-portfolio-plan.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import type { EditPurchaseCommand } from './edit-purchase.command.js';
import { EditPurchaseUseCase } from './edit-purchase.use-case.js';

const COMMAND: EditPurchaseCommand = {
  positionId: 'position-1',
  purchaseDate: localDate('2027-01-07'),
  quantity: 80,
  averagePrice: decimal('45.10'),
  costs: decimal('2.50'),
};

function scenario() {
  const plans = new InMemoryPortfolioPlanRepository(
    aRecommendedPortfolioPlan(undefined, { positions: [aPosition()] }),
  );
  const useCase = new EditPurchaseUseCase({
    plans,
    holidays: new FakeHolidayCalendarProvider(),
    clock: new FixedClock(localDate('2027-01-08')),
    unitOfWork: new InlineUnitOfWork(),
  });
  return { plans, useCase };
}

describe('RF-CAR-04 EditPurchaseUseCase', () => {
  it('BUY-04 stores the new values and recalculates the planned sale date', async () => {
    const { plans, useCase } = scenario();

    const result = await useCase.execute(COMMAND);

    expect(result).toEqual({
      ok: true,
      value: {
        id: 'position-1',
        trancheNumber: 1,
        ticker: 'WEGE3',
        purchaseDate: '2027-01-07',
        quantity: 80,
        averagePrice: '45.1',
        costs: '2.5',
        plannedSaleDate: '2028-01-07',
        isOffList: false,
      },
    });
    const [stored] = (await plans.findCurrent())?.activePositions ?? [];
    expect(stored?.quantity).toBe(80);
    expect(stored?.averagePrice.toString()).toBe('45.1');
    expect(stored?.plannedSaleDate.toString()).toBe('2028-01-07');
  });

  it('BUY-05 keeps the stored values when the quantity is not positive', async () => {
    const { plans, useCase } = scenario();

    const result = await useCase.execute({ ...COMMAND, quantity: 0 });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_INVALID_PURCHASE');
    expect((await plans.findCurrent())?.activePositions[0]?.quantity).toBe(100);
  });

  it('answers not found for a position the plan does not have', async () => {
    const { useCase } = scenario();

    const result = await useCase.execute({ ...COMMAND, positionId: 'position-9' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_POSITION_NOT_FOUND');
  });
});
