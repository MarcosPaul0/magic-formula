import type {
  RankingCalculatedLogEntry,
  ScreeningLogger,
  UniverseCalculatedLogEntry,
} from '../../src/modules/screening/application/ports/screening-logger.port.js';

export class InMemoryScreeningLogger implements ScreeningLogger {
  readonly entries: UniverseCalculatedLogEntry[] = [];
  readonly rankingEntries: RankingCalculatedLogEntry[] = [];

  universeCalculated(entry: UniverseCalculatedLogEntry): void {
    this.entries.push(entry);
  }

  rankingCalculated(entry: RankingCalculatedLogEntry): void {
    this.rankingEntries.push(entry);
  }
}
