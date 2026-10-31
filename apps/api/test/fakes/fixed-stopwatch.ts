import type { Stopwatch } from '../../src/modules/screening/application/ports/stopwatch.port.js';

export class FixedStopwatch implements Stopwatch {
  constructor(private readonly elapsedMs: number) {}

  start(): () => number {
    return () => this.elapsedMs;
  }
}
