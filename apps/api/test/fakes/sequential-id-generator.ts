import type { IdGenerator } from '../../src/modules/market-data/application/ports/id-generator.port.js';

export class SequentialIdGenerator implements IdGenerator {
  private counter = 0;

  constructor(private readonly prefix = 'id') {}

  next(): string {
    this.counter += 1;
    return `${this.prefix}-${String(this.counter).padStart(3, '0')}`;
  }
}
