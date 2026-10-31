import type { Stopwatch } from '../../application/ports/stopwatch.port.js';

export class PerformanceStopwatch implements Stopwatch {
  start(): () => number {
    const startedAt = performance.now();
    return () => performance.now() - startedAt;
  }
}
