import type { ImportRun } from '../../src/modules/market-data/domain/model/import-run.aggregate.js';
import type { ImportRunRepository } from '../../src/modules/market-data/domain/repositories/import-run.repository.js';

export class InMemoryImportRunRepository implements ImportRunRepository {
  readonly runs = new Map<string, ImportRun>();

  save(run: ImportRun): Promise<void> {
    this.runs.set(run.id, run);
    return Promise.resolve();
  }

  findById(id: string): Promise<ImportRun | undefined> {
    return Promise.resolve(this.runs.get(id));
  }

  findRunning(): Promise<readonly ImportRun[]> {
    return Promise.resolve([...this.runs.values()].filter((run) => run.status === 'RUNNING'));
  }
}
