import { ValueObject } from '../domain/value-object.js';
import { err, ok, type Result } from '../result/result.js';
import { InvalidTickerError } from './invalid-ticker.error.js';

// [Adaptação B3] A raiz pode ter dígito (`B3SA3`), e o sufixo `B` marca o balcão da B3 (`EQMA3B`).
const TICKER_PATTERN = /^[A-Z][A-Z0-9]{2}[A-Z][0-9]{1,2}B?$/;

export class Ticker extends ValueObject<{ value: string }> {
  private constructor(value: string) {
    super({ value });
  }

  static create(input: string): Result<Ticker, InvalidTickerError> {
    if (!TICKER_PATTERN.test(input)) return err(new InvalidTickerError(input));
    return ok(new Ticker(input));
  }

  get value(): string {
    return this.props.value;
  }
}
