import type {
  DataStatusReader,
  DataStatusSnapshot,
} from '../../src/modules/market-data/application/ports/data-status-reader.port.js';

export class FakeDataStatusReader implements DataStatusReader {
  constructor(
    private readonly snapshot: DataStatusSnapshot = {
      lastSession: undefined,
      lastStatementReceivedAt: undefined,
      lastStatementImportDate: undefined,
      lastCadastreImportDate: undefined,
    },
  ) {}

  read(): Promise<DataStatusSnapshot> {
    return Promise.resolve(this.snapshot);
  }
}
