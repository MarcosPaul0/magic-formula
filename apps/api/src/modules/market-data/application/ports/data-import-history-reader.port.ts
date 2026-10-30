import type { DataImportHistoryItem } from '../read-models/data-import-history.read-model.js';

export interface DataImportHistorySlice {
  readonly items: readonly DataImportHistoryItem[];
  readonly totalItems: number;
}

export interface DataImportHistoryReader {
  /** Mais recente primeiro; importações no mesmo instante têm ordem fixa pelo ID. */
  read(offset: number, limit: number): Promise<DataImportHistorySlice>;
}
