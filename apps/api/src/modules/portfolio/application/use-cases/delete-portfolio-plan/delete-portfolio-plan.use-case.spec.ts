import { describe, expect, it } from 'vitest';

import {
  aPortfolioPlan,
  aPosition,
  aRestoredPortfolioPlan,
} from '../../../../../../test/builders/portfolio-plan.builder.js';
import { InMemoryPortfolioPlanRepository } from '../../../../../../test/fakes/in-memory-portfolio-plan.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { DeletePortfolioPlanUseCase } from './delete-portfolio-plan.use-case.js';

function deleteUseCase(plans: InMemoryPortfolioPlanRepository): DeletePortfolioPlanUseCase {
  return new DeletePortfolioPlanUseCase({ plans, unitOfWork: new InlineUnitOfWork() });
}

describe('RF-CAR-01 DeletePortfolioPlanUseCase', () => {
  it('PLN-12 deletes a plan without confirmed purchases', async () => {
    const plans = new InMemoryPortfolioPlanRepository(aPortfolioPlan());

    const result = await deleteUseCase(plans).execute();

    expect(result).toEqual({ ok: true, value: undefined });
    expect(await plans.findCurrent()).toBeUndefined();
  });

  it('PLN-13 refuses to delete a plan with a confirmed purchase and keeps it', async () => {
    const plans = new InMemoryPortfolioPlanRepository(
      aRestoredPortfolioPlan({ positions: [aPosition()] }),
    );

    const result = await deleteUseCase(plans).execute();

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_PLAN_HAS_PURCHASES_CONFLICT');
    expect((await plans.findCurrent())?.activePositions.map(({ ticker }) => ticker)).toEqual([
      'WEGE3',
    ]);
  });

  it('answers not found when there is no plan', async () => {
    const result = await deleteUseCase(new InMemoryPortfolioPlanRepository()).execute();

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_PLAN_NOT_FOUND');
  });
});
