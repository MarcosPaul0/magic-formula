import { type Decimal, err, type LocalDate, ok, type Result, ValueObject } from '@mf/shared-kernel';

import { InvalidPlanSettingsError } from '../errors/invalid-plan-settings.error.js';
import type { InvalidPortfolioSizeError } from '../errors/invalid-portfolio-size.error.js';
import { InvalidTrancheCombinationError } from '../errors/invalid-tranche-combination.error.js';
import { TargetPortfolioSize } from './target-portfolio-size.vo.js';
import type { TaxRegime } from './tax-regime.vo.js';
import { TrancheIntervalMonths } from './tranche-interval-months.vo.js';

/** Livro p. 104, Passo 5: a carteira fica completa em 9 ou 10 meses. */
const MAX_BUILD_UP_MONTHS = 10;

export interface PlanSettingsInput {
  readonly totalCapital: Decimal;
  readonly targetPortfolioSize: number;
  readonly trancheIntervalMonths: number;
  readonly startDate: LocalDate;
  readonly taxRegime: TaxRegime;
  readonly additionalContributionPerReplacement: Decimal;
  readonly keepIfStillTopRanked: boolean;
  readonly allowFractionalShares: boolean;
}

interface PlanSettingsProps extends Omit<
  PlanSettingsInput,
  'targetPortfolioSize' | 'trancheIntervalMonths'
> {
  readonly targetPortfolioSize: TargetPortfolioSize;
  readonly trancheIntervalMonths: TrancheIntervalMonths;
}

export type PlanSettingsError =
  InvalidPortfolioSizeError | InvalidTrancheCombinationError | InvalidPlanSettingsError;

function valueViolation(
  input: PlanSettingsInput,
  today: LocalDate,
): InvalidPlanSettingsError | undefined {
  if (!input.totalCapital.isPositive()) {
    return new InvalidPlanSettingsError('totalCapital', 'O capital total deve ser maior que zero');
  }
  if (input.additionalContributionPerReplacement.isNegative()) {
    return new InvalidPlanSettingsError(
      'additionalContributionPerReplacement',
      'O aporte adicional por reposição não pode ser negativo',
    );
  }
  if (input.startDate.isBefore(today)) {
    return new InvalidPlanSettingsError(
      'startDate',
      'A data de início não pode ser anterior a hoje',
    );
  }
  return undefined;
}

/** RF-CAR-01, 03 §4.1: parâmetros do plano, validados juntos. */
export class PlanSettings extends ValueObject<PlanSettingsProps> {
  private constructor(props: PlanSettingsProps) {
    super(props);
  }

  static create(
    input: PlanSettingsInput,
    today: LocalDate,
  ): Result<PlanSettings, PlanSettingsError> {
    const size = TargetPortfolioSize.create(input.targetPortfolioSize);
    if (!size.ok) return size;
    const interval = TrancheIntervalMonths.create(input.trancheIntervalMonths);
    if (!interval.ok) return interval;
    // PLN-04, 03 §4.2: (L − 1) × k ≤ 10 meses.
    if ((size.value.trancheCount - 1) * interval.value.value > MAX_BUILD_UP_MONTHS) {
      return err(new InvalidTrancheCombinationError(size.value.value, interval.value.value));
    }
    const violation = valueViolation(input, today);
    if (violation) return err(violation);
    return ok(
      new PlanSettings({
        ...input,
        targetPortfolioSize: size.value,
        trancheIntervalMonths: interval.value,
      }),
    );
  }

  /**
   * Reidratação pelo mapper: sem a regra da data de início (o plano já começou). Gravado sempre
   * passou por `create`, então tamanho ou intervalo inválido aqui é bug.
   */
  static restore(input: PlanSettingsInput): PlanSettings {
    const size = TargetPortfolioSize.create(input.targetPortfolioSize);
    if (!size.ok) throw size.error;
    const interval = TrancheIntervalMonths.create(input.trancheIntervalMonths);
    if (!interval.ok) throw interval.error;
    return new PlanSettings({
      ...input,
      targetPortfolioSize: size.value,
      trancheIntervalMonths: interval.value,
    });
  }

  get totalCapital(): Decimal {
    return this.props.totalCapital;
  }

  get targetPortfolioSize(): number {
    return this.props.targetPortfolioSize.value;
  }

  get trancheCount(): number {
    return this.props.targetPortfolioSize.trancheCount;
  }

  get trancheIntervalMonths(): number {
    return this.props.trancheIntervalMonths.value;
  }

  get startDate(): LocalDate {
    return this.props.startDate;
  }

  get taxRegime(): TaxRegime {
    return this.props.taxRegime;
  }

  get additionalContributionPerReplacement(): Decimal {
    return this.props.additionalContributionPerReplacement;
  }

  get keepIfStillTopRanked(): boolean {
    return this.props.keepIfStillTopRanked;
  }

  get allowFractionalShares(): boolean {
    return this.props.allowFractionalShares;
  }
}
