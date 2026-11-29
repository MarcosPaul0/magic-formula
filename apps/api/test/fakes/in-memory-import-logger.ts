import type {
  ImportEndLogEntry,
  ImportLogEntry,
  ImportLogger,
  ImportRunCrashEntry,
  ScheduledUpdateSkipEntry,
} from '../../src/modules/market-data/application/ports/import-logger.port.js';

export type CapturedImportLog =
  | ({ readonly event: 'started' } & ImportLogEntry)
  | ({ readonly event: 'ended' } & ImportEndLogEntry)
  | ({ readonly event: 'run-crashed' } & ImportRunCrashEntry)
  | ({ readonly event: 'scheduled-skipped' } & ScheduledUpdateSkipEntry);

export class InMemoryImportLogger implements ImportLogger {
  readonly entries: CapturedImportLog[] = [];

  importStarted(entry: ImportLogEntry): void {
    this.entries.push({ event: 'started', ...entry });
  }

  importEnded(entry: ImportEndLogEntry): void {
    this.entries.push({ event: 'ended', ...entry });
  }

  importRunCrashed(entry: ImportRunCrashEntry): void {
    this.entries.push({ event: 'run-crashed', ...entry });
  }

  scheduledUpdateSkipped(entry: ScheduledUpdateSkipEntry): void {
    this.entries.push({ event: 'scheduled-skipped', ...entry });
  }
}
