import { ValueObject } from '../domain/value-object.js';
import { err, ok, type Result } from '../result/result.js';
import { InvalidCnpjError } from './invalid-cnpj.error.js';

const CNPJ_PATTERN = /^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$|^\d{14}$/;
const FIRST_CHECK_WEIGHTS = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const SECOND_CHECK_WEIGHTS = [6, ...FIRST_CHECK_WEIGHTS];

function checkDigit(digits: readonly number[], weights: readonly number[]): number {
  const sum = weights.reduce((total, weight, index) => total + weight * (digits[index] ?? 0), 0);
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

function hasValidCheckDigits(cnpj: string): boolean {
  const digits = Array.from(cnpj, Number);
  return (
    checkDigit(digits, FIRST_CHECK_WEIGHTS) === digits[12] &&
    checkDigit(digits, SECOND_CHECK_WEIGHTS) === digits[13]
  );
}

/** FCA-05: guarda só os 14 dígitos, para a máscara não gerar dois valores da mesma empresa. */
export class Cnpj extends ValueObject<{ value: string }> {
  private constructor(value: string) {
    super({ value });
  }

  static create(input: string): Result<Cnpj, InvalidCnpjError> {
    if (!CNPJ_PATTERN.test(input)) return err(new InvalidCnpjError(input));
    const digits = input.replace(/\D/g, '');
    const hasRepeatedDigits = /^(\d)\1{13}$/.test(digits);
    if (hasRepeatedDigits || !hasValidCheckDigits(digits)) return err(new InvalidCnpjError(input));
    return ok(new Cnpj(digits));
  }

  get value(): string {
    return this.props.value;
  }

  toFormatted(): string {
    return this.value.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
  }
}
