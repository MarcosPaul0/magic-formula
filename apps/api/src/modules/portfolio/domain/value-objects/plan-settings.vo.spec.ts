import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import { aPlanSettingsInput } from '../../../../../test/builders/plan-settings.builder.js';
import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import { PlanSettings } from './plan-settings.vo.js';

const TODAY = localDate('2027-01-04');

describe('RF-CAR-01 PlanSettings', () => {
  it('PLN-03 rejects 19 and 31 stocks with the book message', () => {
    for (const size of [19, 31]) {
      const result = PlanSettings.create(aPlanSettingsInput({ targetPortfolioSize: size }), TODAY);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('PORTFOLIO_INVALID_SIZE');
      expect(result.error.message).toBe(
        'Tamanho da carteira deve estar entre 20 e 30 ações (livro p. 102)',
      );
    }
  });

  it('PLN-03 rejects a non-integer number of stocks', () => {
    const result = PlanSettings.create(aPlanSettingsInput({ targetPortfolioSize: 25.5 }), TODAY);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('PORTFOLIO_INVALID_SIZE');
  });

  it('PLN-03 accepts the bounds 20 and 30', () => {
    const smallest = PlanSettings.create(aPlanSettingsInput({ targetPortfolioSize: 20 }), TODAY);
    const largest = PlanSettings.create(aPlanSettingsInput({ targetPortfolioSize: 30 }), TODAY);

    expect(smallest.ok && smallest.value.targetPortfolioSize).toBe(20);
    expect(largest.ok && largest.value.targetPortfolioSize).toBe(30);
  });

  it('PLN-04 rejects 29 and 30 stocks every 3 months with the book message', () => {
    for (const size of [29, 30]) {
      const result = PlanSettings.create(
        aPlanSettingsInput({ targetPortfolioSize: size, trancheIntervalMonths: 3 }),
        TODAY,
      );

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('PORTFOLIO_INVALID_COMBINATION');
      expect(result.error.message).toBe(
        'Com 29 ou 30 ações a cada 3 meses, o 5º lote cairia no mês 12. ' +
          'Use intervalo de 2 meses ou até 28 ações (livro p. 104)',
      );
    }
  });

  it('PLN-04 accepts 28 stocks every 3 months, the book example', () => {
    const result = PlanSettings.create(
      aPlanSettingsInput({ targetPortfolioSize: 28, trancheIntervalMonths: 3 }),
      TODAY,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.trancheCount).toBe(4);
    expect(result.value.trancheIntervalMonths).toBe(3);
  });

  it('rejects an interval other than 2 or 3 months', () => {
    const result = PlanSettings.create(aPlanSettingsInput({ trancheIntervalMonths: 4 }), TODAY);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('PORTFOLIO_INVALID_PLAN_SETTINGS');
    expect(result.error.details).toEqual({ field: 'trancheIntervalMonths' });
    expect(result.error.message).toBe(
      'Intervalo entre lotes deve ser de 2 ou 3 meses (livro p. 104)',
    );
  });

  it('PLN-05 rejects a zero or negative total capital on the capital field', () => {
    for (const capital of ['0', '-1']) {
      const result = PlanSettings.create(
        aPlanSettingsInput({ totalCapital: decimal(capital) }),
        TODAY,
      );

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('PORTFOLIO_INVALID_PLAN_SETTINGS');
      expect(result.error.details).toEqual({ field: 'totalCapital' });
      expect(result.error.message).toBe('O capital total deve ser maior que zero');
    }
  });

  it('PLN-05 rejects a negative additional contribution on its field', () => {
    const result = PlanSettings.create(
      aPlanSettingsInput({ additionalContributionPerReplacement: decimal('-0.01') }),
      TODAY,
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.details).toEqual({ field: 'additionalContributionPerReplacement' });
    expect(result.error.message).toBe('O aporte adicional por reposição não pode ser negativo');
  });

  it('PLN-06 rejects a start date before today', () => {
    const result = PlanSettings.create(
      aPlanSettingsInput({ startDate: localDate('2027-01-03') }),
      TODAY,
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('PORTFOLIO_INVALID_PLAN_SETTINGS');
    expect(result.error.details).toEqual({ field: 'startDate' });
    expect(result.error.message).toBe('A data de início não pode ser anterior a hoje');
  });

  it('PLN-15 keeps every value, with capital and contribution as Decimal', () => {
    const result = PlanSettings.create(
      aPlanSettingsInput({
        totalCapital: decimal('100000.50'),
        targetPortfolioSize: 22,
        startDate: localDate('2027-01-05'),
        taxRegime: 'US_DIDACTIC',
        additionalContributionPerReplacement: decimal('1500.25'),
        keepIfStillTopRanked: false,
        allowFractionalShares: false,
      }),
      TODAY,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const settings = result.value;
    expect(settings.totalCapital.toString()).toBe('100000.5');
    expect(settings.targetPortfolioSize).toBe(22);
    expect(settings.trancheCount).toBe(4);
    expect(settings.trancheIntervalMonths).toBe(2);
    expect(settings.startDate.toString()).toBe('2027-01-05');
    expect(settings.taxRegime).toBe('US_DIDACTIC');
    expect(settings.additionalContributionPerReplacement.toString()).toBe('1500.25');
    expect(settings.keepIfStillTopRanked).toBe(false);
    expect(settings.allowFractionalShares).toBe(false);
  });

  it('restores a plan whose start date is already in the past', () => {
    const input = aPlanSettingsInput({ startDate: localDate('2026-01-05') });

    const restored = PlanSettings.restore(input);

    expect(restored.startDate.toString()).toBe('2026-01-05');
    expect(restored.targetPortfolioSize).toBe(30);
    expect(restored.trancheIntervalMonths).toBe(2);
    expect(restored.totalCapital.toString()).toBe('100000');
  });

  it('throws when restoring a stored size or interval that create would reject', () => {
    expect(() => PlanSettings.restore(aPlanSettingsInput({ targetPortfolioSize: 31 }))).toThrow();
    expect(() => PlanSettings.restore(aPlanSettingsInput({ trancheIntervalMonths: 4 }))).toThrow();
  });
});
