import { beforeEach, describe, expect, it } from 'vitest';

import { aCompanyFacts } from '../../../../../../test/builders/company-facts.builder.js';
import { localDate } from '../../../../../../test/builders/dates.js';
import { decimal } from '../../../../../../test/builders/statement-facts.builder.js';
import { aTickerFacts } from '../../../../../../test/builders/universe-candidate.builder.js';
import { FakeFundamentalsProvider } from '../../../../../../test/fakes/fake-fundamentals.provider.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { FixedStopwatch } from '../../../../../../test/fakes/fixed-stopwatch.js';
import { InMemoryScreeningLogger } from '../../../../../../test/fakes/in-memory-screening.logger.js';
import { InMemoryScreeningParametersRepository } from '../../../../../../test/fakes/in-memory-screening-parameters.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { GetScreeningParametersHandler } from '../../queries/get-screening-parameters/get-screening-parameters.handler.js';
import { GetUniverseHandler } from '../../queries/get-universe/get-universe.handler.js';
import { RestoreScreeningParametersUseCase } from '../restore-screening-parameters/restore-screening-parameters.use-case.js';
import type { SaveScreeningParametersCommand } from './save-screening-parameters.command.js';
import { SaveScreeningParametersUseCase } from './save-screening-parameters.use-case.js';

const AS_OF = localDate('2026-10-30');

const VALID_COMMAND: SaveScreeningParametersCommand = {
  minDailyLiquidity: '250000.50',
  liquidityWindowSessions: 21,
  minMarketCap: '300000000',
  maxStatementAgeDays: 400,
  recentResultsDays: 3,
  blockRecentResults: false,
  floorNegativeWorkingCapital: false,
  includeLeasesInDebt: true,
  includeMinorityInterestInEv: true,
  maxSessionsWithoutTrade: 2,
  excludeJudicialRecovery: false,
  excludedSectors: ['UTILITIES'],
};

const BANK = aCompanyFacts({
  cnpj: '60872504000123',
  name: 'Banco SA',
  b3EconomicSector: 'Financeiro',
  tickers: [aTickerFacts({ ticker: 'BANC4', lastClose: decimal('10000000') })],
});

describe('RF-CFG-01 screening parameters use cases', () => {
  let repository: InMemoryScreeningParametersRepository;
  let save: SaveScreeningParametersUseCase;
  let restore: RestoreScreeningParametersUseCase;
  let read: GetScreeningParametersHandler;
  let universe: GetUniverseHandler;

  beforeEach(() => {
    repository = new InMemoryScreeningParametersRepository();
    const unitOfWork = new InlineUnitOfWork();
    save = new SaveScreeningParametersUseCase(repository, unitOfWork);
    restore = new RestoreScreeningParametersUseCase(repository, unitOfWork);
    read = new GetScreeningParametersHandler(repository);
    universe = new GetUniverseHandler({
      fundamentals: new FakeFundamentalsProvider([BANK], AS_OF),
      parameters: repository,
      clock: new FixedClock(AS_OF),
      logger: new InMemoryScreeningLogger(),
      stopwatch: new FixedStopwatch(1),
    });
  });

  it('CFG-04 makes the next universe read use the saved values, without importing data', async () => {
    const before = await universe.execute({ asOf: AS_OF });

    await save.execute({ ...VALID_COMMAND, excludedSectors: ['UTILITIES'] });
    const after = await universe.execute({ asOf: AS_OF });

    if (!before.ok || !after.ok) throw new Error('deveria calcular');
    expect(before.value.excluded.map(({ reasonCode }) => reasonCode)).toEqual(['setor_financeiro']);
    expect(before.value.eligible).toEqual([]);
    expect(after.value.excluded).toEqual([]);
    expect(after.value.eligible.map(({ ticker }) => ticker)).toEqual(['BANC4']);
  });

  it('saves every value and returns them', async () => {
    const result = await save.execute(VALID_COMMAND);

    const stored = await read.execute();
    if (!result.ok) throw result.error;
    const expected = {
      minDailyLiquidity: '250000.5',
      liquidityWindowSessions: 21,
      minMarketCap: '300000000',
      maxStatementAgeDays: 400,
      recentResultsDays: 3,
      blockRecentResults: false,
      floorNegativeWorkingCapital: false,
      includeLeasesInDebt: true,
      includeMinorityInterestInEv: true,
      maxSessionsWithoutTrade: 2,
      excludeJudicialRecovery: false,
      excludedSectors: ['UTILITIES'],
    };
    expect(result.value.values).toEqual(expected);
    expect(stored.values).toEqual(expected);
  });

  it('CFG-03 saves nothing when a value is out of range, and names the range', async () => {
    await save.execute(VALID_COMMAND);

    const result = await save.execute({
      ...VALID_COMMAND,
      minMarketCap: '1',
      recentResultsDays: 61,
    });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('SCREENING_INVALID_PARAMETERS');
    expect(result.error.message).toBe(
      'Valor inválido para Dias de resultado recente. Faixa permitida: de 0 a 60 dias.',
    );
    const stored = await read.execute();
    expect(stored.values.minMarketCap).toBe('300000000');
    expect(stored.values.recentResultsDays).toBe(3);
  });

  it.each([
    ['minDailyLiquidity', { minDailyLiquidity: 'abc' }],
    ['minMarketCap', { minMarketCap: 'abc' }],
  ])('refuses a %s that is not a decimal, saving nothing', async (_, overrides) => {
    const result = await save.execute({ ...VALID_COMMAND, ...overrides });

    expect(result.ok).toBe(false);
    expect((await read.execute()).values.minDailyLiquidity).toBe('1000000');
  });

  it('CFG-07 restores every default value', async () => {
    await save.execute(VALID_COMMAND);

    const restored = await restore.execute();

    const expected = {
      minDailyLiquidity: '1000000',
      liquidityWindowSessions: 42,
      minMarketCap: '1000000000',
      maxStatementAgeDays: 200,
      recentResultsDays: 7,
      blockRecentResults: true,
      floorNegativeWorkingCapital: true,
      includeLeasesInDebt: false,
      includeMinorityInterestInEv: false,
      maxSessionsWithoutTrade: 5,
      excludeJudicialRecovery: true,
      excludedSectors: ['FINANCIAL', 'UTILITIES'],
    };
    expect(restored.values).toEqual(expected);
    expect((await read.execute()).values).toEqual(expected);
  });

  it('CFG-10 describes each parameter with its default, range and reference', async () => {
    await save.execute(VALID_COMMAND);

    const { parameters } = await read.execute();

    expect(parameters).toHaveLength(12);
    expect(parameters[0]).toEqual({
      name: 'minDailyLiquidity',
      label: 'Liquidez mínima diária',
      defaultValue: '1000000',
      defaultDescription: 'R$ 1.000.000/dia',
      rangeDescription: 'a partir de R$ 0',
      reference: 'Adaptação B3',
    });
    expect(parameters.find(({ name }) => name === 'excludedSectors')).toEqual({
      name: 'excludedSectors',
      label: 'Setores excluídos',
      defaultValue: ['FINANCIAL', 'UTILITIES'],
      defaultDescription: 'Financeiro e Utilidade Pública',
      rangeDescription: 'Financeiro, Utilidade Pública ou nenhum',
      reference: 'Livro',
    });
  });
});
