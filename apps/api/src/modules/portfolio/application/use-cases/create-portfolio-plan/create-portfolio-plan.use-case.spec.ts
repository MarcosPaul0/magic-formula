import { beforeEach, describe, expect, it } from 'vitest';

import { Decimal } from '@mf/shared-kernel';

import { localDate } from '../../../../../../test/builders/dates.js';
import { aPortfolioPlan } from '../../../../../../test/builders/portfolio-plan.builder.js';
import { decimal } from '../../../../../../test/builders/statement-facts.builder.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryPortfolioPlanRepository } from '../../../../../../test/fakes/in-memory-portfolio-plan.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { SequentialIdGenerator } from '../../../../../../test/fakes/sequential-id-generator.js';
import type { CreatePortfolioPlanCommand } from './create-portfolio-plan.command.js';
import { CreatePortfolioPlanUseCase } from './create-portfolio-plan.use-case.js';

const TODAY = localDate('2027-01-04');
const NOW = new Date('2027-01-04T15:30:00.000Z');

const COMMAND: CreatePortfolioPlanCommand = {
  totalCapital: decimal('100000'),
  targetPortfolioSize: 30,
  trancheIntervalMonths: 2,
  startDate: undefined,
  taxRegime: 'BR',
  additionalContributionPerReplacement: Decimal.ZERO,
  keepIfStillTopRanked: true,
  allowFractionalShares: true,
  isAcknowledged: true,
};

describe('RF-CAR-01 CreatePortfolioPlanUseCase', () => {
  let plans: InMemoryPortfolioPlanRepository;
  let useCase: CreatePortfolioPlanUseCase;

  function createUseCase(): CreatePortfolioPlanUseCase {
    return new CreatePortfolioPlanUseCase({
      plans,
      ids: new SequentialIdGenerator('plan'),
      clock: new FixedClock(TODAY, NOW),
      unitOfWork: new InlineUnitOfWork(),
    });
  }

  beforeEach(() => {
    plans = new InMemoryPortfolioPlanRepository();
    useCase = createUseCase();
  });

  it('PLN-10 stores the plan with the acknowledgement time and its 5 tranches', async () => {
    const result = await useCase.execute(COMMAND);

    const stored = await plans.findCurrent();
    expect(result).toEqual({ ok: true, value: { planId: 'plan-001' } });
    expect(stored?.id).toBe('plan-001');
    expect(stored?.acknowledgedAt.toISOString()).toBe('2027-01-04T15:30:00.000Z');
    expect(stored?.settings.totalCapital.toString()).toBe('100000');
    expect(stored?.settings.targetPortfolioSize).toBe(30);
    expect(stored?.tranches.map((tranche) => tranche.size)).toEqual([6, 6, 6, 6, 6]);
  });

  it('PLN-01 starts the plan today when no start date is given', async () => {
    await useCase.execute(COMMAND);

    expect((await plans.findCurrent())?.settings.startDate.toString()).toBe('2027-01-04');
  });

  it('PLN-01 keeps the start date given', async () => {
    await useCase.execute({ ...COMMAND, startDate: localDate('2027-02-01') });

    expect((await plans.findCurrent())?.settings.startDate.toString()).toBe('2027-02-01');
  });

  it('PLN-11 refuses a second plan with the conflict message and keeps the first', async () => {
    plans = new InMemoryPortfolioPlanRepository(aPortfolioPlan());
    useCase = createUseCase();

    const result = await useCase.execute(COMMAND);

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_PLAN_EXISTS_CONFLICT');
    expect(result.error.message).toBe(
      'Já existe um plano de carteira. Exclua-o antes de criar outro',
    );
    expect((await plans.findCurrent())?.id).toBe('plan-1');
  });

  it('PLN-09 stores nothing without the acknowledgement', async () => {
    const result = await useCase.execute({ ...COMMAND, isAcknowledged: false });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_ACKNOWLEDGEMENT_REQUIRED');
    expect(await plans.findCurrent()).toBeUndefined();
  });

  it('PLN-03 stores nothing when the size is out of 20 to 30', async () => {
    const result = await useCase.execute({ ...COMMAND, targetPortfolioSize: 31 });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('PORTFOLIO_INVALID_SIZE');
    expect(await plans.findCurrent()).toBeUndefined();
  });

  it('PLN-06 refuses a start date before today', async () => {
    const result = await useCase.execute({ ...COMMAND, startDate: localDate('2027-01-03') });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.message).toBe('A data de início não pode ser anterior a hoje');
    expect(await plans.findCurrent()).toBeUndefined();
  });
});
