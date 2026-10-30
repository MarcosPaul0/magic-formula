import type {
  ImportEndLogEntry,
  ImportLogEntry,
  ImportLogger,
} from '../../src/modules/market-data/application/ports/import-logger.port.js';

export type CapturedImportLog =
  | ({ readonly event: 'started' } & ImportLogEntry)
  | ({ readonly event: 'ended' } & ImportEndLogEntry);

export class InMemoryImportLogger implements ImportLogger {
  readonly entries: CapturedImportLog[] = [];

  importStarted(entry: ImportLogEntry): void {
    this.entries.push({ event: 'started', ...entry });
  }

  importEnded(entry: ImportEndLogEntry): void {
    this.entries.push({ event: 'ended', ...entry });
  }
}
