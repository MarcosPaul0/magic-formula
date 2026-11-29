import { err, ok, type Result, ValueObject } from '@mf/shared-kernel';

import { InvalidPortfolioSizeError } from '../errors/invalid-portfolio-size.error.js';

/** Livro p. 104, Passo 4: lotes de 5 a 7 ações. */
export const MIN_TRANCHE_SIZE = 5;
export const MAX_TRANCHE_SIZE = 7;

/** RF-CAR-01: número de ações da carteira (N). */
export class TargetPortfolioSize extends ValueObject<{ value: number }> {
  /** Livro p. 102: 20 a 30 ações. */
  static readonly MIN = 20;
  static readonly MAX = 30;

  private constructor(props: { value: number }) {
    super(props);
  }

  static create(value: number): Result<TargetPortfolioSize, InvalidPortfolioSizeError> {
    if (!Number.isInteger(value) || value < this.MIN || value > this.MAX) {
      return err(new InvalidPortfolioSizeError(value));
    }
    return ok(new TargetPortfolioSize({ value }));
  }

  get value(): number {
    return this.props.value;
  }

  /** 03 §4.2: L = ceil(N / 7). */
  get trancheCount(): number {
    return Math.ceil(this.props.value / MAX_TRANCHE_SIZE);
  }
}
