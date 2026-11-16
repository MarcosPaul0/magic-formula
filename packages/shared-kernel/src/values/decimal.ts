import { Decimal as DecimalJs } from 'decimal.js';

import { ValueObject } from '../domain/value-object.js';
import { err, ok, type Result } from '../result/result.js';
import { DivisionByZeroError } from './division-by-zero.error.js';
import { InvalidDecimalError } from './invalid-decimal.error.js';

/** [Adaptação B3] 34 dígitos significativos (decimal128) com arredondamento bancário. */
const Engine = DecimalJs.clone({
  precision: 34,
  rounding: DecimalJs.ROUND_HALF_EVEN,
  toExpNeg: -9e15,
  toExpPos: 9e15,
});

/** Rejeita hex, `NaN`, `Infinity`, vírgula, espaços e vazio, que o decimal.js aceitaria. */
const DECIMAL_PATTERN = /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/;

/**
 * [Adaptação B3] |expoente| ≤ 1000: muito além de qualquer valor financeiro e mantém a forma
 * canônica (`toFixed`, sem notação científica) com no máximo ~1000 dígitos.
 */
const MAX_EXPONENT = 1000;

function isWithinBounds(value: DecimalJs): boolean {
  return value.isFinite() && Math.abs(value.e) <= MAX_EXPONENT;
}

export type DecimalComparison = -1 | 0 | 1;

/** RNF-PRE-01: aritmética financeira exata; `toString()` canônico para gravar como TEXT. */
export class Decimal extends ValueObject<{ value: DecimalJs }> {
  static readonly ZERO = new Decimal(new Engine(0));

  private constructor(value: DecimalJs) {
    super({ value: value.isZero() ? new Engine(0) : value });
  }

  static fromString(input: string): Result<Decimal, InvalidDecimalError> {
    if (!DECIMAL_PATTERN.test(input)) return err(new InvalidDecimalError(input));
    const value = new Engine(input);
    if (!isWithinBounds(value)) return err(new InvalidDecimalError(input));
    return ok(new Decimal(value));
  }

  static fromInteger(value: number): Decimal {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError(
        `Decimal.fromInteger espera um inteiro seguro, recebeu ${String(value)}`,
      );
    }
    return new Decimal(new Engine(value));
  }

  plus(other: Decimal): Decimal {
    return Decimal.fromArithmetic(this.props.value.plus(other.props.value));
  }

  minus(other: Decimal): Decimal {
    return Decimal.fromArithmetic(this.props.value.minus(other.props.value));
  }

  times(other: Decimal): Decimal {
    return Decimal.fromArithmetic(this.props.value.times(other.props.value));
  }

  dividedBy(divisor: Decimal): Result<Decimal, DivisionByZeroError> {
    if (divisor.isZero()) return err(new DivisionByZeroError());
    return ok(Decimal.fromArithmetic(this.props.value.dividedBy(divisor.props.value)));
  }

  /** Resultado fora do limite de expoente é bug do chamador, não erro de negócio. */
  private static fromArithmetic(value: DecimalJs): Decimal {
    if (!isWithinBounds(value)) {
      throw new RangeError(
        `Resultado decimal fora do limite de expoente ±${String(MAX_EXPONENT)}: ${value.toString()}`,
      );
    }
    return new Decimal(value);
  }

  /** 03 §4.4: arredonda para baixo (em direção a −∞), como o `floor` das quantidades. */
  floor(): Decimal {
    return new Decimal(this.props.value.floor());
  }

  compareTo(other: Decimal): DecimalComparison {
    const comparison = this.props.value.comparedTo(other.props.value);
    if (comparison < 0) return -1;
    return comparison > 0 ? 1 : 0;
  }

  override equals(other: Decimal): boolean {
    return this.props.value.equals(other.props.value);
  }

  isZero(): boolean {
    return this.props.value.isZero();
  }

  isNegative(): boolean {
    return this.props.value.isNegative();
  }

  isPositive(): boolean {
    return this.props.value.isPositive() && !this.isZero();
  }

  override toString(): string {
    return this.props.value.toFixed();
  }

  /** Só para exibição e exportação (clean-code: arredondar só na apresentação); meio-par. */
  toFixed(decimalPlaces: number): string {
    if (!Number.isInteger(decimalPlaces) || decimalPlaces < 0) {
      throw new RangeError(`Casas decimais inválidas: ${String(decimalPlaces)}`);
    }
    const rounded = this.props.value.toDecimalPlaces(decimalPlaces);
    return (rounded.isZero() ? rounded.abs() : rounded).toFixed(decimalPlaces);
  }
}
