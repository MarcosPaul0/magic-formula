import type { ImportSource } from '../../domain/value-objects/import-source.vo.js';

/** REL-08: campos estruturados de cada início e fim de importação. */
export interface ImportLogEntry {
  readonly file: string;
  readonly source: ImportSource;
  readonly recordCount: number;
  readonly durationMs: number;
}

export interface ImportEndLogEntry extends ImportLogEntry {
  readonly result: 'SUCCEEDED' | 'SKIPPED' | 'FAILED';
  readonly errorMessage?: string;
}

/** Exceção que escapou do processamento em segundo plano: não há quem receba o erro. */
export interface ImportRunCrashEntry {
  readonly runId: string;
  readonly reason: string;
}

/** SCH-06. */
export interface ScheduledUpdateSkipEntry {
  readonly update: string;
  readonly reason: string;
}

export interface ImportLogger {
  importStarted(entry: ImportLogEntry): void;
  importEnded(entry: ImportEndLogEntry): void;
  importRunCrashed(entry: ImportRunCrashEntry): void;
  scheduledUpdateSkipped(entry: ScheduledUpdateSkipEntry): void;
}
