import type { ImportRun } from '../model/import-run.aggregate.js';

export interface ImportRunRepository {
  save(run: ImportRun): Promise<void>;
  /** As fontes voltam na ordem em que foram planejadas (ordem dos IDs). */
  findById(id: string): Promise<ImportRun | undefined>;
  /** DL-02 e DL-11. */
  findRunning(): Promise<readonly ImportRun[]>;
}
