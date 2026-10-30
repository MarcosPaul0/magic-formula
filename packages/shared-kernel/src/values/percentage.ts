import { ValueObject } from '../domain/value-object.js';
import { Decimal } from './decimal.js';

const PERCENT_POINTS_PER_UNIT = Decimal.fromInteger(100);

/** [Adaptação B3] Guarda a fração (`0.2345` = 23,45%); retornos podem ser negativos ou > 100%. */
export class Percentage extends ValueObject<{ fraction: Decimal }> {
  private constructor(fraction: Decimal) {
    super({ fraction });
  }

  static fromFraction(fraction: Decimal): Percentage {
    return new Percentage(fraction);
  }

  get fraction(): Decimal {
    return this.props.fraction;
  }

  toPercentPoints(): Decimal {
    return this.fraction.times(PERCENT_POINTS_PER_UNIT);
  }
}
