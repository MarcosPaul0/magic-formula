import type { Clock } from '@mf/shared-kernel';

import { DataFreshnessPolicy } from '../../../domain/policies/data-freshness.policy.js';
import type { DataStatusReader } from '../../ports/data-status-reader.port.js';
import type { DataStatusReadModel } from '../../read-models/data-status.read-model.js';

export class GetDataStatusHandler {
  constructor(
    private readonly reader: DataStatusReader,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<DataStatusReadModel> {
    const snapshot = await this.reader.read();
    const isEmpty = [
      snapshot.lastSession,
      snapshot.lastStatementReceivedAt,
      snapshot.lastCadastreImportDate,
    ].every((date) => date === undefined);
    const freshness = DataFreshnessPolicy.evaluate({
      today: this.clock.today(),
      lastSession: snapshot.lastSession,
      lastStatementImportDate: snapshot.lastStatementImportDate,
    });
    return {
      isEmpty,
      lastSession: snapshot.lastSession?.toString(),
      lastStatementReceivedAt: snapshot.lastStatementReceivedAt?.toString(),
      lastCadastreImportDate: snapshot.lastCadastreImportDate?.toString(),
      isQuotesStale: !isEmpty && freshness.isQuotesStale,
      isStatementsStale: !isEmpty && freshness.isStatementsStale,
    };
  }
}
