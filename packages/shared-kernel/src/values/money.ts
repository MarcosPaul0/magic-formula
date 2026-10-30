import { ValueObject } from '../domain/value-object.js';
import type { Decimal } from './decimal.js';

export type Currency = 'BRL';

/** RNF-PRE-01: dinheiro sempre sobre `Decimal`; o domínio não arredonda. */
export class Money extends ValueObject<{ amount: Decimal; currency: Currency }> {
  private constructor(amount: Decimal) {
    super({ amount, currency: 'BRL' });
  }

  static brl(amount: Decimal): Money {
    return new Money(amount);
  }

  get amount(): Decimal {
    return this.props.amount;
  }

  get currency(): Currency {
    return this.props.currency;
  }

  plus(other: Money): Money {
    return new Money(this.amount.plus(other.amount));
  }

  minus(other: Money): Money {
    return new Money(this.amount.minus(other.amount));
  }

  times(factor: Decimal): Money {
    return new Money(this.amount.times(factor));
  }
}
