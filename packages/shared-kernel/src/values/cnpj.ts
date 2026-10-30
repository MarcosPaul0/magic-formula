import { ValueObject } from '../domain/value-object.js';
import { err, ok, type Result } from '../result/result.js';
import { InvalidCnpjError } from './invalid-cnpj.error.js';

/** IN RFB 2.229/2024: desde julho de 2026 a raiz e a ordem aceitam letras; os dígitos verificadores seguem numéricos. */
const CNPJ_PATTERN =
  /^[0-9A-Z]{2}\.[0-9A-Z]{3}\.[0-9A-Z]{3}\/[0-9A-Z]{4}-\d{2}$|^[0-9A-Z]{12}\d{2}$/;
const CHECK_VALUE_ORIGIN = '0'.charCodeAt(0);
const FIRST_CHECK_WEIGHTS = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const SECOND_CHECK_WEIGHTS = [6, ...FIRST_CHECK_WEIGHTS];

function checkDigit(digits: readonly number[], weights: readonly number[]): number {
  const sum = weights.reduce((total, weight, index) => total + weight * (digits[index] ?? 0), 0);
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

function hasValidCheckDigits(cnpj: string): boolean {
  const digits = Array.from(cnpj, (character) => character.charCodeAt(0) - CHECK_VALUE_ORIGIN);
  return (
    checkDigit(digits, FIRST_CHECK_WEIGHTS) === digits[12] &&
    checkDigit(digits, SECOND_CHECK_WEIGHTS) === digits[13]
  );
}

/** FCA-05: guarda só os 14 caracteres, para a máscara não gerar dois valores da mesma empresa. */
export class Cnpj extends ValueObject<{ value: string }> {
  private constructor(value: string) {
    super({ value });
  }

  static create(input: string): Result<Cnpj, InvalidCnpjError> {
    if (!CNPJ_PATTERN.test(input)) return err(new InvalidCnpjError(input));
    const characters = input.replace(/[./-]/g, '');
    const hasRepeatedDigits = /^(\d)\1{13}$/.test(characters);
    if (hasRepeatedDigits || !hasValidCheckDigits(characters)) {
      return err(new InvalidCnpjError(input));
    }
    return ok(new Cnpj(characters));
  }

  get value(): string {
    return this.props.value;
  }

  toFormatted(): string {
    return this.value.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5');
  }
}
