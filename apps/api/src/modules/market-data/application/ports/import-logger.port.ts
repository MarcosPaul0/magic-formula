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

export interface ImportLogger {
  importStarted(entry: ImportLogEntry): void;
  importEnded(entry: ImportEndLogEntry): void;
}
