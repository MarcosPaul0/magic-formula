import { describe, expect, it } from 'vitest';

import { ValueObject } from './value-object.js';

class Amount extends ValueObject<{ cents: number }> {
  constructor(cents: number) {
    super({ cents });
  }

  override equals(other: Amount): boolean {
    return this.props.cents === other.props.cents;
  }
}

class Quote extends ValueObject<{
  ticker: string;
  price: Amount;
  tags: readonly string[];
  period: { year: number; quarter: number };
}> {
  static of(ticker: string, cents: number, tags: readonly string[], quarter = 2): Quote {
    return new Quote({ ticker, price: new Amount(cents), tags, period: { year: 2026, quarter } });
  }
}

class Label extends ValueObject<{ ticker: string }> {
  constructor(ticker: string) {
    super({ ticker });
  }
}

class OtherLabel extends ValueObject<{ ticker: string }> {
  constructor(ticker: string) {
    super({ ticker });
  }
}

class Note extends ValueObject<{ details: { text: string; author?: string } }> {
  constructor(details: { text: string; author?: string }) {
    super({ details });
  }
}

describe('KERN-04 ValueObject', () => {
  it('equals another instance with structurally equal props', () => {
    const first = Quote.of('WEGE3', 4616, ['ON']);
    const second = Quote.of('WEGE3', 4616, ['ON']);

    const isEqual = first.equals(second);

    expect(isEqual).toBe(true);
  });

  it('delegates to the equals of a member value object', () => {
    const first = Quote.of('WEGE3', 4616, ['ON']);
    const differentPrice = Quote.of('WEGE3', 4617, ['ON']);

    const isEqual = first.equals(differentPrice);

    expect(isEqual).toBe(false);
  });

  it('does not equal an instance with a different primitive prop', () => {
    const isEqual = new Label('WEGE3').equals(new Label('PETR4'));

    expect(isEqual).toBe(false);
  });

  it('does not equal an instance whose array props differ in content or length', () => {
    const base = Quote.of('WEGE3', 4616, ['ON']);

    expect(base.equals(Quote.of('WEGE3', 4616, ['PN']))).toBe(false);
    expect(base.equals(Quote.of('WEGE3', 4616, ['ON', 'PN']))).toBe(false);
  });

  it('does not equal an instance whose nested object props differ', () => {
    const base = Quote.of('WEGE3', 4616, ['ON'], 2);

    const isEqual = base.equals(Quote.of('WEGE3', 4616, ['ON'], 3));

    expect(isEqual).toBe(false);
  });

  it('does not equal a value object of another class with the same props', () => {
    const isEqual = new Label('WEGE3').equals(new OtherLabel('WEGE3'));

    expect(isEqual).toBe(false);
  });

  it('does not equal an instance whose nested object has an extra optional prop', () => {
    const anonymous = new Note({ text: 'compra' });
    const signed = new Note({ text: 'compra', author: 'marcos' });

    const isEqual = anonymous.equals(signed);

    expect(isEqual).toBe(false);
  });
});
