import type { DataImport } from '../model/data-import.aggregate.js';

export interface DataImportRepository {
  save(dataImport: DataImport): Promise<void>;
  /** REL-02: só um resultado `SUCCEEDED` torna o arquivo repetido. */
  hasSucceededWithHash(sha256: string, parserVersion: string): Promise<boolean>;
}
