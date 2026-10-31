import { describe, expect, it } from 'vitest';

import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import {
  type ScreeningParameterName,
  ScreeningParameters,
  type ScreeningParametersInput,
} from './screening-parameters.vo.js';

const VALID_INPUT: ScreeningParametersInput = {
  minDailyLiquidity: decimal('2000000'),
  liquidityWindowSessions: 21,
  minMarketCap: decimal('300000000'),
  maxStatementAgeDays: 100,
  recentResultsDays: 10,
  blockRecentResults: false,
  floorNegativeWorkingCapital: false,
  includeLeasesInDebt: true,
  includeMinorityInterestInEv: true,
  maxSessionsWithoutTrade: 3,
  excludeJudicialRecovery: false,
  excludedSectors: ['UTILITIES'],
};

function errorOf(overrides: Partial<ScreeningParametersInput>) {
  const result = ScreeningParameters.create({ ...VALID_INPUT, ...overrides });
  if (result.ok) throw new Error('esperava um erro de faixa');
  return result.error;
}

describe('RF-CFG-01 ScreeningParameters', () => {
  it('CFG-01 keeps the twelve parameters it receives', () => {
    const result = ScreeningParameters.create(VALID_INPUT);

    if (!result.ok) throw result.error;
    const parameters = result.value;
    expect(parameters.minDailyLiquidity.toString()).toBe('2000000');
    expect(parameters.liquidityWindowSessions).toBe(21);
    expect(parameters.minMarketCap.toString()).toBe('300000000');
    expect(parameters.maxStatementAgeDays).toBe(100);
    expect(parameters.recentResultsDays).toBe(10);
    expect(parameters.blockRecentResults).toBe(false);
    expect(parameters.floorNegativeWorkingCapital).toBe(false);
    expect(parameters.includeLeasesInDebt).toBe(true);
    expect(parameters.includeMinorityInterestInEv).toBe(true);
    expect(parameters.maxSessionsWithoutTrade).toBe(3);
    expect(parameters.excludeJudicialRecovery).toBe(false);
    expect(parameters.excludedSectors).toEqual(['UTILITIES']);
  });

  it('CFG-01 stores the excluded sectors without repetition and in a fixed order', () => {
    const result = ScreeningParameters.create({
      ...VALID_INPUT,
      excludedSectors: ['UTILITIES', 'FINANCIAL', 'UTILITIES'],
    });

    if (!result.ok) throw result.error;
    expect(result.value.excludedSectors).toEqual(['FINANCIAL', 'UTILITIES']);
  });

  it('CFG-01 accepts reincluding every sector', () => {
    const result = ScreeningParameters.create({ ...VALID_INPUT, excludedSectors: [] });

    if (!result.ok) throw result.error;
    expect(result.value.excludedSectors).toEqual([]);
  });

  it('CFG-02 defaults to the values of the requirements document', () => {
    const defaults = ScreeningParameters.DEFAULTS;

    expect(defaults.minDailyLiquidity.toString()).toBe('1000000');
    expect(defaults.liquidityWindowSessions).toBe(42);
    expect(defaults.minMarketCap.toString()).toBe('1000000000');
    expect(defaults.maxStatementAgeDays).toBe(200);
    expect(defaults.recentResultsDays).toBe(7);
    expect(defaults.blockRecentResults).toBe(true);
    expect(defaults.floorNegativeWorkingCapital).toBe(true);
    expect(defaults.includeLeasesInDebt).toBe(false);
    expect(defaults.includeMinorityInterestInEv).toBe(false);
    expect(defaults.maxSessionsWithoutTrade).toBe(5);
    expect(defaults.excludeJudicialRecovery).toBe(true);
    expect(defaults.excludedSectors).toEqual(['FINANCIAL', 'UTILITIES']);
  });

  it.each([
    ['liquidityWindowSessions', 0],
    ['liquidityWindowSessions', 253],
    ['liquidityWindowSessions', 1.5],
    ['maxStatementAgeDays', 0],
    ['maxStatementAgeDays', 731],
    ['recentResultsDays', -1],
    ['recentResultsDays', 61],
    ['maxSessionsWithoutTrade', -1],
    ['maxSessionsWithoutTrade', 43],
  ] as const)('CFG-03 refuses %s = %d', (parameter, value) => {
    const error = errorOf({ [parameter]: value });

    expect(error.code).toBe('SCREENING_INVALID_PARAMETERS');
    expect(error.details).toEqual({
      parameter,
      range: ScreeningParameters.DESCRIPTIONS[parameter].rangeDescription,
    });
  });

  it.each([
    ['liquidityWindowSessions', 1],
    ['liquidityWindowSessions', 252],
    ['maxStatementAgeDays', 1],
    ['maxStatementAgeDays', 730],
    ['recentResultsDays', 0],
    ['recentResultsDays', 60],
    ['maxSessionsWithoutTrade', 0],
    ['maxSessionsWithoutTrade', 42],
  ] as const)('CFG-03 accepts the limit %s = %d', (parameter, value) => {
    const result = ScreeningParameters.create({ ...VALID_INPUT, [parameter]: value });

    expect(result.ok).toBe(true);
  });

  it.each(['minDailyLiquidity', 'minMarketCap'] as const)(
    'CFG-03 refuses a negative %s and accepts zero',
    (parameter) => {
      const error = errorOf({ [parameter]: decimal('-0.01') });
      const zero = ScreeningParameters.create({ ...VALID_INPUT, [parameter]: decimal('0') });

      expect(error.details).toEqual({ parameter, range: 'a partir de R$ 0' });
      expect(zero.ok).toBe(true);
    },
  );

  it('CFG-03 refuses a sector outside the two groups', () => {
    const error = errorOf({ excludedSectors: ['FINANCIAL', 'HEALTH'] });

    expect(error.details).toEqual({
      parameter: 'excludedSectors',
      range: 'Financeiro, Utilidade Pública ou nenhum',
    });
  });

  it('CFG-03 says in pt-BR which range is allowed', () => {
    const error = errorOf({ liquidityWindowSessions: 300 });

    expect(error.message).toBe(
      'Valor inválido para Janela de liquidez. Faixa permitida: de 1 a 252 pregões.',
    );
  });

  it.each<[ScreeningParameterName, string, string, 'Livro' | 'Adaptação B3']>([
    ['minDailyLiquidity', 'R$ 1.000.000/dia', 'a partir de R$ 0', 'Adaptação B3'],
    ['liquidityWindowSessions', '42 pregões', 'de 1 a 252 pregões', 'Adaptação B3'],
    ['minMarketCap', 'R$ 1.000.000.000', 'a partir de R$ 0', 'Adaptação B3'],
    ['maxStatementAgeDays', '200 dias', 'de 1 a 730 dias', 'Livro'],
    ['recentResultsDays', '7 dias', 'de 0 a 60 dias', 'Livro'],
    ['blockRecentResults', 'Ligado', 'ligado ou desligado', 'Livro'],
    ['floorNegativeWorkingCapital', 'Ligado', 'ligado ou desligado', 'Adaptação B3'],
    ['includeLeasesInDebt', 'Desligado', 'ligado ou desligado', 'Adaptação B3'],
    ['includeMinorityInterestInEv', 'Desligado', 'ligado ou desligado', 'Adaptação B3'],
    ['maxSessionsWithoutTrade', '5 pregões', 'de 0 a 42 pregões', 'Adaptação B3'],
    ['excludeJudicialRecovery', 'Ligado', 'ligado ou desligado', 'Adaptação B3'],
    [
      'excludedSectors',
      'Financeiro e Utilidade Pública',
      'Financeiro, Utilidade Pública ou nenhum',
      'Livro',
    ],
  ])('CFG-10 describes %s', (parameter, defaultDescription, rangeDescription, reference) => {
    const description = ScreeningParameters.DESCRIPTIONS[parameter];

    expect(description.defaultDescription).toBe(defaultDescription);
    expect(description.rangeDescription).toBe(rangeDescription);
    expect(description.reference).toBe(reference);
    expect(description.label).not.toBe('');
  });
});
