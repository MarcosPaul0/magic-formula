import type {
  ScreeningLogger,
  UniverseCalculatedLogEntry,
} from '../../src/modules/screening/application/ports/screening-logger.port.js';

export class InMemoryScreeningLogger implements ScreeningLogger {
  readonly entries: UniverseCalculatedLogEntry[] = [];

  universeCalculated(entry: UniverseCalculatedLogEntry): void {
    this.entries.push(entry);
  }
}
