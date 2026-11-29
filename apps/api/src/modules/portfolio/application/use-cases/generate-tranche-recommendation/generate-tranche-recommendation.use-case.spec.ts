import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import { aPlanSettings } from '../../../../../../test/builders/plan-settings.builder.js';
import { aPortfolioPlan } from '../../../../../../test/builders/portfolio-plan.builder.js';
import { aRankingForSelection } from '../../../../../../test/builders/ranking-for-selection.builder.js';
import { FakeHolidayCalendarProvider } from '../../../../../../test/fakes/fake-holiday-calendar.provider.js';
import { FakeRankingProvider } from '../../../../../../test/fakes/fake-ranking.provider.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryPortfolioPlanRepository } from '../../../../../../test/fakes/in-memory-portfolio-plan.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import type { PortfolioPlan } from '../../../domain/model/portfolio-plan.aggregate.js';
import type { RankingForSelection } from '../../../domain/value-objects/ranking-for-selection.vo.js';
import { GenerateTrancheRecommendationUseCase } from './generate-tranche-recommendation.use-case.js';

const RANKINGS: readonly RankingForSelection[] = [
  aRankingForSelection({ snapshotId: 'snapshot-dec-23', asOf: localDate('2026-12-23') }),
  aRankingForSelection({ snapshotId: 'snapshot-jan-04', asOf: localDate('2027-01-04') }),
  aRankingForSelection({ snapshotId: 'snapshot-jan-15', asOf: localDate('2027-01-15') }),
];

interface Scenario {
  readonly plans: InMemoryPortfolioPlanRepository;
  readonly rankings: FakeRankingProvider;
  readonly useCase: GenerateTrancheRecommendationUseCase;
}

function scenario(options: {
  readonly today: string;
  readonly plan?: PortfolioPlan | undefined;
  readonly rankings?: readonly RankingForSelection[];
}): Scenario {
  const plans = new InMemoryPortfolioPlanRepository(options.plan);
  const rankings = new FakeRankingProvider(options.rankings ?? RANKINGS);
  const useCase = new GenerateTrancheRecommendationUseCase({
    plans,
    holidays: new FakeHolidayCalendarProvider(),
    rankings,
    clock: new FixedClock(localDate(options.today)),
    unitOfWork: new InlineUnitOfWork(),
  });
  return { plans, rankings, useCase };
}

async function storedRecommendation(plans: InMemoryPortfolioPlanRepository, trancheNumber = 1) {
  return (await plans.findCurrent())?.tranche(trancheNumber)?.recommendation;
}

describe('RF-CAR-03 GenerateTrancheRecommendationUseCase', () => {
  it('REC-01 asks for the ranking of today when today is before the tranche date', async () => {
    const { plans, rankings, useCase } = scenario({ today: '2026-12-28', plan: aPortfolioPlan() });

    const result = await useCase.execute({ trancheNumber: 1 });

    expect(rankings.requestedDates).toEqual(['2026-12-28']);
    expect(result).toEqual({
      ok: true,
      value: { trancheNumber: 1, snapshotId: 'snapshot-dec-23' },
    });
    const stored = await storedRecommendation(plans);
    expect(stored?.snapshotId).toBe('snapshot-dec-23');
    expect(stored?.rankingAsOf.toString()).toBe('2026-12-23');
  });

  it('REC-01 asks for the ranking of the tranche date when today is after it', async () => {
    const { plans, rankings, useCase } = scenario({ today: '2027-01-15', plan: aPortfolioPlan() });

    await useCase.execute({ trancheNumber: 1 });

    expect(rankings.requestedDates).toEqual(['2027-01-04']);
    expect((await storedRecommendation(plans))?.snapshotId).toBe('snapshot-jan-04');
  });

  it('REC-01 uses the tranche date moved to the next B3 business day', async () => {
    const plan = aPortfolioPlan(aPlanSettings({ startDate: localDate('2027-01-01') }));
    const { plans, rankings, useCase } = scenario({ today: '2027-01-15', plan });

    await useCase.execute({ trancheNumber: 1 });

    expect(rankings.requestedDates).toEqual(['2027-01-04']);
    const stored = await storedRecommendation(plans);
    expect(stored?.snapshotId).toBe('snapshot-jan-04');
    expect(stored?.adjustedDate.toString()).toBe('2027-01-04');
  });

  it('REC-02 stores the first 6 eligible companies of the ranking with their quantities', async () => {
    const { plans, useCase } = scenario({ today: '2027-01-04', plan: aPortfolioPlan() });

    await useCase.execute({ trancheNumber: 1 });

    const items = (await storedRecommendation(plans))?.items ?? [];
    expect(items.map(({ ticker, suggestedQuantity }) => [ticker, suggestedQuantity])).toEqual([
      ['AAAA3', 333],
      ['BBBB3', 333],
      ['CCCC3', 333],
      ['DDDD3', 333],
      ['EEEE3', 333],
      ['FFFF3', 333],
    ]);
  });

  it('REC-10 refuses with the import message when there is no session up to the date', async () => {
    const { plans, useCase } = scenario({
      today: '2027-01-04',
      plan: aPortfolioPlan(),
      rankings: [],
    });

    const result = await useCase.execute({ trancheNumber: 1 });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_NO_QUOTES');
    expect(result.error.message).toBe('Importe as cotações da B3 antes de gerar a recomendação');
    expect(await storedRecommendation(plans)).toBeUndefined();
  });

  it('REC-11 refuses a tranche that is not the next pending one', async () => {
    const { plans, useCase } = scenario({ today: '2027-03-04', plan: aPortfolioPlan() });

    const result = await useCase.execute({ trancheNumber: 2 });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_TRANCHE_OUT_OF_ORDER_CONFLICT');
    expect(result.error.message).toBe('Gere primeiro o lote 1');
    expect(await storedRecommendation(plans, 2)).toBeUndefined();
  });

  it('REC-13 replaces the recommendation with one from a newer ranking', async () => {
    const early = scenario({ today: '2026-12-28', plan: aPortfolioPlan() });
    await early.useCase.execute({ trancheNumber: 1 });
    const beforeRegeneration = (await storedRecommendation(early.plans))?.snapshotId;
    const later = scenario({ today: '2027-01-15', plan: await early.plans.findCurrent() });

    const result = await later.useCase.execute({ trancheNumber: 1 });

    expect(result).toEqual({
      ok: true,
      value: { trancheNumber: 1, snapshotId: 'snapshot-jan-04' },
    });
    expect(beforeRegeneration).toBe('snapshot-dec-23');
    expect((await storedRecommendation(later.plans))?.snapshotId).toBe('snapshot-jan-04');
  });

  it('answers not found without a plan', async () => {
    const { useCase } = scenario({ today: '2027-01-04', plan: undefined });

    const result = await useCase.execute({ trancheNumber: 1 });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_PLAN_NOT_FOUND');
  });

  it('answers not found for a tranche the plan does not have', async () => {
    const { useCase } = scenario({ today: '2027-01-04', plan: aPortfolioPlan() });

    const result = await useCase.execute({ trancheNumber: 9 });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_TRANCHE_NOT_FOUND');
  });
});
