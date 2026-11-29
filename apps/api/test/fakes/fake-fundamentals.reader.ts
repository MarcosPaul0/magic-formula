import type { LocalDate } from '@mf/shared-kernel';

import type {
  FundamentalsReader,
  FundamentalsReadRequest,
  FundamentalsSnapshot,
} from '../../src/modules/market-data/application/ports/fundamentals-reader.port.js';

export class FakeFundamentalsReader implements FundamentalsReader {
  lastRequest: FundamentalsReadRequest | undefined;

  constructor(
    private readonly snapshot: FundamentalsSnapshot,
    private readonly lastSession?: LocalDate,
  ) {}

  read(request: FundamentalsReadRequest): Promise<FundamentalsSnapshot> {
    this.lastRequest = request;
    return Promise.resolve(this.snapshot);
  }

  lastSessionAsOf(date: LocalDate): Promise<LocalDate | undefined> {
    const isVisible = this.lastSession !== undefined && !this.lastSession.isAfter(date);
    return Promise.resolve(isVisible ? this.lastSession : undefined);
  }
}
