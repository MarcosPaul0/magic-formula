import { ValueObject } from '../domain/value-object.js';
import { err, ok, type Result } from '../result/result.js';
import { InvalidTickerError } from './invalid-ticker.error.js';

const TICKER_PATTERN = /^[A-Z]{4}[0-9]{1,2}$/;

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
