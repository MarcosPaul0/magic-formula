import { describe, expect, it } from 'vitest';

import { aRecommendedPortfolioPlan } from '../../../../../../test/builders/portfolio-plan.builder.js';
import { aRankingForSelection } from '../../../../../../test/builders/ranking-for-selection.builder.js';
import { aTopSixRecommendation } from '../../../../../../test/builders/tranche-recommendation.builder.js';
import { FakeRankingProvider } from '../../../../../../test/fakes/fake-ranking.provider.js';
import { InMemoryPortfolioPlanRepository } from '../../../../../../test/fakes/in-memory-portfolio-plan.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { UseSubstituteUseCase } from './use-substitute.use-case.js';

function scenario() {
  const plans = new InMemoryPortfolioPlanRepository(
    aRecommendedPortfolioPlan(aTopSixRecommendation().withItemStatus('BBBB3', 'NOT_BOUGHT')),
  );
  const useCase = new UseSubstituteUseCase({
    plans,
    rankings: new FakeRankingProvider([aRankingForSelection()]),
    unitOfWork: new InlineUnitOfWork(),
  });
  return { plans, useCase };
}

describe('RF-CAR-07 UseSubstituteUseCase', () => {
  it('DEV-03 adds the substitute to the tranche recommendation, open for confirmation', async () => {
    const { plans, useCase } = scenario();

    const result = await useCase.execute({ trancheNumber: 1, skippedTicker: 'BBBB3' });

    expect(result).toEqual({
      ok: true,
      value: {
        ticker: 'GGGG3',
        name: 'Empresa GGGG3',
        finalPosition: 7,
        referencePrice: '10',
        priceDate: '2026-12-30',
        suggestedQuantity: 333,
        suggestedValue: '3330',
        status: 'OPEN',
        substituteFor: 'BBBB3',
      },
    });
    const items = (await plans.findCurrent())?.tranche(1)?.recommendation?.items ?? [];
    expect(
      items.map(({ ticker, status, substituteFor }) => [ticker, status, substituteFor]),
    ).toEqual([
      ['AAAA3', 'OPEN', undefined],
      ['BBBB3', 'NOT_BOUGHT', undefined],
      ['CCCC3', 'OPEN', undefined],
      ['DDDD3', 'OPEN', undefined],
      ['EEEE3', 'OPEN', undefined],
      ['FFFF3', 'OPEN', undefined],
      ['GGGG3', 'OPEN', 'BBBB3'],
    ]);
  });

  it('DEV-03 refuses a second substitute for the same skipped item', async () => {
    const { plans, useCase } = scenario();
    await useCase.execute({ trancheNumber: 1, skippedTicker: 'BBBB3' });

    const result = await useCase.execute({ trancheNumber: 1, skippedTicker: 'BBBB3' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_RECOMMENDATION_NOT_FOUND');
    expect((await plans.findCurrent())?.tranche(1)?.recommendation?.items).toHaveLength(7);
  });
});
