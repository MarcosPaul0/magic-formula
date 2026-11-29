import type { DataImport } from '../../src/modules/market-data/domain/model/data-import.aggregate.js';
import type { DataImportRepository } from '../../src/modules/market-data/domain/repositories/data-import.repository.js';

export class InMemoryDataImportRepository implements DataImportRepository {
  readonly imports = new Map<string, DataImport>();

  save(dataImport: DataImport): Promise<void> {
    this.imports.set(dataImport.id, dataImport);
    return Promise.resolve();
  }

  hasSucceededWithHash(sha256: string, parserVersion: string): Promise<boolean> {
    const found = [...this.imports.values()].some(
      (dataImport) =>
        dataImport.sha256 === sha256 &&
        dataImport.parserVersion === parserVersion &&
        dataImport.result === 'SUCCEEDED',
    );
    return Promise.resolve(found);
  }
}
