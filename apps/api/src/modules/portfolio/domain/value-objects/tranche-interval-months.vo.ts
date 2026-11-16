import { err, ok, type Result, ValueObject } from '@mf/shared-kernel';

import { InvalidPlanSettingsError } from '../errors/invalid-plan-settings.error.js';

/** Livro p. 104, Passo 5: um lote a cada 2 ou 3 meses (k). */
export class TrancheIntervalMonths extends ValueObject<{ value: number }> {
  static readonly ALLOWED: readonly number[] = [2, 3];

  private constructor(props: { value: number }) {
    super(props);
  }

  static create(value: number): Result<TrancheIntervalMonths, InvalidPlanSettingsError> {
    if (!this.ALLOWED.includes(value)) {
      return err(
        new InvalidPlanSettingsError(
          'trancheIntervalMonths',
          'Intervalo entre lotes deve ser de 2 ou 3 meses (livro p. 104)',
        ),
      );
    }
    return ok(new TrancheIntervalMonths({ value }));
  }

  get value(): number {
    return this.props.value;
  }
}
