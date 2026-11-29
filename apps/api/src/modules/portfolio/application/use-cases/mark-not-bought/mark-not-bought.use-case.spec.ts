import { describe, expect, it } from 'vitest';

import type { UnitOfWork } from '@mf/shared-kernel';

import { localDate } from '../../../../../../test/builders/dates.js';
import { aRecommendedPortfolioPlan } from '../../../../../../test/builders/portfolio-plan.builder.js';
import { aRankingForSelection } from '../../../../../../test/builders/ranking-for-selection.builder.js';
import { aTopSixRecommendation } from '../../../../../../test/builders/tranche-recommendation.builder.js';
import { FailingCommitUnitOfWork } from '../../../../../../test/fakes/failing-commit-unit-of-work.js';
import { FakeRankingProvider } from '../../../../../../test/fakes/fake-ranking.provider.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryDomainEventPublisher } from '../../../../../../test/fakes/in-memory-domain-event-publisher.js';
import { InMemoryPortfolioPlanRepository } from '../../../../../../test/fakes/in-memory-portfolio-plan.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { SequentialIdGenerator } from '../../../../../../test/fakes/sequential-id-generator.js';
import { MarkNotBoughtUseCase } from './mark-not-bought.use-case.js';

const NOW = new Date('2027-01-05T14:00:00.000Z');

function scenario(unitOfWork: UnitOfWork = new InlineUnitOfWork()) {
  const plans = new InMemoryPortfolioPlanRepository(
    aRecommendedPortfolioPlan(aTopSixRecommendation()),
  );
  const events = new InMemoryDomainEventPublisher();
  const useCase = new MarkNotBoughtUseCase({
    plans,
    rankings: new FakeRankingProvider([aRankingForSelection()]),
    ids: new SequentialIdGenerator('deviation'),
    clock: new FixedClock(localDate('2027-01-05'), NOW),
    unitOfWork,
    events,
  });
  return { plans, events, useCase };
}

describe('RF-CAR-07 MarkNotBoughtUseCase', () => {
  it('DEV-01 marks the item as not bought and stores a skipped deviation', async () => {
    const { plans, useCase } = scenario();

    await useCase.execute({ trancheNumber: 1, ticker: 'BBBB3' });

    const stored = await plans.findCurrent();
    expect(stored?.tranche(1)?.recommendation?.findItem('BBBB3')?.status).toBe('NOT_BOUGHT');
    expect(stored?.deviationCount).toBe(1);
    expect(
      stored?.deviations.map((deviation) => ({
        id: deviation.id,
        trancheNumber: deviation.trancheNumber,
        kind: deviation.kind,
        ticker: deviation.ticker,
        occurredAt: deviation.occurredAt.toISOString(),
      })),
    ).toEqual([
      {
        id: 'deviation-001',
        trancheNumber: 1,
        kind: 'SKIPPED',
        ticker: 'BBBB3',
        occurredAt: '2027-01-05T14:00:00.000Z',
      },
    ]);
  });

  it('DEV-02 offers the next company of the tranche ranking with its quantity', async () => {
    const { useCase } = scenario();

    const result = await useCase.execute({ trancheNumber: 1, ticker: 'BBBB3' });

    expect(result).toEqual({
      ok: true,
      value: {
        substitute: {
          ticker: 'GGGG3',
          name: 'Empresa GGGG3',
          finalPosition: 7,
          referencePrice: '10',
          priceDate: '2026-12-30',
          suggestedQuantity: 333,
          suggestedValue: '3330',
          status: 'OPEN',
          substituteFor: undefined,
        },
      },
    });
  });

  it('DEV-07 publishes portfolio.deviation-registered after the commit', async () => {
    const { events, useCase } = scenario();

    await useCase.execute({ trancheNumber: 1, ticker: 'BBBB3' });

    expect(events.published).toEqual([
      {
        eventName: 'portfolio.deviation-registered',
        planId: 'plan-1',
        deviationId: 'deviation-001',
        kind: 'SKIPPED',
        ticker: 'BBBB3',
        trancheNumber: 1,
      },
    ]);
  });

  it('DEV-07 publishes nothing when the commit fails', async () => {
    const { events, useCase } = scenario(new FailingCommitUnitOfWork());

    await expect(useCase.execute({ trancheNumber: 1, ticker: 'BBBB3' })).rejects.toThrow(
      'commit falhou',
    );

    expect(events.published).toEqual([]);
  });

  it('refuses a ticker that is not open in the recommendation, registering nothing', async () => {
    const { plans, events, useCase } = scenario();

    const result = await useCase.execute({ trancheNumber: 1, ticker: 'GGGG3' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_RECOMMENDATION_NOT_FOUND');
    expect((await plans.findCurrent())?.deviationCount).toBe(0);
    expect(events.published).toEqual([]);
  });

  it('answers not found for a tranche without recommendation', async () => {
    const { useCase } = scenario();

    const result = await useCase.execute({ trancheNumber: 2, ticker: 'BBBB3' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_RECOMMENDATION_NOT_FOUND');
  });
});
