import type { DataImportResult } from '../../domain/model/data-import.aggregate.js';
import type { ImportSource } from '../../domain/value-objects/import-source.vo.js';

/** REG-01 e REG-10. */
export interface DataImportHistoryItem {
  readonly id: string;
  readonly source: ImportSource;
  readonly fileName: string;
  readonly sha256: string;
  readonly importedAt: Date;
  readonly recordCount: number;
  readonly parserVersion: string;
  readonly result: DataImportResult;
  readonly errorMessage: string | undefined;
}

export interface DataImportHistoryPage {
  readonly items: readonly DataImportHistoryItem[];
  readonly page: number;
  readonly pageSize: number;
  readonly totalItems: number;
  readonly totalPages: number;
}
