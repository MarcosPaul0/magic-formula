import type {
  DataImportHistoryReader,
  DataImportHistorySlice,
} from '../../src/modules/market-data/application/ports/data-import-history-reader.port.js';
import type { DataImportHistoryItem } from '../../src/modules/market-data/application/read-models/data-import-history.read-model.js';

export class FakeDataImportHistoryReader implements DataImportHistoryReader {
  constructor(private readonly items: readonly DataImportHistoryItem[] = []) {}

  read(offset: number, limit: number): Promise<DataImportHistorySlice> {
    return Promise.resolve({
      items: this.items.slice(offset, offset + limit),
      totalItems: this.items.length,
    });
  }
}
